(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    if (!edificioAuth.hasRole("Supervisor") ||
        !(document.body.classList.contains("supervisor-home") || document.body.classList.contains("terrain-menu"))) return;
    let pending = false;
    let sequence = 0;
    const retry = document.getElementById("terrain-retry");
    function publish(error) {
      retry.hidden = !error;
      window.dispatchEvent(new CustomEvent("terrain-load-state", { detail: { pending: pending, error: error || "" } }));
    }
    function load() {
      if (pending) return;
      pending = true;
      publish();
      const frame = document.createElement("iframe");
      frame.name = "terrain-dashboard-" + (++sequence);
      frame.title = "Respuesta del listado de relevamientos";
      frame.hidden = true;
      const form = document.createElement("form");
      form.hidden = true;
      form.action = edificioAuth.endpoint;
      form.target = frame.name;
      const action = document.createElement("input");
      action.name = "action";
      action.value = "listarRelevamientos";
      form.appendChild(action);
      document.body.append(frame, form);
      let timeout;
      function finish(error) {
        window.clearTimeout(timeout);
        window.removeEventListener("message", receive);
        form.remove();
        frame.remove();
        pending = false;
        publish(error);
      }
      function receive(event) {
        if (!edificioAuth.fromFrame(event, frame) || !event.data) return;
        const data = event.data;
        if (["auth-required", "auth-forbidden"].includes(data.type)) {
          finish(data.message || "No se pudo validar el acceso.");
          return;
        }
        if (data.type !== "terrain-list") return;
        if (!data.success || !Array.isArray(data.results)) {
          finish(data.message || "No se pudieron cargar los relevamientos.");
          return;
        }
        finish();
        window.terrenoDashboard.setRecords(data.results);
      }
      window.addEventListener("message", receive);
      timeout = window.setTimeout(function () { finish("No llegó la respuesta de los relevamientos. Intentá nuevamente."); }, 45000);
      if (!edificioAuth.authorizeForm(form)) {
        finish("Ingresá nuevamente para cargar los relevamientos.");
        return;
      }
      try { form.submit(); }
      catch (_) { finish("No se pudo consultar el listado de relevamientos. Intentá nuevamente."); }
    }
    window.terrenoData = { reload: load };
    retry.addEventListener("click", load);
    window.addEventListener("pageshow", function (event) { if (event.persisted) load(); });
    load();
  });
})();
