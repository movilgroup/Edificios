const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
let rows = [["FECHA", "VENDEDOR", "CONTACTO", "SUPERVISOR"],
  [new Date("2026-11-30T12:00:00Z"), " Pérez, Ana ", "0981000000", "Brito Pozo Yadira"],
  ["29/11/2026", "Histórico", "private", ""], ["30/11/2026 8:05:20", "Hora histórica", "", ""], ["", "", "", ""]];
const commercialRows = [["FECHA", "VENDEDOR", "SUPERVISOR", "CONTACTO"],
  ["30/11/2026 14:30:00", "Pérez, Ana", "Rojas Gayoso Jorge", "0981999999"]];
const surveyId = "1oOvlb4NRRQ0pd3bzyKk3_fAhv_8e571a6zWjTscYvBQ";
const commercialId = "1vfCvK35Iw2qUOrnZGN2a5b56VqjY8goFBdwqCuB6yJU";
const reads = [];
let broken = false;
function makeSheet(records) {
  return {
    getSheetId: () => 0, getLastRow: () => records.length, getLastColumn: () => records[0]?.length || 0,
    getRange(row, column, count = 1, width = 1) {
      const values = () => records.slice(row - 1, row - 1 + count).map(r => r.slice(column - 1, column - 1 + width));
      return { getValues: values, getDisplayValues: () => values().map(r => r.map(String)) };
    }
  };
}
const api = new Function("SpreadsheetApp", "Utilities", "console", fs.readFileSync(path.join(root, "Code.gs"), "utf8") + `
  getAuthSession = token => ({admin: {rol: 'Supervisor'}, external: {rol: 'Externos'}, building: {rol: 'Edificios'}}[token] || null);
  readSellerSupervisors_ = () => { throw new Error('The terrain dashboard must not read the seller directory'); };
  submitResponse = (success, message, type, results, record) => ({success, message, type, results, record});
  return {doPost, doGet};
`)(
  { openById(id) {
    reads.push(id);
    assert([surveyId, commercialId].includes(id));
    if (broken) throw Error("offline");
    return {getSheets: () => [makeSheet(id === surveyId ? rows : commercialRows)], getSpreadsheetTimeZone: () => "America/Asuncion"};
  } },
  { formatDate(date, zone, format) {
    assert.equal(zone, "America/Asuncion");
    if (format === "yyyy-MM-dd") return date.toISOString().slice(0, 10);
    assert.equal(format, "HH:mm");
    return new Intl.DateTimeFormat("en-GB", {timeZone: zone, hour: "2-digit", minute: "2-digit"}).format(date);
  } },
  { error() {} }
);
for (const method of ["doPost", "doGet"]) {
  const request = (token, incluirDesembarco) => api[method]({parameter: {action: "listarRelevamientos", sessionToken: token, incluirDesembarco}});
  const before = reads.length;
  for (const token of ["external", "building", "missing"]) assert.equal(request(token, "1").success, false);
  assert.equal(reads.length, before, "Unauthorized requests never access either spreadsheet");
  const result = request("admin");
  assert.equal(result.type, "terrain-list");
  assert.deepEqual(reads.slice(before), [surveyId], "A request without the Desembarco flag reads only Relevamientos");
  assert.equal(result.record.incluyeDesembarco, false);
  assert.deepEqual(result.results, [
    {tipo: "relevamientos", fecha: "2026-11-30", hora: "09:00", vendedor: "Pérez, Ana", supervisor: "Brito Pozo Yadira"},
    {tipo: "relevamientos", fecha: "2026-11-29", hora: "", vendedor: "Histórico", supervisor: ""},
    {tipo: "relevamientos", fecha: "2026-11-30", hora: "08:05", vendedor: "Hora histórica", supervisor: ""}
  ]);
  assert(!JSON.stringify(result).includes("0981000000"), "Dashboard does not expose client contact details");
  const combined = request("admin", "1");
  assert.deepEqual(reads.slice(before + 1), [surveyId, commercialId], "The home list opens both source sheets");
  assert.equal(combined.record.incluyeDesembarco, true);
  assert.deepEqual(combined.results, [...result.results,
    {tipo: "desembarco", fecha: "2026-11-30", hora: "14:30", vendedor: "Pérez, Ana", supervisor: "Rojas Gayoso Jorge"}]);
  assert(!JSON.stringify(combined).includes("0981999999"), "Desembarco summaries also exclude customer contacts");
  broken = true;
  assert.equal(request("admin").success, false, "Read errors are not reported as an empty success");
  broken = false;
}
rows = [["FECHA", "VENDEDOR"], ["30/11/2026", "Vendedor histórico"]];
assert.equal(api.doGet({parameter: {action: "listarRelevamientos", sessionToken: "admin"}}).results[0].supervisor, "",
  "Sheets created before the supervisor field leave historical records unassigned");
