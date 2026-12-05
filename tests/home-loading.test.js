const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function setup(desktop, mode = "home") {
  const ready = [], events = new Map(), nodes = new Map(), requests = [], timers = new Map();
  let busy = false, timerId = 0;
  function element(tag = "div") {
    const handlers = new Map();
    return {
      tag, children: [], style: {}, dataset: {}, validity: {}, value: "", textContent: "", hidden: false,
      setAttribute() {}, removeAttribute() {}, remove() {}, focus() {},
      setCustomValidity(message) { this.validity.customError = Boolean(message); }, reportValidity() {},
      append(...items) { this.children.push(...items); },
      appendChild(item) { this.children.push(item); },
      replaceChildren(...items) { this.children = items; },
      addEventListener(name, handler) {
        const previous = handlers.get(name);
        handlers.set(name, () => { previous?.(); handler(); });
      },
      click() { handlers.get("click")?.(); },
      change() { handlers.get("change")?.(); },
      submit() { requests.push(this); }
    };
  }
  function get(id) {
    if (mode === "home" && ["dashboard-building-search", "dashboard-building-list"].includes(id)) return null;
    if (!nodes.has(id)) nodes.set(id, Object.assign(element(), { id }));
    return nodes.get(id);
  }
  if (mode === "follow-up") get("building-search-menu").hidden = true;
  const context = vm.createContext({
    console, Intl,
    CustomEvent: function (type, options = {}) { this.type = type; this.detail = options.detail; },
    document: {
      body: { classList: { contains: name => mode === "home" && name === "supervisor-home" }, append() {} },
      addEventListener: (name, handler) => { if (name === "DOMContentLoaded") ready.push(handler); },
      getElementById: get, createElement: element
    },
    edificioAuth: { hasRole: () => true, authorizeForm: () => true, fromFrame: event => event.trusted, endpoint: "https://example.test" },
    window: {
      matchMedia: () => ({ matches: desktop, addEventListener() {} }),
      edificioHomeLoader: { setBusy(value) { busy = value; } },
      addEventListener(name, handler) {
        if (!events.has(name)) events.set(name, new Set());
        events.get(name).add(handler);
      },
      removeEventListener(name, handler) { events.get(name)?.delete(handler); },
      dispatchEvent(event) { for (const handler of [...(events.get(event.type) || [])]) handler(event); },
      setTimeout(handler) { timers.set(++timerId, handler); return timerId; },
      clearTimeout(id) { timers.delete(id); }
    }
  });
  for (const file of ["turnos.js", "fecha-busqueda.js", "edificios.js", "inicio.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context);
  }
  ready.forEach(handler => handler());
  return {
    get, requests, controller: context.window.edificioBuildings, get busy() { return busy; },
    respond(data, trusted = true) { context.window.dispatchEvent({ type: "message", data, trusted }); },
    timeout() { [...timers.values()].forEach(handler => handler()); }
  };
}

for (const desktop of [true, false]) {
  const home = setup(desktop);
  assert.equal(home.requests.length, 1, "Charts and panel use one request on desktop and mobile");
  assert.equal(home.requests[0].children[0].value, "listarEdificios");
  assert.equal(home.busy, true);
  home.respond({ type: "edificio-list", success: true, results: [] }, false);
  assert.equal(home.busy, true, "Untrusted responses are ignored");
  const results = [{ id: "1", nombre: "Test", vendedor: "Seller", fechaRelevamiento: "2026-11-30", cableado: "Si", puntoBonificado: "No", visitaHoy: true }];
  home.respond({ type: "edificio-list", success: true, results });
  assert.equal(home.busy, false);
  assert.equal(home.get("dashboard-building-total").textContent, 1, "Panel renders shared data");
  assert.equal(home.get("dashboard-building-shift").disabled, true, "An older service disables the shift filter without hiding existing records");
  assert.equal(home.get("home-buildings-chart-bars").children.length, 1, "Chart renders the same response");
  assert.match(home.get("home-connected-yes").textContent, /1/);
  home.get("home-date").value = "01/12/2026";
  home.get("home-date").change();
  assert.equal(home.get("home-buildings-chart-bars").children.length, 0, "Date excludes other days");
  assert.equal(home.get("home-connected-content").hidden, true, "Date also filters connected buildings");
  assert.equal(home.get("home-clear-date").hidden, false);
  home.get("home-date").value = "30/11/2026";
  home.get("home-date").change();
  assert.equal(home.get("home-buildings-chart-bars").children.length, 1, "Exact survey date matches");
  assert.match(home.get("home-date-status").textContent, /30\/11\/2026/);
  home.get("home-date").value = "31/11/2026";
  home.get("home-date").change();
  assert.equal(home.get("home-date").validity.customError, true, "Impossible dates are flagged");
  home.get("home-clear-date").click();
  assert.equal(home.get("home-date").value, "");
  assert.equal(home.get("home-clear-date").hidden, true);
  assert.equal(home.get("home-connected-content").hidden, false, "Clearing restores all records");
  home.get("home-buildings-chart-retry").click();
  home.get("dashboard-building-retry").click();
  assert.equal(home.requests.length, 2, "Concurrent retries do not duplicate requests");
  home.respond({ type: "edificio-list", success: false, message: "Read failed" });
  assert.equal(home.get("home-buildings-chart-status").textContent, "Read failed");
  assert.equal(home.get("dashboard-building-status").textContent, "Read failed");
  assert.equal(home.get("home-buildings-chart-retry").hidden, false);
  assert.equal(home.busy, false);
  home.get("dashboard-building-retry").click();
  home.respond({ type: "edificio-list", success: true, results: [] });
  assert.equal(home.get("dashboard-building-total").textContent, 0);
  assert.equal(home.get("home-buildings-chart-bars").children.length, 0);
  home.get("home-buildings-chart-retry").click();
  home.timeout();
  assert.equal(home.busy, false, "Timeout releases loading state for both consumers");
  assert.equal(home.get("home-buildings-chart-retry").hidden, false);
}
const panel = setup(true);
const surveyDay = "2026-12-04";
const building = (id, horaRelevamiento, fechaRelevamiento = surveyDay, vendedor = "Ana") => (
  { id, horaRelevamiento, fechaRelevamiento, vendedor, puntoBonificado: "Si", cableado: "Si", visitaHoy: id === "4" }
);
panel.respond({ type: "edificio-list", success: true, results: [
  building("1", "08:00"), building("2", "13:00"), building("3", "13:01"), building("4", "14:00"),
  building("5", "22:00"), building("6", "22:01"), building("7", ""),
  building("8", "09:00", "2026-12-05"), building("9", "09:00", surveyDay, "Bruno")
] });
const shift = panel.get("dashboard-building-shift");
const date = panel.get("dashboard-building-date");
const seller = panel.get("dashboard-building-seller");
const total = panel.get("dashboard-building-total");
assert.equal(shift.disabled, false);
assert.equal(total.textContent, 9, "All shifts includes buildings without a time and outside both shifts");
date.value = "04/12/2026";
date.change();
assert.equal(date.dataset.filterActive, "true");
shift.value = "morning";
shift.change();
assert.equal(total.textContent, 3, "Morning uses the same inclusive boundaries as Externos and respects the date");
seller.value = "Ana";
seller.change();
assert.equal(total.textContent, 2, "The shift also respects the selected seller");
assert.equal(panel.get("dashboard-building-connected").textContent, 2);
assert.equal(panel.get("building-sellers-body").children[0].children[2].textContent, 2);
shift.value = "afternoon";
shift.change();
assert.equal(total.textContent, 2, "Afternoon includes 14:00 and 22:00 but not 22:01");
assert.equal(shift.dataset.filterActive, "true");
panel.get("dashboard-building-clear-date").click();
assert.equal(date.dataset.filterActive, "false");
assert.equal(shift.value, "afternoon", "Clearing the date keeps the shift");
const followUp = setup(true, "follow-up");
assert.equal(followUp.requests.length, 0, "Direct follow-up does not download the hidden desktop list");
followUp.get("building-search-menu").hidden = false;
followUp.controller.loadIfNeeded();
assert.equal(followUp.requests.length, 1, "Returning to the search menu loads its list on demand");
followUp.respond({ type: "edificio-list", success: true, results: [] });
followUp.controller.loadIfNeeded();
assert.equal(followUp.requests.length, 1, "Returning again reuses the loaded list");
console.log("Shared home loading checks passed on desktop and mobile.");
