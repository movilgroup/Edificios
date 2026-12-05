(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    const isDashboard = document.body.classList.contains("buildings-menu") ||
      document.body.classList.contains("supervisor-home");
    if ((!isDashboard && !document.getElementById("dashboard-building-search")) || !edificioAuth.hasRole("Edificios")) return;
    if (isDashboard && !edificioAuth.hasRole("Supervisor")) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const status = document.getElementById("dashboard-building-status");
    const search = document.getElementById("dashboard-building-search");
    const list = document.getElementById("dashboard-building-list");
    const retry = document.getElementById("dashboard-building-retry");
    const dateFilter = document.getElementById("dashboard-building-date");
    const dateControl = dateFilter ? bindDashboardDate(dateFilter) : null;
    const shiftFilter = document.getElementById("dashboard-building-shift");
    const clearDate = document.getElementById("dashboard-building-clear-date");
    const dateStatus = document.getElementById("dashboard-building-date-status");
    const sellerFilter = document.getElementById("dashboard-building-seller");
    let buildings = [];
    let pending = false;
    let loaded = false;
    let loadState = { pending: false, results: null, error: "" };

    function publishState(state) {
      loadState = state;
      window.dispatchEvent(new CustomEvent("building-records-updated", { detail: state }));
    }

    // The home charts and the building panel share this page's request.
    window.edificioBuildings = {
      reload: load,
      loadIfNeeded: function () { if (!loaded) load(); },
      getState: function () { return loadState; }
    };

    function sellerBuildings() {
      return buildings.filter(function (building) {
        return !sellerFilter || !sellerFilter.value || String(building.vendedor || "").trim() === sellerFilter.value;
      });
    }

    function populateSellers() {
      const available = buildings.every(function (building) { return typeof building.vendedor === "string"; });
      sellerFilter.replaceChildren();
      const all = document.createElement("option");
      all.value = "";
      all.textContent = "Todos los vendedores";
      sellerFilter.appendChild(all);
      Array.from(new Set(buildings.map(function (building) {
        return String(building.vendedor || "").trim();
      }).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, "es"); }).forEach(function (seller) {
        const option = document.createElement("option");
        option.value = seller;
        option.textContent = seller;
        sellerFilter.appendChild(option);
      });
      sellerFilter.disabled = !available;
    }

    function updateTotal() {
      const selectedDate = dateControl.read();
      const selectedShift = shiftFilter.value;
      dateFilter.dataset.filterActive = String(Boolean(selectedDate));
      shiftFilter.dataset.filterActive = String(Boolean(selectedShift));
      const sellers = sellerBuildings();
      const selectedBuildings = sellers.filter(function (building) {
        return (!selectedDate || building.fechaRelevamiento === selectedDate) &&
          window.relevamientoEnTurno(building.horaRelevamiento, selectedShift);
      });
      document.getElementById("dashboard-building-total").textContent = selectedBuildings.length;
      document.getElementById("dashboard-building-today").textContent = sellers.filter(function (building) { return building.visitaHoy; }).length;
      [
        ["dashboard-building-bonus", "puntoBonificado"],
        ["dashboard-building-connected", "cableado"]
      ].forEach(function (counter) {
        const element = document.getElementById(counter[0]);
        const available = buildings.every(function (building) { return typeof building[counter[1]] === "string"; });
        element.textContent = available ? selectedBuildings.filter(function (building) {
          return normalize(building[counter[1]].trim()) === "si";
        }).length : "-";
        element.title = available ? "" : "Actualizá el servicio de datos para consultar este contador.";
      });
      clearDate.hidden = !dateFilter.value;
      renderTable(selectedBuildings);
    }

    function renderTable(filtered) {
      const body = document.getElementById("building-sellers-body");
      const groups = new Map();
      filtered.forEach(function (building) {
        const seller = String(building.vendedor || "").trim().replace(/\s+/g, " ");
        const date = String(building.fechaRelevamiento || "").trim();
        const key = JSON.stringify([date, seller.toLocaleLowerCase("es")]);
        if (!groups.has(key)) groups.set(key, { seller: seller || "Sin vendedor", date: date, count: 0 });
        groups.get(key).count += 1;
      });
      body.replaceChildren();
      if (!filtered.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 4;
        cell.className = "terrain-table-empty";
        cell.textContent = "No hay datos disponibles para mostrar los relevamientos por vendedor.";
        row.appendChild(cell);
        body.appendChild(row);
      }
      const percentage = new Intl.NumberFormat("es", { style: "percent", maximumFractionDigits: 2 });
      Array.from(groups.values()).sort(function (a, b) { return b.count - a.count || a.seller.localeCompare(b.seller, "es"); }).forEach(function (group) {
        const row = document.createElement("tr");
        const displayDate = group.date ? group.date.split("-").reverse().join("/") : "Sin fecha";
        [displayDate, group.seller, group.count, percentage.format(group.count / filtered.length)].forEach(function (value) {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.appendChild(cell);
        });
        body.appendChild(row);
      });
      status.textContent = filtered.length + " edificios relevados.";
    }

    function normalize(value) {
      return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    }

    function render() {
      if (isDashboard) return;
      const query = normalize(search.value.trim());
      const matches = sellerBuildings().filter(function (building) {
        return normalize([building.nombre, building.direccion].join(" ")).includes(query);
      });
      list.replaceChildren();
      matches.forEach(function (building) {
        const item = document.createElement("li");
        const details = document.createElement("div");
        details.className = "dashboard-building-details";
        const name = document.createElement("h2");
        name.textContent = building.nombre || "Edificio sin nombre";
        const address = document.createElement("p");
        address.textContent = building.direccion || "Sin dirección registrada";
        details.append(name, address);
        if (building.fechaProximaVisita) {
          const visit = document.createElement("p");
          visit.textContent = "Próxima visita: " + building.fechaProximaVisita;
          details.appendChild(visit);
        }
        const actions = document.createElement("div");
        actions.className = "dashboard-building-actions";
        [
          ["Ficha técnica", "Consulta.html?accion=ficha&edificio=" + encodeURIComponent(building.id)],
          ["Editar", "EdificioNuevo.html?editar=" + encodeURIComponent(building.id) + "&nombre=" + encodeURIComponent(building.nombre || "")],
          ["Seguimiento", "Consulta.html?accion=seguimiento&edificio=" + encodeURIComponent(building.id)]
        ].forEach(function (action) {
          const link = document.createElement("a");
          link.textContent = action[0];
          link.href = action[1];
          actions.appendChild(link);
        });
        item.append(details, actions);
        list.appendChild(item);
      });
      status.textContent = !buildings.length ? "No hay edificios cargados."
        : !matches.length ? "No se encontraron edificios."
        : matches.length + (matches.length === 1 ? " edificio" : " edificios");
    }

    function load() {
      if (pending || (!desktop.matches && !(isDashboard && edificioAuth.hasRole("Supervisor")))) return;
      const searchMenu = document.getElementById("building-search-menu");
      if (!isDashboard && searchMenu && searchMenu.hidden) return;
      pending = true;
      publishState({ pending: true, results: null, error: "" });
      if (isDashboard) window.edificioHomeLoader.setBusy(true);
      else if (window.pageLoader) window.pageLoader.showSearch("Cargando edificios...");
      retry.hidden = true;
      if (search) search.disabled = true;
      if (dateControl) dateControl.setDisabled(true);
      if (shiftFilter) shiftFilter.disabled = true;
      if (sellerFilter) sellerFilter.disabled = true;
      status.dataset.error = "false";
      status.dataset.busy = "true";
      status.textContent = "Cargando edificios...";
      if (list) list.setAttribute("aria-busy", "true");
      const frame = document.createElement("iframe");
      frame.name = "buildings-dashboard-" + Date.now();
      frame.title = "Respuesta del listado de edificios";
      frame.hidden = true;
      const form = document.createElement("form");
      form.hidden = true;
      form.action = edificioAuth.endpoint;
      form.target = frame.name;
      const action = document.createElement("input");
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
        status.dataset.busy = "false";
        if (list) list.removeAttribute("aria-busy");
        if (isDashboard) window.edificioHomeLoader.setBusy(false);
        else if (window.pageLoader) window.pageLoader.hideSearch();
      }
      function fail(message) {
        cleanup();
        if (isDashboard) renderTable([]);
        status.dataset.error = "true";
        status.textContent = message;
        retry.hidden = false;
        publishState({ pending: false, results: null, error: message });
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
          fail(data.message || "No se pudieron cargar los edificios.");
          return;
        }
        cleanup();
        buildings = data.results;
        loaded = true;
        if (isDashboard) {
          populateSellers();
          const datesAvailable = buildings.every(function (building) {
            return typeof building.fechaRelevamiento === "string";
          });
          dateControl.setDisabled(!datesAvailable);
          const shiftsAvailable = buildings.every(function (building) {
            return typeof building.horaRelevamiento === "string";
          });
          shiftFilter.disabled = !shiftsAvailable;
          if (!shiftsAvailable) shiftFilter.value = "";
          dateStatus.hidden = datesAvailable && shiftsAvailable;
          dateStatus.textContent = !datesAvailable ? "El filtro por fecha no está disponible."
            : !shiftsAvailable ? "Actualizá el servicio de datos para filtrar por turno." : "";
          updateTotal();
        }
        if (search) search.disabled = false;
        render();
        publishState({ pending: false, results: buildings, error: "" });
      }
      window.addEventListener("message", receive);
      timeout = window.setTimeout(function () { fail("No se pudieron cargar los edificios. Intentá nuevamente."); }, 45000);
      if (!edificioAuth.authorizeForm(form)) {
        fail("Ingresá nuevamente para cargar los edificios.");
        return;
      }
      try { form.submit(); }
      catch (_) { fail("No se pudo consultar el listado. Intentá nuevamente."); }
    }

    if (search) search.addEventListener("input", render);
    if (sellerFilter) sellerFilter.addEventListener("change", function () {
      updateTotal();
      render();
    });
    if (dateFilter) dateFilter.addEventListener("change", updateTotal);
    if (shiftFilter) shiftFilter.addEventListener("change", updateTotal);
    if (clearDate) clearDate.addEventListener("click", function () {
      dateFilter.value = "";
      dateFilter.setCustomValidity("");
      updateTotal();
      dateFilter.focus();
    });
    retry.addEventListener("click", load);
    desktop.addEventListener("change", function () { if (!loaded) load(); });
    load();
  });
})();
