const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
let rows = [["FECHA", "VENDEDOR", "CONTACTO"], [new Date("2026-11-30T12:00:00Z"), " Pérez, Ana ", "0981000000"], ["29/11/2026", "Histórico", "private"], ["", "", ""]];
let reads = 0, broken = false;
const sheet = {
  getSheetId: () => 0, getLastRow: () => rows.length, getLastColumn: () => 3,
  getRange(row, column, count = 1, width = 1) {
    const values = () => rows.slice(row - 1, row - 1 + count).map(r => r.slice(column - 1, column - 1 + width));
    return { getValues: values, getDisplayValues: () => values().map(r => r.map(String)) };
  }
};
const api = new Function("SpreadsheetApp", "Utilities", "console", fs.readFileSync(path.join(root, "Code.gs"), "utf8") + `
  getAuthSession = token => ({admin: {rol: 'Supervisor'}, external: {rol: 'Externos'}, building: {rol: 'Edificios'}}[token] || null);
  readSellerSupervisors_ = () => new Map([['pérez, ana', 'Rojas']]);
  submitResponse = (success, message, type, results) => ({success, message, type, results});
  return {doPost, doGet};
`)(
  { openById(id) { reads++; assert.equal(id, "1oOvlb4NRRQ0pd3bzyKk3_fAhv_8e571a6zWjTscYvBQ"); if (broken) throw Error("offline"); return {getSheets: () => [sheet], getSpreadsheetTimeZone: () => "America/Asuncion"}; } },
  { formatDate(date, zone, format) { assert.equal(zone, "America/Asuncion"); assert.equal(format, "yyyy-MM-dd"); return date.toISOString().slice(0, 10); } },
  { error() {} }
);
for (const method of ["doPost", "doGet"]) {
  const request = token => api[method]({parameter: {action: "listarRelevamientos", sessionToken: token}});
  const before = reads;
  for (const token of ["external", "building", "missing"]) assert.equal(request(token).success, false);
  assert.equal(reads, before, "Unauthorized requests never access the spreadsheet");
  const result = request("admin");
  assert.equal(result.type, "terrain-list");
  assert.deepEqual(result.results, [
    {fecha: "2026-11-30", vendedor: "Pérez, Ana", supervisor: "Rojas"},
    {fecha: "2026-11-29", vendedor: "Histórico", supervisor: ""}
  ]);
  assert(!JSON.stringify(result).includes("0981000000"), "Dashboard does not expose client contact details");
  broken = true;
  assert.equal(request("admin").success, false, "Read errors are not reported as an empty success");
  broken = false;
}
rows = [];
assert.deepEqual(api.doPost({parameter: {action: "listarRelevamientos", sessionToken: "admin"}}).results, []);
rows = [["INVALID", "VENDEDOR", "CONTACTO"]];
assert.equal(api.doGet({parameter: {action: "listarRelevamientos", sessionToken: "admin"}}).success, false);

