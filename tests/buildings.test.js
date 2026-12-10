/* Run with: node tests/buildings.test.js. All records are synthetic. */
function runBuildingDashboardTests(source) {
  const checks = [];
  function assert(value, label) { if (!value) throw new Error(label); checks.push(label); }
  const timeZone = "America/Buenos_Aires";
  function isoLocal(date) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
    const part = type => parts.find(item => item.type === type).value;
    return part("year") + "-" + part("month") + "-" + part("day");
  }
  const today = isoLocal(new Date());
  let headers;
  let records = [];
  let failRead = false;
  let reads = [];
  const sheet = {
    getLastRow: () => records.length + 1,
    getRange(row, column, count, width) {
      reads.push({ row, column, count, width });
      if (failRead) throw new Error("Synthetic read failure");
      return {
        getDisplayValues: () => records.slice(row - 2, row - 2 + count).map(record => record.slice(column - 1, column - 1 + width).map(value => value instanceof Date ? isoLocal(value) : String(value || ""))),
        getValues: () => records.slice(row - 2, row - 2 + count).map(record => record.slice(column - 1, column - 1 + width))
      };
    }
  };
  const services = {
    SpreadsheetApp: { openById: () => ({ getSheets: () => [sheet], getSpreadsheetTimeZone: () => timeZone }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, hasLock: () => true, releaseLock() {} }) },
    Utilities: { formatDate(date, zone, format) {
      return format === "HH:mm"
        ? new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(date)
        : isoLocal(date);
    } },
    HtmlService: { XFrameOptionsMode: { ALLOWALL: 1 }, createHtmlOutput: html => ({ html, setXFrameOptionsMode() { return this; } }) },
    console: { error() {} }
  };
  const api = new Function(...Object.keys(services), source + `
    ensureSheetSchema = spreadsheet => spreadsheet.getSheets()[0];
    readSellerSupervisors_ = () => new Map([['vendedor de prueba', 'Supervisor de prueba']]);
    getAuthSession = token => ({supervisor:{rol:'Supervisor'},gerencia:{rol:'Gerencia'},backoffice:{rol:'Backoffice'},full:{rol:'Full'},edificios:{rol:'Edificios'},terreno:{rol:'Terreno'}}[token] || null);
    return {doPost, doGet, HEADERS, createUniqueId};
  `)(...Object.values(services));
  headers = api.HEADERS;
  function row(id, name, date, surveyDate = "") {
    const values = Array(headers.length).fill("");
    for (const [key, value] of Object.entries({ ID: id, "NOMBRE EDIFICIO": name, FECHA: surveyDate, CALLE: "Calle de prueba", ALTURA: "100", "FECHA PROXIMA VISITA": date })) values[headers.indexOf(key)] = value;
    return values;
  }
  const localText = today.slice(8) + "/" + today.slice(5, 7) + "/" + today.slice(0, 4);
  records = [row("a", "Edificio A", new Date(today + "T15:00:00Z"), new Date(today + "T01:00:00Z")), row("b", "Edificio B", localText, localText + " 10:12:15"), row("c", "Edificio C", ""), row("", "Sin ID", "", localText)];
  function request(parameters, method = "doPost") {
    const response = api[method]({ parameter: { action: "listarEdificios", sessionToken: "supervisor", ...parameters } });
    return JSON.parse(response.html.match(/postMessage\((.*), '\*'\)/)[1]);
  }
  records[0][headers.indexOf("PUNTO BONIFICADO?")] = "Si";
  records[0][headers.indexOf("VENDEDOR")] = "Vendedor de prueba";
  records[0][headers.indexOf("CABLEADO")] = "No";
  records[1][headers.indexOf("PUNTO BONIFICADO?")] = "No";
  records[1][headers.indexOf("CABLEADO")] = "Si";
  const listed = request({});
  assert(listed.results[0].vendedor === "Vendedor de prueba" && listed.results[1].vendedor === "", "Listing exposes seller names and preserves unassigned buildings");
  assert(listed.results[0].supervisor === "Supervisor de prueba" && listed.results[1].supervisor === "", "Listing joins seller supervisors without assigning unknown sellers");
  records[0][headers.indexOf("SUPERVISOR")] = "Edificios";
  assert(request({}).results[0].supervisor === "Edificios", "The supervisor saved on the building takes precedence over the seller's current assignment");
  assert(listed.results[0].puntoBonificado === "Si" && listed.results[0].cableado === "No", "Listing exposes bonus status separately from connection status");
  assert(listed.results[1].puntoBonificado === "No" && listed.results[1].cableado === "Si", "Connected buildings need not be bonus points");
  assert(listed.results[2].puntoBonificado === "" && listed.results[2].cableado === "", "Missing tracking values remain empty rather than affirmative");
  assert(listed.success && listed.type === "edificio-list" && listed.results.length === 3, "Dashboard lists all registered buildings without a search query");
  assert(listed.record.total === 3 && listed.record.visitasHoy === 2 && listed.record.fechaHoy === today, "Counters use registered buildings and today's visits in spreadsheet time zone");
  assert(listed.results.filter(building => building.visitaHoy).length === 2, "Native dates and localized text dates are both counted");
  assert(listed.results[0].fechaRelevamiento === isoLocal(new Date(today + "T01:00:00Z")), "Survey timestamps use the spreadsheet time zone at day boundaries");
  assert(listed.results[1].fechaRelevamiento === today && listed.results[2].fechaRelevamiento === "", "Survey dates support localized text and missing dates");
  assert(listed.results.map(building => building.horaRelevamiento).join() === "22:00,10:12,", "Survey hours use the spreadsheet time zone and support historical text and missing values");
  assert(listed.results.filter(building => building.fechaRelevamiento === today).length === 1, "Daily survey counts exclude other dates, missing dates and rows without an ID");
  assert(api.createUniqueId({getLastRow: () => 4, getRange(row, column) {
    assert(column === headers.indexOf("ID") + 1, "ID generation reads the ID column when later columns exist");
    return {getDisplayValues: () => [["1"], ["2"], ["3"]]};
  }}) === 4, "Next building ID follows the largest existing ID");
  assert(api.createUniqueId({getLastRow: () => 1}) === 1, "First building receives ID 1");
  assert(request({ sessionToken: "edificios" }).success, "Edificios role can load dashboard");
  assert(request({ sessionToken: "terreno" }).type === "auth-forbidden", "Terreno role cannot load building dashboard");
  assert(request({ sessionToken: "" }).type === "auth-required", "Dashboard requires authentication");
  assert(request({ action: "buscarEdificios", criterio: "nombre", busqueda: "Edificio B" }).results.length === 1, "Existing name search remains filtered");
  assert(!request({ action: "buscarEdificios", criterio: "nombre", busqueda: "" }).success, "Existing search still requires a query");
  const dateSearch = { action: "buscarEdificios", criterio: "fechaCarga", busqueda: today };
  for (const sessionToken of ["supervisor", "gerencia", "backoffice", "full", "edificios"]) {
    const result = request({ ...dateSearch, sessionToken }, "doGet");
    assert(result.success && result.results.map(building => building.id).join() === "b", "Load-date search filters creation day for " + sessionToken);
  }
  assert(request({ ...dateSearch, busqueda: listed.results[0].fechaRelevamiento }).results[0].id === "a", "Native load dates use the spreadsheet time zone");
  assert(request({ ...dateSearch, criterio: "fechaProximaVisita" }).results.length === 2, "Next visit uses a different date column");
  records[2][headers.indexOf("FECHA PROXIMA VISITA")] = today + "T00:00";
  const scheduled = request({ ...dateSearch, criterio: "fechaProximaVisita" });
  assert(scheduled.results.length === 3 && scheduled.results[2].fechaProximaVisita === localText + " 00:00",
    "A new visit retains its time and is found by day alongside legacy dates");
  assert(request({}).record.visitasHoy === 3, "The dashboard counts visits with a saved time");
  assert(!request({ ...dateSearch, busqueda: "2026-02-30" }).success, "The search rejects nonexistent dates");
  assert(request({ ...dateSearch, sessionToken: "terreno" }).type === "auth-forbidden", "Load-date search preserves building access rules");
  records[1][headers.indexOf("ADMINISTRADOR")] = "Contacto de prueba";
  records[1][headers.indexOf("TELEFONO")] = "000000";
  records[1][headers.indexOf("NOTA DE AUTORIZACIÓN")] = "Si";
  reads = [];
  const byId = request({ action: "buscarEdificios", criterio: "id", busqueda: "b" });
  assert(byId.success && byId.type === "consulta-search" && byId.results.length === 1 && byId.results[0].id === "b", "Follow-up loads only the requested building by ID");
  assert(byId.results[0].contactos[0].nombre === "Contacto de prueba" && byId.results[0].contactos[0].telefono === "000000", "ID lookup preserves saved contacts");
  assert(byId.results[0].notaAutorizacion === "Si", "ID lookup preserves follow-up stages");
  assert(reads.filter(read => read.width === headers.length).every(read => read.row === 3 && read.count === 1), "ID lookup reads full details only for the matching row");
  assert(reads.length === 2, "ID lookup reads only the ID column and the selected row");
  assert(request({ action: "buscarEdificios", criterio: "id", busqueda: "a" }).results[0].vendedor === "Vendedor de prueba",
    "Building search returns the original seller");
  assert(request({ action: "buscarEdificios", criterio: "id", busqueda: "missing" }).results.length === 0, "Unknown ID returns no other buildings");
  assert(!request({ action: "buscarEdificios", criterio: "id", busqueda: "" }).success, "ID lookup requires an ID");
  assert(request({ action: "buscarEdificios", criterio: "id", busqueda: "b", sessionToken: "terreno" }).type === "auth-forbidden", "ID lookup preserves role checks");
  records = [];
  const empty = request({});
  assert(empty.success && empty.results.length === 0 && empty.record.total === 0 && empty.record.visitasHoy === 0, "Empty sheet returns zero counters");
  records = [row("a", "Test", "")];
  failRead = true;
  const failed = request({});
  assert(!failed.success && failed.type === "edificio-list", "Read failure returns dashboard response type");
  return checks;
}

if (typeof require === "function" && typeof module !== "undefined" && require.main === module) {
  const fs = require("node:fs"), path = require("node:path");
  console.log(runBuildingDashboardTests(fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8")).length + " checks passed.");
}
