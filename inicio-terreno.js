(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    if (!document.body.classList.contains("supervisor-home")) return;
    const dateFilter = document.getElementById("home-date");
    const surveysFilter = document.getElementById("home-terrain-surveys");
    const commercialFilter = document.getElementById("home-terrain-commercial");
    const sourceStatus = document.getElementById("home-terrain-source-status");
    let loadState = {};
    const bars = document.getElementById("home-terrain-bars");
    const pie = document.getElementById("home-terrain-pie");
    const legend = document.getElementById("home-terrain-pie-legend");
    const content = document.getElementById("home-terrain-pie-content");
    const barStatus = document.getElementById("home-terrain-bars-status");
    const pieStatus = document.getElementById("home-terrain-pie-status");
    const percentage = new Intl.NumberFormat("es", { style: "percent", maximumFractionDigits: 2 });
    const colors = ["#b93639", "#f25558", "#e58b4b", "#d3b454", "#5ba1a6", "#8581b8", "#b96c93", "#7ba46b"];

    function render(records) {
      const selectedDate = readDisplayDate(dateFilter.value);
      if (Array.isArray(records)) {
        records = records.filter(function (record) {
          const selectedSource = record.tipo === "desembarco" ? commercialFilter.checked : surveysFilter.checked;
          return selectedSource && (!selectedDate || record.fecha === selectedDate);
        });
      }
      bars.replaceChildren();
      legend.replaceChildren();
      pie.style.background = "";
      const available = Array.isArray(records) && records.length > 0;
      bars.hidden = !available;
      content.hidden = !available;
      if (!available) {
        const message = !surveysFilter.checked && !commercialFilter.checked
          ? "Seleccioná Relevamientos o Desembarco."
          : Array.isArray(records) ? "No hay registros para los filtros seleccionados." : "No hay datos de Externos disponibles.";
        barStatus.textContent = message;
        pieStatus.textContent = "";
        return;
      }
      const grouped = new Map();
      records.forEach(function (record) {
        const name = String(record.vendedor || "").trim().replace(/\s+/g, " ");
        const key = name.toLocaleLowerCase("es");
        if (!grouped.has(key)) grouped.set(key, { name: name || "Sin vendedor", hasSeller: Boolean(name), count: 0 });
        grouped.get(key).count += 1;
      });
      const groups = Array.from(grouped.values()).sort(function (a, b) {
        return b.count - a.count || a.name.localeCompare(b.name, "es");
      });
      const leader = groups.find(function (group) { return group.hasSeller; });
      const maximum = Math.max(1, Math.ceil(groups[0].count / 4)) * 4;
      const segments = [];
      const descriptions = [];
      let start = 0;
      groups.forEach(function (group, index) {
        const color = colors[index % colors.length];
        const isLeader = group.hasSeller && group.count === leader?.count;
        const share = group.count / records.length;
        const description = group.name + ": " + group.count + " (" + percentage.format(share) + ")";
        descriptions.push(description);
        const row = document.createElement("li");
        row.setAttribute("aria-label", description);
        const track = document.createElement("div");
        track.className = "home-terrain-column-track";
        const bar = document.createElement("div");
        bar.className = isLeader ? "home-terrain-column home-terrain-column-leader" : "home-terrain-column";
        bar.style.height = (group.count / maximum * 100) + "%";
        bar.style.backgroundColor = isLeader ? "#e7bb4f" : color;
        const count = document.createElement("span");
        count.className = "home-terrain-count";
        count.textContent = group.count;
        bar.appendChild(count);
        track.appendChild(bar);
        const label = document.createElement("span");
        label.className = "home-terrain-seller";
        label.textContent = group.name;
        row.append(track, label);
        bars.appendChild(row);
        const entry = document.createElement("li");
        const key = document.createElement("span");
        key.className = "home-pie-key";
        key.style.backgroundColor = color;
        key.setAttribute("aria-hidden", "true");
        const text = document.createElement("span");
        text.textContent = description;
        entry.append(key, text);
        legend.appendChild(entry);
        const end = index === groups.length - 1 ? 100 : start + share * 100;
        segments.push(color + " " + start + "% " + end + "%");
        start = end;
      });
      pie.style.background = "conic-gradient(" + segments.join(", ") + ")";
      pie.setAttribute("aria-label", "Participación en los registros de Externos. " + descriptions.join(". "));
      barStatus.textContent = records.length === 1 ? "1 registro en total." : records.length + " registros en total.";
      pieStatus.textContent = "";
    }

    window.addEventListener("terrain-records-updated", function (event) {
      render(event.detail);
    });
    function updateFilters() {
      if (!loadState.pending && !loadState.error) render(window.terrenoDashboard.getRecords());
    }
    window.addEventListener("home-date-changed", updateFilters);
    surveysFilter.addEventListener("change", updateFilters);
    commercialFilter.addEventListener("change", updateFilters);
    window.addEventListener("terrain-load-state", function (event) {
      const state = event.detail;
      loadState = state;
      commercialFilter.disabled = state.includesCommercial !== true;
      const missingCommercial = state.includesCommercial === false && !state.pending && !state.error;
      if (missingCommercial) commercialFilter.checked = false;
      sourceStatus.hidden = !missingCommercial;
      sourceStatus.textContent = missingCommercial ? "Actualizá el servicio de datos para consultar Desembarco." : "";
      if (state.pending || state.error) {
        barStatus.textContent = state.error || "Cargando registros de Externos...";
        pieStatus.textContent = "";
      }
    });
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "logout-button";
    retry.textContent = "Reintentar";
    retry.hidden = true;
    barStatus.insertAdjacentElement("afterend", retry);
    retry.addEventListener("click", function () { window.terrenoData.reload(); });
    window.addEventListener("terrain-load-state", function (event) { retry.hidden = !event.detail.error; });
    render(window.terrenoDashboard ? window.terrenoDashboard.getRecords() : null);
  });
})();