for (const mode of ["supervisor-home", "terrain-menu", "buildings-menu", "external"]) {
  const ready = [], events = new Map(), nodes = new Map(), requests = [], timers = new Map();
  let sequence = 0;
  function element() {
    return {children: [], value: "", hidden: false, style: {}, handlers: new Map(),
      append(...items) { this.children.push(...items); }, appendChild(item) { this.children.push(item); },
      replaceChildren(...items) { this.children = items; }, setAttribute() {}, removeAttribute() {}, remove() {},
      insertAdjacentElement() {}, focus() {},
      addEventListener(type, handler) { this.handlers.set(type, handler); },
      submit() { requests.push(this); }
    };
  }
  function get(id) { if (!nodes.has(id)) nodes.set(id, element()); return nodes.get(id); }
  const dispatch = event => { for (const handler of [...(events.get(event.type) || [])]) handler(event); };
  const context = vm.createContext({Intl, console,
    CustomEvent: function (type, options) { this.type = type; this.detail = options.detail; },
    edificioAuth: {hasRole: () => mode !== "external", endpoint: "https://example.test", authorizeForm: () => true, fromFrame: e => e.trusted},
    document: { getElementById: get, createElement: element, body: {append() {}, classList: {contains: value => value === mode}},
      addEventListener(type, handler) { if (type === "DOMContentLoaded") ready.push(handler); } },
    window: { dispatchEvent: dispatch,
      addEventListener(type, handler) { if (!events.has(type)) events.set(type, new Set()); events.get(type).add(handler); },
      removeEventListener(type, handler) { events.get(type)?.delete(handler); },
      setTimeout(handler) { timers.set(++sequence, handler); return sequence; }, clearTimeout(id) { timers.delete(id); }
    }
  });
  for (const file of ["terreno.js", "inicio-terreno.js", "terreno-datos.js"]) vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context);
  ready.forEach(handler => handler());
  if (["external", "buildings-menu"].includes(mode)) { assert.equal(requests.length, 0); continue; }
  assert.equal(requests.length, 1, "Home and panel share one request");
  assert.equal(requests[0].children[0].value, "listarRelevamientos");
  const respond = (data, trusted = true) => dispatch({type: "message", data, trusted});
  const result = {type: "terrain-list", success: true, results: [{fecha: "2026-11-30", vendedor: "Ana", supervisor: "Rojas"}]};
  respond(result, false);
  assert.equal(context.window.terrenoDashboard.getRecords(), null);
  respond(result);
  assert.equal(get("terrain-total").textContent, 1);
  assert.equal(get("terrain-active-sellers").textContent, 1);
  assert.equal(get("terrain-sellers-body").children[0].children[1].textContent, "Ana");
  if (mode === "supervisor-home") {
    assert.equal(get("home-terrain-bars").children.length, 1, "Supervisor home displays the saved seller");
    get("home-date").value = "2026-12-01";
    dispatch({type: "home-date-changed"});
    assert.equal(get("home-terrain-bars").hidden, true, "Date excludes other days from terrain charts");
    assert.equal(get("home-terrain-pie-content").hidden, true);
    get("home-date").value = "2026-11-30";
    dispatch({type: "home-date-changed"});
    assert.equal(get("home-terrain-bars").children.length, 1, "Matching date restores terrain chart");
    get("home-date").value = "";
    dispatch({type: "home-date-changed"});
    assert.equal(get("home-terrain-bars").hidden, false, "Clearing shows all terrain records");

    context.window.terrenoDashboard.setRecords([
      {fecha: "2026-11-30", vendedor: "Ana"},
      {fecha: "2026-11-30", vendedor: "Bruno"},
      {fecha: "2026-12-01", vendedor: "Bruno"},
      {fecha: "2026-12-01", vendedor: ""}
    ]);
    const columns = () => get("home-terrain-bars").children.map(row => row.children[0].children[0]);
    const highlighted = () => columns().filter(bar => bar.className.includes("home-terrain-column-leader"));
    assert.deepEqual(highlighted().map(bar => bar.children[0].textContent), [2], "Only the leading seller has its count inside the highlighted bar");
    get("home-date").value = "2026-11-30";
    dispatch({type: "home-date-changed"});
    assert.equal(highlighted().length, 2, "Both sellers are highlighted if tied on the selected day");
    get("home-date").value = "2026-12-01";
    dispatch({type: "home-date-changed"});
    assert.equal(highlighted().length, 1, "Records without a seller cannot be highlighted");
  }
  context.window.terrenoData.reload(); context.window.terrenoData.reload();
  assert.equal(requests.length, 2, "Concurrent retries cannot duplicate requests");
  respond({type: "terrain-list", success: false, message: "Read failed"});
  assert.equal(get("terrain-status").textContent, "Read failed");
  assert.equal(get("terrain-retry").hidden, false);
  get("terrain-retry").handlers.get("click")();
  respond({type: "terrain-list", success: true, results: []});
  assert.equal(get("terrain-total").textContent, 0);
  assert.equal(get("terrain-seller").disabled, false);
  context.window.terrenoData.reload();
  [...timers.values()].forEach(handler => handler());
  assert.equal(get("terrain-retry").hidden, false, "Timeout can be retried");
}
console.log("Terrain dashboard reading, permissions, rendering and retries passed.");
