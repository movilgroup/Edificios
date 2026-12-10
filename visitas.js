(function () {
  "use strict";
  const session = edificioAuth.session();
  if (!session || !["edificios", "full", "supervisor", "gerencia", "backoffice"].includes(session.rol.trim().toLowerCase())) return;
  const isSupervisor = ["supervisor", "gerencia", "backoffice"].includes(session.rol.trim().toLowerCase());

  const storageKey = "edificio-visitas-inicio";
  try {
    if (sessionStorage.getItem(storageKey) === session.token) return;
  } catch (_) { /* El aviso puede funcionar aunque el almacenamiento no esté disponible. */ }

  const dialog = document.getElementById("today-visits");
  const status = document.getElementById("today-visits-status");
  const list = document.getElementById("today-visits-list");
  const retry = document.getElementById("today-visits-retry");
  const form = document.getElementById("today-visits-form");
  const frame = document.querySelector('iframe[name="today-visits-response"]');
  let pending = false;
  let timeout;

  function fail(message) {
    pending = false;
    window.clearTimeout(timeout);
    list.removeAttribute("aria-busy");
    status.textContent = message;
    retry.hidden = false;
  }

  function loadVisits() {
    if (pending) return;
    if (!edificioAuth.authorizeForm(form)) return;
    const today = new Date();
    // Usar la fecha local evita cambiar de día al convertirla a UTC.
    form.elements.busqueda.value = today.getFullYear() + "-" +
      String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    document.getElementById("today-visits-date").textContent = form.elements.busqueda.value.split("-").reverse().join("/");
    form.action = edificioAuth.endpoint;
    pending = true;
    retry.hidden = true;
    list.replaceChildren();
    list.setAttribute("aria-busy", "true");
    status.textContent = "Cargando las visitas de hoy...";
    timeout = window.setTimeout(function () {
      fail("No se pudieron cargar las visitas. Intentá nuevamente.");
    }, 35000);
    form.submit();
  }

  window.addEventListener("message", function (event) {
    if (!pending || !edificioAuth.fromFrame(event, frame) || !event.data) return;
    const data = event.data;
    if (data.type === "auth-required") {
      pending = false;
      window.clearTimeout(timeout);
      edificioAuth.requireLogin();
      return;
    }
    if (data.type === "auth-forbidden") {
      fail("Tu usuario no tiene acceso a las visitas de Edificios.");
      retry.hidden = true;
      return;
    }
    if (data.type !== "consulta-search") return;
    if (!data.success || !Array.isArray(data.results)) {
      fail(data.message || "No se pudieron cargar las visitas. Intentá nuevamente.");
      return;
    }
    pending = false;
    window.clearTimeout(timeout);
    list.removeAttribute("aria-busy");
    const visits = data.results;
    status.textContent = visits.length
      ? "Tenés " + visits.length + (visits.length === 1 ? " visita programada para hoy." : " visitas programadas para hoy.")
      : "No hay visitas programadas para hoy.";
    visits.forEach(function (building) {
      const item = document.createElement("li");
      const name = document.createElement("h3");
      name.textContent = building.nombre || "Edificio sin nombre";
      const address = document.createElement("p");
      address.textContent = building.direccion || "Sin dirección registrada";
      const seller = document.createElement("p");
      seller.className = "today-visit-seller";
      seller.textContent = "Vendedor: " + (building.vendedor || "Sin vendedor registrado");
      item.append(name, address, seller);
      list.append(item);
    });
    if (isSupervisor && visits.length) dialog.showModal();
    try { sessionStorage.setItem(storageKey, session.token); } catch (_) { }
  });

  document.getElementById("today-visits-close").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("close", function () {
    pending = false;
    window.clearTimeout(timeout);
  });
  retry.addEventListener("click", loadVisits);
  window.addEventListener("home-ready", function () {
    if (!isSupervisor) dialog.showModal();
    loadVisits();
  }, { once: true });
})();
