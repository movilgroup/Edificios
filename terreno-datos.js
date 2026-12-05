(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    const isHome = document.body.classList.contains("supervisor-home");
    if (!edificioAuth.hasRole("Supervisor") ||
        !(isHome || document.body.classList.contains("terrain-menu"))) return;
    let pending = false;
    let sequence = 0;
    const retry = document.getElementById("terrain-retry");
    function publish(error, includesCommercial) {
      retry.hidden = !error;
      window.dispatchEvent(new CustomEvent("terrain-load-state", { detail: { pending: pending, error: error || "", includesCommercial: includesCommercial } }));
    }
    function load() {
      if (pending) return;
      pending = true;
      publish();
      const frame = document.createElement("iframe");
      frame.name = "terrain-dashboard-" + (++sequence);
      frame.title = "Respuesta del listado de Externos";
      frame.hidden = true;
      const form = document.createElement("form");
      form.hidden = true;
      form.action = edificioAuth.endpoint;
      form.target = frame.name;
      const action = document.createElement("input");
      action.name = "action";
      action.value = "listarRelevamientos";
      form.appendChild(action);
      if (isHome) {
        const includeCommercial = document.createElement("input");
        includeCommercial.name = "incluirDesembarco";
        includeCommercial.value = "1";
        form.appendChild(includeCommercial);
      }
      document.body.append(frame, form);
      let timeout;
      function finish(error, includesCommercial) {
        window.clearTimeout(timeout);
        window.removeEventListener("message", receive);
        form.remove();
        frame.remove();
        pending = false;
        publish(error, includesCommercial);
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
          finish(data.message || "No se pudieron cargar los registros de Externos.");
          return;
        }
        finish("", data.record?.incluyeDesembarco === true);
        window.terrenoDashboard.setRecords(data.results);
      }
      window.addEventListener("message", receive);
      timeout = window.setTimeout(function () { finish("No llegó la respuesta de Externos. Intentá nuevamente."); }, 45000);
      if (!edificioAuth.authorizeForm(form)) {
        finish("Ingresá nuevamente para cargar los registros de Externos.");
        return;
      }
      try { form.submit(); }
      catch (_) { finish("No se pudo consultar el listado de Externos. Intentá nuevamente."); }
    }
    window.terrenoData = { reload: load };
    retry.addEventListener("click", load);
    window.addEventListener("pageshow", function (event) { if (event.persisted) load(); });
    load();
  });
})();
