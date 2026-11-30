const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8");
let rows = [], opens = 0, released = 0, phoneFormats = 0;
const sheet = {
  getSheetId: () => 0,
  getLastRow: () => rows.length,
  getRange(row, column, count = 1, width = 1) {
    return {
      setNumberFormat(format) { assert.equal(column, 7); assert.equal(format, "@"); phoneFormats += 1; },
      getDisplayValues: () => [rows[row - 1].slice(column - 1, column - 1 + width)],
      setValues(values) {
        values.forEach((valuesRow, offset) => {
          if (!rows[row - 1 + offset]) rows[row - 1 + offset] = [];
          valuesRow.forEach((value, index) => { rows[row - 1 + offset][column - 1 + index] = value; });
        });
      }
    };
  }
};
const services = {
  SpreadsheetApp: { openById(id) {
    assert.equal(id, "1vfCvK35Iw2qUOrnZGN2a5b56VqjY8goFBdwqCuB6yJU", "Commercial actions use their own spreadsheet");
    opens += 1;
    return { getSheets: () => [{ getSheetId: () => 99 }, sheet] };
  } },
  LockService: { getScriptLock: () => ({ waitLock() {}, hasLock: () => true, releaseLock() { released += 1; } }) },
  console: { error() {} }
};
const api = new Function(...Object.keys(services), source + `
  getAuthSession = token => ({terrain: {rol: 'Terreno', nombre: 'Vendedor autenticado'},
    supervisor: {rol: 'Supervisor', nombre: 'Supervisor autenticado'}, building: {rol: 'Edificios'}}[token] || null);
  submitResponse = (success, message, type) => ({success, message, type});
  readSellers = role => { if (role !== 'Externos') throw new Error('Unexpected seller role'); return ['Vendedor elegido']; };
  return {doPost};
`)(...Object.values(services));
const valid = {
  action: "registrarAccionComercial", sessionToken: "terrain", vendedor: "Nombre falsificado",
  supervisor: "Rojas", nombreApellido: "Cliente de prueba", tipoVivienda: "Casa",
  domicilio: "Domicilio de prueba", contacto: "0981000000", empresaActual: "TIGO",
  planActual: "=NO_EJECUTAR()", observaciones: "+NO_EJECUTAR()"
};
function request(changes = {}) { return api.doPost({ parameter: { ...valid, ...changes } }); }
const saved = request();
assert.equal(saved.success, true);
assert.equal(saved.type, "commercial-submit");
assert.equal(rows.length, 2, "First record creates headers and one row");
assert.equal(rows[0][2], "SUPERVISOR");
assert.equal(rows[1][1], "Vendedor autenticado", "Seller cannot be spoofed from the browser");
assert.equal(rows[1][2], "Rojas");
assert.equal(rows[1][4], "Casa");
assert.equal(rows[1][6], "'0981000000", "Phone keeps its leading zero");
assert.equal(rows[1][8], "'=NO_EJECUTAR()", "Plan is stored as literal text");
assert.equal(rows[1][9], "'+NO_EJECUTAR()", "Observations are stored as literal text");
assert.equal(request({ sessionToken: "supervisor", vendedor: "Vendedor elegido", supervisor: "Carlos", tipoVivienda: "Edificio", empresaActual: "PERSONAL", contacto: "+595981000000", recuerdaPlan: "No", planActual: "Dato anterior", observaciones: "" }).success, true);
assert.equal(rows[2][1], "Vendedor elegido", "Supervisor saves the selected external seller");
assert.equal(request({ sessionToken: "supervisor", vendedor: "" }).success, false, "Supervisor must select a seller");
assert.equal(request({ sessionToken: "supervisor", vendedor: "Inventado" }).success, false, "Unknown sellers cannot be saved");
assert.equal(rows[2][8], "", "Selecting No ignores stale plan details");
assert.equal(request({ supervisor: "Yadira", empresaActual: "Otros", recuerdaPlan: "Si" }).success, true);
assert.equal(rows[3][8], "'=NO_EJECUTAR()", "Selecting Yes saves the supplied plan");
for (const changes of [
  { supervisor: "" }, { supervisor: "Desconocido" }, { nombreApellido: " " },
  { tipoVivienda: "Otro" }, { domicilio: "" }, { contacto: "abcdef" },
  { contacto: "1-----" }, { empresaActual: "Inventada" },
  { recuerdaPlan: "Otro" }, { recuerdaPlan: "Si", planActual: " " }
]) assert.equal(request(changes).success, false, JSON.stringify(changes));
assert.equal(opens, 3, "Invalid records do not access the sheet");
assert.equal(request({ sessionToken: "building" }).type, "auth-forbidden");
assert.equal(request({ sessionToken: "invalid" }).type, "auth-required");
assert.equal(rows.length, 4, "Unauthorized requests cannot write");
rows[0][0] = "Unexpected schema";
assert.equal(request().success, false, "Existing data with unexpected headers is protected");
assert.equal(rows.length, 4);
assert.equal(phoneFormats, 3);
assert.equal(released, 4, "Locks are released after successful and failed writes");
console.log("Commercial registration, destination, authorization and validation checks passed.");
