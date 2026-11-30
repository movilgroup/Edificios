(function () {
  "use strict";
  const session = edificioAuth.session();
  if (!session || !edificioAuth.hasRole("Externos")) return;
  const form = document.getElementById("survey-form");
  const isCommercial = form.dataset.kind === "commercial";
  const responseType = isCommercial ? "commercial-submit" : "survey-submit";
  const recordLabel = isCommercial ? "la acción comercial" : "el relevamiento";
  const savingLabel = isCommercial ? "Guardando acción comercial..." : "Guardando relevamiento...";
  const seller = document.getElementById("survey-seller");
  const status = document.getElementById("survey-status");
  const register = document.getElementById("register-survey");
  const clear = document.getElementById("clear-form");
  const frame = document.querySelector('iframe[name="survey-response"]');
  const successDialog = document.getElementById("registration-success");
  let pending = false;
  let timeout;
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

  // This is also the reset value; the signed-in seller cannot be changed here.
  seller.defaultValue = String(session.nombre || session.usuario || "").trim();
  seller.value = seller.defaultValue;
  seller.classList.toggle("has-selection", Boolean(seller.value));

  function finish() {
    window.clearTimeout(timeout);
    pending = false;
    register.disabled = false;
    clear.disabled = false;
    form.removeAttribute("aria-busy");
    window.surveyPageLoader.setBusy(false);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    syncServices();
    syncPayment();
    syncPlan();
    if (pending || !form.reportValidity()) return;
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
    if (serviceOptions.length || paymentStatus || planStatus) window.setTimeout(function () {
      syncServices();
      syncPayment();
      syncPlan();
    }, 0);
    status.hidden = true;
    status.textContent = "";
  });
})();
