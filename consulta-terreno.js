(function () {
  "use strict";
  const menu = document.getElementById("terrain-search-menu");
  const form = document.getElementById("terrain-search-form");
  const query = document.getElementById("terrain-search-query");
  const label = document.getElementById("terrain-search-label");
  const calendar = document.getElementById("terrain-search-calendar");
  const picker = document.getElementById("terrain-search-date-picker");
  const byNameButton = document.getElementById("terrain-search-by-name");
  const byDateButton = document.getElementById("terrain-search-by-date");
  let byDate = false;
  const readDate = bindSearchDate(query, calendar, picker, () => byDate);
  const surveys = document.getElementById("terrain-search-surveys");
  const commercial = document.getElementById("terrain-search-commercial");
  const status = document.getElementById("terrain-search-status");
  const results = document.getElementById("terrain-search-results");
  const submit = form.querySelector('[type="submit"]');
  const loader = document.getElementById("search-loader");
  const content = document.querySelector("main");
  function setSearching(busy) {
    loader.hidden = !busy;
    form.inert = busy;
    submit.disabled = busy;
    if (busy) content.setAttribute("aria-busy", "true");
    else content.removeAttribute("aria-busy");
  }
  let cancel = null;
  let sequence = 0;
  const fields = [
    ["Fecha Relevamiento", "fecha"], ["Vendedor", "vendedor"], ["Supervisor", "supervisor"], ["Ciudad", "ciudad"],
    ["Calle Principal", "direccion"], ["Altura", "altura"], ["Calle transversal", "calleTransversal"],
    ["Coordenadas / Plus Code", "coordenadas"], ["Contacto", "contacto"], ["Empresa actual", "empresaActual"],
    ["Tipo de servicio", "tipoServicio"], ["Pago mensual", "pagoMensual"],
    ["Interés del cliente", "interesCliente"], ["Observaciones / reclamos", "observacionesReclamos"],
    ["Posee deuda en Claro", "poseeDeudaClaro"], ["CI deuda", "ciDeuda"], ["Monto deuda", "montoDeuda"],
    ["Latitud", "latitud"], ["Longitud", "longitud"]
  ];
  const commercialFields = [
    ["Fecha Relevamiento", "fecha"], ["Vendedor", "vendedor"], ["Supervisor", "supervisor"],
    ["Ciudad", "ciudad"], ["Tipo de vivienda", "tipoVivienda"], ["Calle Principal", "direccion"],
    ["Altura", "altura"], ["Calle transversal", "calleTransversal"], ["Coordenadas / Plus Code", "coordenadas"],
    ["Contacto", "contacto"], ["Empresa actual", "empresaActual"], ["Plan actual", "planActual"],
    ["Observaciones", "observaciones"], ["Latitud", "latitud"], ["Longitud", "longitud"]
  ];
  function clearSearch() {
    if (cancel) cancel();
    results.replaceChildren();
    status.textContent = "";
  }
  function openSearch(useDate) {
    if (byDate !== useDate) query.value = "";
    byDate = useDate;
    label.textContent = byDate ? "Buscar por fecha de carga" : "Buscar por Nombre";
    query.type = byDate ? "text" : "search";
    query.inputMode = byDate ? "numeric" : "search";
    query.placeholder = byDate ? "dd/mm/yyyy" : "Ingresá el nombre";
    query.setCustomValidity("");
    calendar.hidden = picker.hidden = !byDate;
    query.parentElement.classList.toggle("has-calendar", byDate);
    menu.hidden = true;
    form.hidden = false;
    query.focus();
  }
  byNameButton.addEventListener("click", function () { openSearch(false); });
  byDateButton.addEventListener("click", function () { openSearch(true); });
  document.getElementById("terrain-search-back").addEventListener("click", function () {
    clearSearch();
    form.hidden = true;
    menu.hidden = false;
    (byDate ? byDateButton : byNameButton).focus();
  });
  query.addEventListener("input", clearSearch);
  [surveys, commercial].forEach(function (checkbox) {
    checkbox.addEventListener("change", clearSearch);
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!surveys.checked && !commercial.checked) {
      clearSearch();
      status.textContent = "Seleccioná Relevamiento o Acciones Comerciales para buscar.";
      surveys.focus();
      return;
    }
    const value = byDate ? readDate() : query.value.trim();
    if (!value) {
      query.setCustomValidity(byDate ? "Ingresá una fecha válida en formato dd/mm/yyyy." : "Ingresá un nombre para buscar.");
      query.reportValidity();
      return;
    }
    clearSearch();
    const frame = document.createElement("iframe");
    frame.name = "terrain-search-" + (++sequence);
    frame.title = "Respuesta de búsqueda de relevamientos";
    frame.hidden = true;
    const request = document.createElement("form");
    request.hidden = true;
    request.action = edificioAuth.endpoint;
    request.target = frame.name;
    const type = surveys.checked && commercial.checked ? "todos"
      : surveys.checked ? "relevamientos" : "accionesComerciales";
    const criterion = byDate ? "fechaCarga" : "nombre";
    Object.entries({ action: "buscarRelevamientos", [criterion]: value, tipo: type }).forEach(function (entry) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = entry[0];
      input.value = entry[1];
      request.append(input);
    });
    document.body.append(frame, request);
    let timer;
    function finish() {
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
      frame.remove();
      request.remove();
      setSearching(false);
      results.removeAttribute("aria-busy");
      cancel = null;
    }
    function receive(event) {
      if (!edificioAuth.fromFrame(event, frame) || !event.data) return;
      const data = event.data;
      if (["auth-required", "auth-forbidden"].includes(data.type)) {
        finish();
        status.textContent = data.message || "No se pudo validar el acceso.";
        return;
      }
      if (data.type !== "terrain-search") return;
      finish();
      if (!data.success || !Array.isArray(data.results)) {
        status.textContent = data.message || "No se pudieron consultar los registros.";
        return;
      }
      status.textContent = data.results.length
        ? data.results.length + (data.results.length === 1 ? " registro encontrado." : " registros encontrados.")
        : byDate ? "No se encontraron registros para esa fecha de carga." : "No se encontraron registros con ese nombre para el tipo seleccionado.";
      data.results.forEach(function (record) {
        const card = document.createElement("article");
        card.className = "survey-result";
        const heading = document.createElement("h2");
        heading.textContent = record.nombreApellido || "Registro";
        const commercial = record.tipo === "accionesComerciales";
        const badge = document.createElement("p");
        badge.className = "result-type";
        badge.textContent = commercial ? "Acción comercial" : "Relevamiento";
        const details = document.createElement("dl");
        (commercial ? commercialFields : fields).forEach(function (field) {
          if (record[field[1]] === "" || record[field[1]] == null) return;
          const label = document.createElement("dt");
          label.textContent = field[0];
          const value = document.createElement("dd");
          value.textContent = field[1] === "tipoServicio"
            ? String(record[field[1]]).split(/[\r\n,]+/).map(function (service) { return service.trim(); }).filter(Boolean).join(", ")
            : record[field[1]];
          details.append(label, value);
        });
        card.append(badge, heading, details);
        results.append(card);
      });
    }
    cancel = finish;
    setSearching(true);
    results.setAttribute("aria-busy", "true");
    status.textContent = "";
    window.addEventListener("message", receive);
    timer = window.setTimeout(function () {
      finish();
      status.textContent = "No llegó respuesta. Verificá que Apps Script esté publicado con la búsqueda de relevamientos e intentá nuevamente.";
    }, 45000);
    if (!edificioAuth.authorizeForm(request)) {
      finish();
      status.textContent = "Ingresá nuevamente para buscar relevamientos.";
      return;
    }
    try { request.submit(); }
    catch (_) { finish(); status.textContent = "No se pudo enviar la búsqueda. Intentá nuevamente."; }
  });
  window.addEventListener("pagehide", function () { if (cancel) cancel(); });
  if (new URLSearchParams(window.location.search).get("criterio") === "fechaCarga") {
    commercial.checked = false;
    openSearch(true);
  }
})();
