(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    if (!document.body.classList.contains("supervisor-home")) return;
    const dateFilter = document.getElementById("home-date");
    const dateControl = bindDashboardDate(dateFilter);
    const clearDate = document.getElementById("home-clear-date");
    function changeDate() {
      clearDate.hidden = !dateFilter.value;
      document.getElementById("home-date-status").textContent = dateControl.read()
        ? "Fecha de relevamiento: " + dateFilter.value
        : "Mostrando todas las fechas.";
      window.dispatchEvent(new CustomEvent("home-date-changed"));
    }
    dateFilter.addEventListener("change", changeDate);
    clearDate.addEventListener("click", function () {
      dateFilter.value = "";
      dateFilter.setCustomValidity("");
      changeDate();
    });
    const status = document.getElementById("home-buildings-chart-status");
    const retry = document.getElementById("home-buildings-chart-retry");
    const bars = document.getElementById("home-buildings-chart-bars");
    const axis = document.getElementById("home-buildings-chart-axis");
    const connectedStatus = document.getElementById("home-connected-status");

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
      const selectedDate = dateControl.read();
      records = records.filter(function (record) {
        return !selectedDate || record.fechaRelevamiento === selectedDate;
      });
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

    function update(state) {
      retry.hidden = !state.error;
      if (state.pending) {
        status.textContent = "Cargando relevamientos de Edificios...";
        connectedStatus.textContent = "Cargando edificios...";
        bars.setAttribute("aria-busy", "true");
        return;
      }
      bars.removeAttribute("aria-busy");
      if (state.error) {
        status.textContent = state.error;
        connectedStatus.textContent = state.error;
        return;
      }
      if (Array.isArray(state.results)) render(state.results);
    }
    window.addEventListener("building-records-updated", function (event) { update(event.detail); });
    window.addEventListener("home-date-changed", function () { update(window.edificioBuildings.getState()); });
    retry.addEventListener("click", function () { window.edificioBuildings.reload(); });
    update(window.edificioBuildings.getState());
  });
})();
