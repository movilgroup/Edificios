(function () {
  "use strict";
  const session = edificioAuth.session();
  if (!session || !edificioAuth.hasRole("Externos")) return;
  const form = document.getElementById("survey-form");
  const isCommercial = form.dataset.kind === "commercial";
  const responseType = isCommercial ? "commercial-submit" : "survey-submit";
  const recordLabel = isCommercial ? "la acción comercial" : "el relevamiento";
  const savingLabel = isCommercial ? "Guardando acción comercial..." : "Guardando relevamiento...";
  let seller = document.getElementById("survey-seller");
  const canChooseSeller = edificioAuth.hasRole("Supervisor");
  const sellersStatus = document.getElementById("external-sellers-status");
  const sellersRetry = document.getElementById("external-sellers-retry");
  const sellersFrame = document.querySelector('iframe[name="external-sellers-response"]');
  const status = document.getElementById("survey-status");
  const register = document.getElementById("register-survey");
  const clear = document.getElementById("clear-form");
  const frame = document.querySelector('iframe[name="survey-response"]');
  const successDialog = document.getElementById("registration-success");
  let pending = false;
  let timeout;
  let sellersReady = !canChooseSeller;
  let sellersLoading = false;
  let sellersTimeout;
  let sellersRequest;
  const serviceOptions = Array.from(form.querySelectorAll("[data-service]"));
  const serviceInput = document.getElementById("survey-service");
  function syncServices() {
    if (!serviceOptions.length) return;
    const selected = serviceOptions.filter(function (option) { return option.checked; });
    serviceInput.value = selected.map(function (option) { return option.value; }).join("\n");
    serviceOptions[0].setCustomValidity(selected.length ? "" : "Seleccioná al menos un tipo de servicio.");
  }
  serviceOptions.forEach(function (option) { option.addEventListener("change", syncServices); });
  syncServices();
  const paymentStatus = isCommercial ? null : document.getElementById("survey-payment-status");
  const paymentInput = isCommercial ? null : document.getElementById("survey-monthly-payment");
  const paymentDetails = isCommercial ? null : document.getElementById("survey-payment-details");
  function syncPayment() {
    if (!paymentStatus) return;
    const knowsPlan = paymentStatus.value === "Sabe plan";
    paymentDetails.hidden = !knowsPlan;
    paymentInput.disabled = !knowsPlan;
    paymentInput.required = knowsPlan;
    if (!knowsPlan) paymentInput.value = "";
  }
  if (paymentStatus) paymentStatus.addEventListener("change", syncPayment);
  syncPayment();
  const planStatus = isCommercial ? document.getElementById("commercial-remembers-plan") : null;
  const planInput = isCommercial ? document.getElementById("commercial-plan") : null;
  const planDetails = isCommercial ? document.getElementById("commercial-plan-details") : null;
  function syncPlan() {
    if (!planStatus) return;
    const remembersPlan = planStatus.value === "Si";
    planDetails.hidden = !remembersPlan;
    planInput.disabled = !remembersPlan;
    planInput.required = remembersPlan;
    if (!remembersPlan) planInput.value = "";
  }
  if (planStatus) planStatus.addEventListener("change", syncPlan);
  syncPlan();

  function updateSellerStyle() {
    seller.classList.toggle("has-selection", Boolean(seller.value));
  }
  if (canChooseSeller) {
    const select = document.createElement("select");
    select.id = seller.id;
    select.name = seller.name;
    select.required = true;
    select.setAttribute("aria-describedby", "external-sellers-status");
    seller.replaceWith(select);
    seller = select;
    seller.addEventListener("change", updateSellerStyle);
  } else {
    seller.defaultValue = String(session.nombre || session.usuario || "").trim();
    seller.value = seller.defaultValue;
  }
  updateSellerStyle();

  function finishSellers() {
    window.clearTimeout(sellersTimeout);
    sellersLoading = false;
    if (sellersRequest) { sellersRequest.remove(); sellersRequest = null; }
    seller.setAttribute("aria-busy", "false");
  }
  function failSellers(message) {
    finishSellers();
    sellersReady = false;
    seller.disabled = true;
    seller.replaceChildren(new Option("Vendedores no disponibles", ""));
    updateSellerStyle();
    sellersStatus.hidden = false;
    sellersStatus.textContent = message;
    sellersRetry.hidden = false;
    register.disabled = true;
  }
  function loadSellers() {
    if (!canChooseSeller || sellersLoading || pending) return;
    sellersLoading = true;
    sellersReady = false;
    register.disabled = true;
    seller.disabled = true;
    seller.setAttribute("aria-busy", "true");
    seller.replaceChildren(new Option("Cargando vendedores...", ""));
    updateSellerStyle();
    sellersStatus.hidden = false;
    sellersStatus.textContent = "Cargando vendedores de Externos...";
    sellersRetry.hidden = true;
    sellersRequest = document.createElement("form");
    sellersRequest.hidden = true;
    sellersRequest.action = edificioAuth.endpoint;
    sellersRequest.target = sellersFrame.name;
    const action = document.createElement("input");
    action.name = "action";
    action.value = "obtenerVendedores";
    const role = document.createElement("input");
    role.name = "rolVendedor";
    role.value = "Externos";
    sellersRequest.append(action, role);
    document.body.appendChild(sellersRequest);
    if (!edificioAuth.authorizeForm(sellersRequest)) {
      failSellers("Ingresá nuevamente para cargar los vendedores.");
      return;
    }
    sellersTimeout = window.setTimeout(function () {
      failSellers("No llegó respuesta al cargar los vendedores. Intentá nuevamente.");
    }, 20000);
    try { sellersRequest.submit(); }
    catch (_) { failSellers("No se pudieron cargar los vendedores. Intentá nuevamente."); }
  }
  sellersRetry.addEventListener("click", loadSellers);

  function finish() {
    window.clearTimeout(timeout);
    pending = false;
    register.disabled = !sellersReady;
    clear.disabled = false;
    form.removeAttribute("aria-busy");
    window.surveyPageLoader.setBusy(false);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    syncServices();
    syncPayment();
    syncPlan();
    if (pending || !sellersReady || !form.reportValidity()) return;
    if (!seller.value) {
      status.hidden = false;
      status.textContent = "No se pudo identificar al vendedor. Ingresá nuevamente.";
      return;
    }
    if (!edificioAuth.authorizeForm(form)) return;
    form.action = edificioAuth.endpoint;
    pending = true;
    register.disabled = true;
    clear.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.hidden = false;
    status.textContent = savingLabel;
    window.surveyPageLoader.setBusy(true, savingLabel);
    timeout = window.setTimeout(function () {
      finish();
      status.textContent = "No llegó la confirmación. Revisá la planilla antes de volver a registrar para evitar duplicados.";
    }, 45000);
    try { form.submit(); }
    catch (_) {
      finish();
      status.textContent = "No se pudo enviar " + recordLabel + ". Intentá nuevamente.";
    }
  });

  window.addEventListener("message", function (event) {
    if (sellersLoading && edificioAuth.fromFrame(event, sellersFrame) && event.data) {
      const data = event.data;
      if (["auth-required", "auth-forbidden"].includes(data.type)) {
        failSellers(data.message || "No se pudo validar el acceso.");
        return;
      }
      if (data.type === "edificio-sellers") {
        const sellers = Array.isArray(data.results) ? Array.from(new Set(data.results.filter(function (name) {
          return typeof name === "string" && name.trim();
        }).map(function (name) { return name.trim(); }))) : [];
        if (!data.success || !sellers.length || !data.record || data.record.rolVendedor !== "Externos") {
          failSellers(!data.success ? (data.message || "No se pudieron cargar los vendedores de Externos.")
            : "No hay una lista válida de vendedores de Externos disponible.");
          return;
        }
        finishSellers();
        seller.replaceChildren(new Option("Seleccionar vendedor", ""));
        sellers.forEach(function (name) { seller.appendChild(new Option(name, name)); });
        seller.disabled = false;
        sellersReady = true;
        register.disabled = false;
        sellersStatus.hidden = true;
        sellersRetry.hidden = true;
        updateSellerStyle();
        return;
      }
    }
    if (!pending || !edificioAuth.fromFrame(event, frame) || !event.data) return;
    const data = event.data;
    if (![responseType, "auth-required", "auth-forbidden"].includes(data.type)) return;
    finish();
    if (data.success && data.type === responseType) {
      form.reset();
      register.disabled = true;
      successDialog.addEventListener("close", function () {
        window.location.href = "index.html?modulo=externos";
      }, { once: true });
      successDialog.showModal();
      window.setTimeout(function () { successDialog.close(); }, 2000);
    }
    status.hidden = false;
    status.textContent = data.message || "No se pudo guardar " + recordLabel + ".";
  });

  form.addEventListener("reset", function (event) {
    if (pending) { event.preventDefault(); return; }
    if (serviceOptions.length || paymentStatus || planStatus || canChooseSeller) window.setTimeout(function () {
      syncServices();
      syncPayment();
      syncPlan();
      updateSellerStyle();
    }, 0);
    status.hidden = true;
    status.textContent = "";
  });
  if (canChooseSeller) loadSellers();
})();
