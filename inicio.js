(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    if (!document.body.classList.contains("supervisor-home")) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const status = document.getElementById("home-buildings-chart-status");
    const retry = document.getElementById("home-buildings-chart-retry");
    const bars = document.getElementById("home-buildings-chart-bars");
    const axis = document.getElementById("home-buildings-chart-axis");
    const connectedStatus = document.getElementById("home-connected-status");
    let loaded = false;
    let pending = false;

    function renderConnected(records) {
      let yes = 0;
      let no = 0;
      records.forEach(function (record) {
        const value = String(record.cableado || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        if (value === "si") yes += 1;
        else if (value === "no") no += 1;
      });
      const total = yes + no;
      document.getElementById("home-connected-content").hidden = !total;
      if (!total) {
        connectedStatus.textContent = records.length ? "No hay datos de acometimiento disponibles." : "No hay edificios para mostrar.";
        return;
      }
      const percent = new Intl.NumberFormat("es", { style: "percent", maximumFractionDigits: 2 });
      const yesLabel = "Sí: " + yes + " (" + percent.format(yes / total) + ")";
      const noLabel = "No: " + no + " (" + percent.format(no / total) + ")";
      document.getElementById("home-connected-yes").textContent = yesLabel;
      document.getElementById("home-connected-no").textContent = noLabel;
      const pie = document.getElementById("home-connected-pie");
      pie.style.background = "conic-gradient(#b93639 0% " + (yes / total * 100) + "%, #f25558 " + (yes / total * 100) + "% 100%)";
      pie.setAttribute("aria-label", "Edificios acometidos. " + yesLabel + ". " + noLabel + ".");
      const missing = records.length - total;
      connectedStatus.textContent = missing ? missing + " edificios sin dato de acometimiento." : "";
    }

    function render(records) {
      renderConnected(records);
      const months = new Map();
      let missing = 0;
      records.forEach(function (record) {
        const date = String(record.fechaRelevamiento || "");
        if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(date)) { missing += 1; return; }
        const month = date.slice(0, 7);
        months.set(month, (months.get(month) || 0) + 1);
      });
      const groups = Array.from(months.entries()).sort(function (a, b) { return b[0].localeCompare(a[0]); });
      bars.replaceChildren();
      axis.replaceChildren();
      axis.hidden = !groups.length;
      if (!groups.length) {
        status.textContent = records.length ? "No hay fechas de relevamiento disponibles para mostrar el gráfico." : "No hay edificios relevados para mostrar.";
        return;
      }
      const maximumCount = Math.max.apply(null, groups.map(function (group) { return group[1]; }));
      const step = Math.max(1, Math.ceil(maximumCount / 4));
      const maximum = step * 4;
      groups.forEach(function (group) {
        const row = document.createElement("li");
        row.setAttribute("aria-label", group[0] + ": " + group[1] + " edificios relevados");
        const month = document.createElement("span");
        month.className = "home-month-label";
        month.textContent = group[0];
        const track = document.createElement("div");
        track.className = "home-month-track";
        const bar = document.createElement("span");
        bar.className = "home-month-bar";
        bar.style.width = (group[1] / maximum * 100) + "%";
        const count = document.createElement("span");
        count.className = "home-month-count";
        count.textContent = group[1];
        bar.appendChild(count);
        track.appendChild(bar);
        row.append(month, track);
        bars.appendChild(row);
      });
      for (let index = 0; index <= 4; index += 1) {
        const tick = document.createElement("span");
        tick.textContent = index * step;
        axis.appendChild(tick);
      }
      status.textContent = missing ? missing + " edificios sin fecha de relevamiento." : "";
    }

    function load() {
      if (pending || !desktop.matches) return;
      pending = true;
      document.getElementById("loader").setAttribute("aria-label", "Cargando gráficos...");
      window.edificioHomeLoader.setBusy(true);
      retry.hidden = true;
      status.textContent = "Cargando relevamientos de Edificios...";
      connectedStatus.textContent = "Cargando edificios...";
      bars.setAttribute("aria-busy", "true");
      const frame = document.createElement("iframe");
      frame.name = "home-buildings-monthly-" + Date.now();
      frame.title = "Respuesta de relevamientos mensuales de Edificios";
      frame.hidden = true;
      const form = document.createElement("form");
      form.hidden = true;
      form.action = edificioAuth.endpoint;
      form.target = frame.name;
      const action = document.createElement("input");
      action.type = "hidden";
      action.name = "action";
      action.value = "listarEdificios";
      form.appendChild(action);
      document.body.append(frame, form);
      let timeout;
      function cleanup() {
        window.clearTimeout(timeout);
        window.removeEventListener("message", receive);
        frame.remove();
        form.remove();
        pending = false;
        bars.removeAttribute("aria-busy");
        window.edificioHomeLoader.setBusy(false);
      }
      function fail(message) {
        cleanup();
        status.textContent = message;
        connectedStatus.textContent = message;
        retry.hidden = false;
      }
      function receive(event) {
        if (!edificioAuth.fromFrame(event, frame) || !event.data) return;
        const data = event.data;
        if (["auth-required", "auth-forbidden"].includes(data.type)) {
          fail(data.message || "No se pudo validar el acceso.");
          return;
        }
        if (data.type !== "edificio-list") return;
        if (!data.success || !Array.isArray(data.results)) {
          fail(data.message || "No se pudieron cargar los relevamientos.");
          return;
        }
        cleanup();
        loaded = true;
        render(data.results);
      }
      window.addEventListener("message", receive);
      timeout = window.setTimeout(function () { fail("No se pudieron cargar los relevamientos. Intentá nuevamente."); }, 45000);
      if (!edificioAuth.authorizeForm(form)) {
        fail("Ingresá nuevamente para cargar los relevamientos.");
        return;
      }
      try { form.submit(); }
      catch (_) { fail("No se pudieron consultar los relevamientos. Intentá nuevamente."); }
    }
    retry.addEventListener("click", load);
    desktop.addEventListener("change", function () { if (!loaded) load(); });
    load();
  });
})();
