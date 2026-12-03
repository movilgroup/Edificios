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
      tag, children: [], style: {}, dataset: {}, value: "", textContent: "", hidden: false,
      setAttribute() {}, removeAttribute() {}, remove() {},
      append(...items) { this.children.push(...items); },
      appendChild(item) { this.children.push(item); },
      replaceChildren(...items) { this.children = items; },
      addEventListener(name, handler) { handlers.set(name, handler); },
      click() { handlers.get("click")?.(); },
      change() { handlers.get("change")?.(); },
      submit() { requests.push(this); }
    };
  }
  function get(id) {
    if (mode === "home" && ["dashboard-building-search", "dashboard-building-list"].includes(id)) return null;
    if (!nodes.has(id)) nodes.set(id, element());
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
  for (const file of ["edificios.js", "inicio.js"]) {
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
  assert.equal(home.get("home-buildings-chart-bars").children.length, 1, "Chart renders the same response");
  assert.match(home.get("home-connected-yes").textContent, /1/);
  home.get("home-date").value = "2026-12-01";
  home.get("home-date").change();
  assert.equal(home.get("home-buildings-chart-bars").children.length, 0, "Date excludes other days");
  assert.equal(home.get("home-connected-content").hidden, true, "Date also filters connected buildings");
  assert.equal(home.get("home-clear-date").hidden, false);
  home.get("home-date").value = "2026-11-30";
  home.get("home-date").change();
  assert.equal(home.get("home-buildings-chart-bars").children.length, 1, "Exact survey date matches");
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
const followUp = setup(true, "follow-up");
assert.equal(followUp.requests.length, 0, "Direct follow-up does not download the hidden desktop list");
followUp.get("building-search-menu").hidden = false;
followUp.controller.loadIfNeeded();
assert.equal(followUp.requests.length, 1, "Returning to the search menu loads its list on demand");
followUp.respond({ type: "edificio-list", success: true, results: [] });
followUp.controller.loadIfNeeded();
assert.equal(followUp.requests.length, 1, "Returning again reuses the loaded list");
console.log("Shared home loading checks passed on desktop and mobile.");
