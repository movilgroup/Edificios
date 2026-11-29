(function () {
  "use strict";
  const session = edificioAuth.session();
  if (!session || !edificioAuth.hasRole("Terreno")) return;
  const form = document.getElementById("survey-form");
  const field = document.getElementById("survey-seller");
  if (!edificioAuth.hasRole("Supervisor")) {
    field.defaultValue = String(session.nombre || session.usuario || "").trim();
    field.classList.toggle("has-selection", Boolean(field.value));
    return;
  }

  const select = document.createElement("select");
  select.id = field.id;
  select.name = field.name;
  select.required = true;
  select.setAttribute("aria-describedby", "survey-sellers-status");
  field.replaceWith(select);
  select.addEventListener("change", function () {
    select.classList.toggle("has-selection", Boolean(select.value));
  });
  const status = document.getElementById("survey-sellers-status");
  const retry = document.getElementById("survey-sellers-retry");
  const register = document.getElementById("register-survey");
  let pending = false;

  function loadSellers() {
    if (pending) return;
    pending = true;
    window.surveyPageLoader.setBusy(true);
    select.disabled = true;
    register.disabled = true;
    select.setAttribute("aria-busy", "true");
    select.replaceChildren(new Option("Cargando vendedores...", ""));
    select.classList.remove("has-selection");
    status.textContent = "Cargando vendedores...";
    status.hidden = false;
    retry.hidden = true;
    const frame = document.createElement("iframe");
    frame.name = "survey-sellers-" + Date.now();
    frame.title = "Lista de vendedores";
    frame.hidden = true;
    const request = document.createElement("form");
    request.action = edificioAuth.endpoint;
    request.target = frame.name;
    request.hidden = true;
    const action = document.createElement("input");
    action.name = "action";
    action.value = "obtenerVendedores";
    const role = document.createElement("input");
    role.name = "rolVendedor";
    role.value = "Terreno";
    request.append(action, role);
    document.body.append(frame, request);
    let timeout;

    function cleanup() {
      window.clearTimeout(timeout);
      window.removeEventListener("message", receive);
      frame.remove();
      request.remove();
      pending = false;
      select.setAttribute("aria-busy", "false");
      window.surveyPageLoader.setBusy(false);
    }

    function fail(message) {
      cleanup();
      select.replaceChildren(new Option("Vendedores no disponibles", ""));
      status.textContent = message;
      retry.hidden = false;
    }

    function receive(event) {
      if (!edificioAuth.fromFrame(event, frame) || !event.data) return;
      const data = event.data;
      const sellers = Array.isArray(data.results) ? Array.from(new Set(data.results
        .filter(function (seller) { return typeof seller === "string" && seller.trim(); })
        .map(function (seller) { return seller.trim(); }))) : [];
      if (data.type !== "edificio-sellers" || !data.success || !sellers.length) {
        fail(data.message || "No se pudieron cargar los vendedores. Intentá nuevamente.");
        return;
      }
      if (!data.record || data.record.rolVendedor !== "Terreno") {
        fail("No se pudo validar el rol de los vendedores. Intentá nuevamente.");
        return;
      }
      cleanup();
      select.replaceChildren(new Option("Seleccionar vendedor", ""));
      sellers.forEach(function (seller) { select.appendChild(new Option(seller, seller)); });
      select.disabled = false;
      register.disabled = false;
      status.hidden = true;
      status.textContent = "";
    }

    window.addEventListener("message", receive);
    timeout = window.setTimeout(function () {
      fail("No llegó respuesta al cargar los vendedores. Intentá nuevamente.");
    }, 20000);
    if (!edificioAuth.authorizeForm(request)) {
      fail("Ingresá nuevamente para cargar los vendedores.");
      return;
    }
    try { request.submit(); }
    catch (_) { fail("No se pudieron cargar los vendedores. Intentá nuevamente."); }
  }

  retry.addEventListener("click", loadSellers);
  form.addEventListener("reset", function () {
    select.selectedIndex = 0;
    select.classList.remove("has-selection");
  });
  loadSellers();
})();
