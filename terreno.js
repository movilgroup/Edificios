(function () {
  "use strict";
  const date = document.getElementById("terrain-date");
  const dateControl = bindDashboardDate(date);
  const sellerFilter = document.getElementById("terrain-seller");
  const shiftFilter = document.getElementById("terrain-shift");
  const clear = document.getElementById("terrain-clear-date");
  const status = document.getElementById("terrain-status");
  const sources = bindTerrainSources("terrain", render);
  let records = [];
  let ready = false;

  function sellerName(record) {
    return String(record.vendedor || "").trim().replace(/\s+/g, " ");
  }

  function populateSellers() {
    const selected = sellerFilter.value;
    const names = new Map();
    records.forEach(function (record) {
      const name = sellerName(record);
      const key = name.toLocaleLowerCase("es");
      if (name && !names.has(key)) names.set(key, name);
    });
    sellerFilter.replaceChildren();
    const all = document.createElement("option");
    all.value = "";
    all.textContent = "Todos los vendedores";
    sellerFilter.appendChild(all);
    Array.from(names.entries()).sort(function (a, b) { return a[1].localeCompare(b[1], "es"); }).forEach(function (entry) {
      const option = document.createElement("option");
      option.value = entry[0];
      option.textContent = entry[1];
      sellerFilter.appendChild(option);
    });
    sellerFilter.value = names.has(selected) ? selected : "";
  }

  function renderChart(filtered) {
    const grouped = new Map();
    filtered.forEach(function (record) {
      const seller = sellerName(record);
      const key = seller.toLocaleLowerCase("es");
      if (!grouped.has(key)) grouped.set(key, { seller: seller || "Sin vendedor", hasSeller: Boolean(seller), count: 0 });
      grouped.get(key).count += 1;
    });
    const groups = Array.from(grouped.values()).sort(function (a, b) {
      return b.count - a.count || a.seller.localeCompare(b.seller, "es");
    });
    const bars = document.getElementById("terrain-chart-bars");
    const axis = document.getElementById("terrain-chart-axis");
    const empty = document.getElementById("terrain-chart-empty");
    bars.replaceChildren();
    axis.replaceChildren();
    empty.hidden = groups.length > 0;
    empty.textContent = sources.hasSelection ? "No hay registros para mostrar en este período." : "Seleccioná Relevamientos o Desembarco.";
    axis.hidden = !groups.length;
    if (!groups.length) return;
    const step = Math.max(1, Math.ceil(groups[0].count / 3));
    const maximum = step * 3;
    const leader = groups.find(function (group) { return group.hasSeller; });
    groups.forEach(function (group) {
      const row = document.createElement("li");
      const label = document.createElement("span");
      label.className = "terrain-bar-label";
      label.textContent = group.seller;
      const track = document.createElement("div");
      track.className = "terrain-bar-track";
      const bar = document.createElement("span");
      const isLeader = group.hasSeller && group.count === leader?.count;
      bar.className = isLeader ? "terrain-bar terrain-bar-leader" : "terrain-bar";
      bar.style.width = (group.count / maximum * 100) + "%";
      bar.textContent = group.count;
      track.appendChild(bar);
      row.append(label, track);
      bars.appendChild(row);
    });
    for (let index = 0; index <= 3; index += 1) {
      const tick = document.createElement("span");
      tick.textContent = index * step;
      axis.appendChild(tick);
    }
  }

  function renderSellers(filtered) {
    const body = document.getElementById("terrain-sellers-body");
    const grouped = new Map();
    filtered.forEach(function (record) {
      const supervisor = String(record.supervisor || "").trim().replace(/\s+/g, " ");
      const seller = String(record.vendedor || "").trim().replace(/\s+/g, " ");
      const key = JSON.stringify([supervisor.toLocaleLowerCase("es"), seller.toLocaleLowerCase("es")]);
      if (!grouped.has(key)) grouped.set(key, { supervisor: supervisor || "Sin supervisor", seller: seller || "Sin vendedor", count: 0 });
      grouped.get(key).count += 1;
    });
    body.replaceChildren();
    if (!filtered.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 4;
      cell.className = "terrain-table-empty";
      cell.textContent = "No hay registros para los filtros seleccionados.";
      row.appendChild(cell);
      body.appendChild(row);
      return;
    }
    Array.from(grouped.values()).sort(function (a, b) {
      return b.count - a.count || a.seller.localeCompare(b.seller, "es");
    }).forEach(function (group) {
      const row = document.createElement("tr");
      const percentage = new Intl.NumberFormat("es", { style: "percent", maximumFractionDigits: 0 }).format(group.count / filtered.length);
      [group.supervisor, group.seller, group.count, percentage].forEach(function (value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
      body.appendChild(row);
    });
  }

  function renderCounters(filtered, totalId, sellersId) {
    const sellers = new Set(filtered?.map(function (record) { return sellerName(record).toLocaleLowerCase("es"); }).filter(Boolean));
    document.getElementById(totalId).textContent = filtered ? filtered.length : "—";
    document.getElementById(sellersId).textContent = filtered ? sellers.size : "—";
  }

  function render() {
    if (!ready) return;
    const selectedDate = dateControl.read();
    date.dataset.filterActive = String(Boolean(selectedDate));
    for (const filter of [sellerFilter, shiftFilter]) {
      filter.dataset.filterActive = String(Boolean(filter.value));
    }
    const filtered = records.filter(function (record) {
      return (!selectedDate || record.fecha === selectedDate) &&
        (!sellerFilter.value || sellerName(record).toLocaleLowerCase("es") === sellerFilter.value) &&
        window.relevamientoEnTurno(record.hora, shiftFilter.value);
    });
    const surveys = filtered.filter(function (record) { return record.tipo !== "desembarco"; });
    const commercial = sources.commercialAvailable
      ? filtered.filter(function (record) { return record.tipo === "desembarco"; }) : null;
    renderCounters(surveys, "terrain-total", "terrain-active-sellers");
    renderCounters(commercial, "terrain-commercial-total", "terrain-commercial-active-sellers");
    const selected = filtered.filter(sources.includes);
    renderSellers(selected);
    renderChart(selected);
    clear.hidden = !date.value;
    status.textContent = "";
    status.hidden = true;
  }

  // La fuente proporciona tipo, fecha (yyyy-MM-dd), hora (HH:mm si existe), vendedor y supervisor.
  window.terrenoDashboard = {
    getRecords: function () { return ready ? records.slice() : null; },
    setRecords: function (values) {
      if (!Array.isArray(values)) throw new TypeError("Los relevamientos deben ser una lista.");
      records = values;
      populateSellers();
      ready = true;
      dateControl.setDisabled(false);
      sellerFilter.disabled = false;
      shiftFilter.disabled = false;
      render();
      window.dispatchEvent(new CustomEvent("terrain-records-updated", { detail: records.slice() }));
    }
  };
  date.addEventListener("change", render);
  sellerFilter.addEventListener("change", render);
  shiftFilter.addEventListener("change", render);
  clear.addEventListener("click", function () {
    date.value = "";
    date.setCustomValidity("");
    render();
    date.focus();
  });
  window.addEventListener("terrain-load-state", function (event) {
    const state = event.detail;
    if (state.pending || state.error) {
      status.hidden = false;
      status.textContent = state.error || "Cargando registros de Externos...";
      dateControl.setDisabled(true);
      sellerFilter.disabled = true;
      shiftFilter.disabled = true;
    }
  });
})();