rows = [];
assert.deepEqual(api.doPost({parameter: {action: "listarRelevamientos", sessionToken: "admin"}}).results, []);
rows = [["INVALID", "VENDEDOR", "CONTACTO"]];
assert.equal(api.doGet({parameter: {action: "listarRelevamientos", sessionToken: "admin"}}).success, false);

for (const mode of ["supervisor-home", "terrain-menu", "buildings-menu", "external"]) {
  const ready = [], events = new Map(), nodes = new Map(), requests = [], timers = new Map();
  let sequence = 0;
  function element() {
    return {children: [], value: "", hidden: false, style: {}, dataset: {}, validity: {}, handlers: new Map(),
      append(...items) { this.children.push(...items); }, appendChild(item) { this.children.push(item); },
      replaceChildren(...items) { this.children = items; }, setAttribute() {}, removeAttribute() {}, remove() {},
      insertAdjacentElement() {}, focus() {}, setCustomValidity(message) { this.validity.customError = Boolean(message); }, reportValidity() {},
      addEventListener(type, handler) {
        const previous = this.handlers.get(type);
        this.handlers.set(type, () => { previous?.(); handler(); });
      },
      submit() { requests.push(this); }
    };
  }
  function get(id) { if (!nodes.has(id)) nodes.set(id, Object.assign(element(), { id })); return nodes.get(id); }
  get("home-terrain-surveys").checked = true;
  get("home-terrain-commercial").checked = false;
  get("terrain-surveys").checked = true;
  get("terrain-commercial").checked = false;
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
  for (const file of ["turnos.js", "fecha-busqueda.js", "terreno-fuentes.js", "terreno.js", "inicio-terreno.js", "terreno-datos.js"]) vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context);
  ready.forEach(handler => handler());
  if (["external", "buildings-menu"].includes(mode)) { assert.equal(requests.length, 0); continue; }
  assert.equal(requests.length, 1, "Home and panel share one request");
  assert.equal(requests[0].children[0].value, "listarRelevamientos");
  assert.equal(requests[0].children.find(field => field.name === "incluirDesembarco")?.value, "1",
    "Both dashboards request Desembarco in the shared list");
  const respond = (data, trusted = true) => dispatch({type: "message", data, trusted});
  const result = {type: "terrain-list", success: true, record: {incluyeDesembarco: true},
    results: [{tipo: "relevamientos", fecha: "2026-11-30", vendedor: "Ana", supervisor: "Rojas"}]};
  respond(result, false);
  assert.equal(context.window.terrenoDashboard.getRecords(), null);
  respond(result);
  assert.equal(get("terrain-total").textContent, 1);
  assert.equal(get("terrain-active-sellers").textContent, 1);
  assert.equal(get("terrain-sellers-body").children[0].children[1].textContent, "Ana");
  assert.equal(get("terrain-status").hidden, true, "The summary does not repeat the selected filters");
  if (mode === "supervisor-home") {
    assert.equal(get("home-terrain-bars").children.length, 1, "Supervisor home displays the saved seller");
    get("home-date").value = "01/12/2026";
    dispatch({type: "home-date-changed"});
    assert.equal(get("home-terrain-bars").hidden, true, "Date excludes other days from terrain charts");
    assert.equal(get("home-terrain-pie-content").hidden, true);
    get("home-date").value = "30/11/2026";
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
    get("home-date").value = "30/11/2026";
    dispatch({type: "home-date-changed"});
    assert.equal(highlighted().length, 2, "Both sellers are highlighted if tied on the selected day");
    get("home-date").value = "01/12/2026";
    dispatch({type: "home-date-changed"});
    assert.equal(highlighted().length, 1, "Records without a seller cannot be highlighted");

    get("home-date").value = "";
    context.window.terrenoDashboard.setRecords([
      {tipo: "relevamientos", fecha: "2026-11-30", vendedor: "Ana"},
      {tipo: "relevamientos", fecha: "2026-12-01", vendedor: "Bruno"},
      {tipo: "desembarco", fecha: "2026-11-30", vendedor: "  ANA  "},
      {tipo: "desembarco", fecha: "2026-12-01", vendedor: "Ana"}
    ]);
    const counts = () => get("home-terrain-bars").children.map(row => [row.children[1].textContent, row.children[0].children[0].children[0].textContent]);
    const surveys = get("home-terrain-surveys");
    const commercial = get("home-terrain-commercial");
    assert.equal(commercial.disabled, false);
    assert.deepEqual(counts(), [["Ana", 1], ["Bruno", 1]], "Relevamientos is the default");
    commercial.checked = true;
    commercial.handlers.get("change")();
    assert.deepEqual(counts(), [["Ana", 3], ["Bruno", 1]], "Both sources contribute to one total per seller");
    assert.match(get("home-terrain-pie-legend").children[0].children[1].textContent, /Ana: 3 \(75/);
    get("home-date").value = "30/11/2026";
    dispatch({type: "home-date-changed"});
    assert.deepEqual(counts(), [["Ana", 2]], "The date filter applies to both sources");
    surveys.checked = false;
    surveys.handlers.get("change")();
    assert.deepEqual(counts(), [["ANA", 1]], "Desembarco works on its own");
    commercial.checked = false;
    commercial.handlers.get("change")();
    assert.equal(get("home-terrain-bars").hidden, true, "No selected sources shows no records");
    assert.equal(requests.length, 1, "Changing sources does not send another request");
  }
  if (mode === "terrain-menu") {
    context.window.terrenoDashboard.setRecords([
      {fecha: "2026-11-30", vendedor: "Ana", supervisor: "Brito Pozo Yadira"},
      {fecha: "2026-11-30", vendedor: "Ana", supervisor: ""}
    ]);
    assert.deepEqual(get("terrain-sellers-body").children.map(row => row.children[0].textContent),
      ["Brito Pozo Yadira", "Sin supervisor"], "The table separates saved supervisors from unassigned records for the same seller");
    context.window.terrenoDashboard.setRecords([
      {fecha: "2026-11-30", vendedor: "Ana"},
      {fecha: "2026-11-30", vendedor: "Bruno"},
      {fecha: "2026-12-01", vendedor: "Bruno"},
      {fecha: "2026-12-01", vendedor: ""},
      {fecha: "2026-12-01", vendedor: ""},
      {fecha: "2026-12-01", vendedor: ""}
    ]);
    const leaders = () => get("terrain-chart-bars").children
      .filter(row => row.children[1].children[0].className.includes("terrain-bar-leader"))
      .map(row => row.children[0].textContent);
    assert.deepEqual(leaders(), ["Bruno"], "The named seller with the most records leads the Externos chart");
    get("terrain-date").value = "30/11/2026";
    get("terrain-date").handlers.get("change")();
    assert.deepEqual(leaders(), ["Ana", "Bruno"], "The Externos chart highlights both sellers tied on the filtered day");

    context.window.terrenoDashboard.setRecords([
      ...["07:59", "08:00", "13:00", "13:01", "13:59", "14:00", "22:00", "22:01", ""].map(hora => (
        {fecha: "2026-11-30", hora, vendedor: "Ana"}
      )),
      {fecha: "2026-11-30", hora: "09:00", vendedor: "Bruno"},
      {fecha: "2026-12-01", hora: "09:00", vendedor: "Ana"}
    ]);
    const shift = get("terrain-shift");
    const select = (filter, value) => {
      filter.value = value;
      filter.handlers.get("change")();
    };
    assert.equal(get("terrain-total").textContent, 10, "All shifts includes records without a time or outside both shifts");
    assert.equal(shift.dataset.filterActive, "false");
    select(shift, "morning");
    assert.equal(get("terrain-total").textContent, 3, "Morning includes 08:00 and 13:00 and respects the date");
    select(get("terrain-seller"), "ana");
    for (const id of ["terrain-shift", "terrain-seller", "terrain-date"]) {
      assert.equal(get(id).dataset.filterActive, "true", "Selected controls use the active style");
    }
    assert.equal(get("terrain-total").textContent, 2, "The shift combines with the seller filter");
    select(shift, "afternoon");
    assert.equal(get("terrain-total").textContent, 2, "Afternoon includes 14:00 and 22:00");
    assert.deepEqual(leaders(), ["Ana"]);
    select(shift, "");
    assert.equal(get("terrain-total").textContent, 9, "Clearing the shift preserves the date and seller filters");
    assert.equal(shift.dataset.filterActive, "false");
    get("terrain-clear-date").handlers.get("click")();
    assert.equal(get("terrain-date").dataset.filterActive, "false");
    select(get("terrain-seller"), "");
    assert.equal(get("terrain-seller").dataset.filterActive, "false");

    context.window.terrenoDashboard.setRecords([
      {tipo: "relevamientos", fecha: "2026-11-30", hora: "14:00", vendedor: "Ana", supervisor: "Rojas Gayoso Jorge"},
      {tipo: "desembarco", fecha: "2026-11-30", hora: "14:00", vendedor: "  ANA  ", supervisor: "Rojas Gayoso Jorge"},
      {tipo: "desembarco", fecha: "2026-11-30", hora: "15:00", vendedor: "Ana", supervisor: "Rojas Gayoso Jorge"},
      {tipo: "desembarco", fecha: "2026-11-30", hora: "09:00", vendedor: "Bruno"},
      {tipo: "desembarco", fecha: "2026-12-01", hora: "15:00", vendedor: ""}
    ]);
    const totalCommercial = get("terrain-commercial-total");
    const activeCommercial = get("terrain-commercial-active-sellers");
    const surveys = get("terrain-surveys");
    const commercial = get("terrain-commercial");
    const counts = () => get("terrain-chart-bars").children.map(row => [row.children[0].textContent, row.children[1].children[0].textContent]);
    assert.equal(commercial.disabled, false);
    assert.equal(totalCommercial.textContent, 4, "The Desembarco card counts all Desembarco rows before checkbox selection");
    assert.equal(activeCommercial.textContent, 2, "Desembarco counts each named seller once");
    assert.deepEqual(counts(), [["Ana", 1]], "Only Relevamientos is selected by default");
    commercial.checked = true;
    commercial.handlers.get("change")();
    assert.deepEqual(counts(), [["Ana", 3], ["Bruno", 1], ["Sin vendedor", 1]]);
    const combinedRow = get("terrain-sellers-body").children[0];
    assert.equal(combinedRow.children[2].textContent, 3, "The table combines records with the same supervisor and seller");
    assert.match(combinedRow.children[3].textContent, /60\s*%/);
    surveys.checked = false;
    surveys.handlers.get("change")();
    assert.deepEqual(counts(), [["ANA", 2], ["Bruno", 1], ["Sin vendedor", 1]], "Desembarco can be shown on its own");
    select(get("terrain-date"), "30/11/2026");
    assert.equal(totalCommercial.textContent, 3);
    select(shift, "afternoon");
    assert.equal(totalCommercial.textContent, 2);
    assert.equal(activeCommercial.textContent, 1);
    select(get("terrain-seller"), "bruno");
    assert.equal(totalCommercial.textContent, 0, "The Desembarco cards also follow the seller filter");
    commercial.checked = false;
    commercial.handlers.get("change")();
    assert.deepEqual(counts(), [], "Unchecking both sources clears the chart");
    assert.match(get("terrain-chart-empty").textContent, /Seleccioná Relevamientos o Desembarco/);
  }
  context.window.terrenoData.reload(); context.window.terrenoData.reload();
  assert.equal(requests.length, 2, "Concurrent retries cannot duplicate requests");
  respond({type: "terrain-list", success: false, message: "Read failed"});
  assert.equal(get("terrain-status").textContent, "Read failed");
  assert.equal(get("terrain-status").hidden, false);
  assert.equal(get("terrain-retry").hidden, false);
  get("terrain-retry").handlers.get("click")();
  respond({type: "terrain-list", success: true, results: []});
  if (mode === "supervisor-home") {
    assert.equal(get("home-terrain-commercial").disabled, true, "An older Apps Script is not mistaken for an empty Desembarco sheet");
    assert.equal(get("home-terrain-source-status").hidden, false);
  }
  if (mode === "terrain-menu") assert.equal(get("terrain-commercial-total").textContent, "—", "An older Apps Script cannot show a misleading zero");
  assert.equal(get("terrain-total").textContent, 0);
  assert.equal(get("terrain-seller").disabled, false);
  context.window.terrenoData.reload();
  [...timers.values()].forEach(handler => handler());
  assert.equal(get("terrain-retry").hidden, false, "Timeout can be retried");
}
console.log("Terrain dashboard reading, permissions, rendering and retries passed.");
