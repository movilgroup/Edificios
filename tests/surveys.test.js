const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8");
let rows = [], reads = 0, released = 0, formats = [];
const sheet = {
  getSheetId: () => 0,
  getLastRow: () => rows.length,
  getRange(row, column, count = 1, width = 1) {
    return {
      setNumberFormat(format) { formats.push({ row, column, format }); },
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
    assert.equal(id, "1oOvlb4NRRQ0pd3bzyKk3_fAhv_8e571a6zWjTscYvBQ");
    reads += 1;
    return { getSheets: () => [sheet] };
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
  action: "registrarRelevamiento", sessionToken: "terrain", vendedor: "Vendedor falsificado",
  nombreApellido: "Cliente de prueba", empresaActual: "TIGO", tipoServicio: "Internet/TV",
  pagoMensual: "150000", contacto: "0981000000", direccion: "Dirección de prueba",
  interesCliente: "4", observacionesReclamos: "=NO_EJECUTAR()"
};
function request(changes = {}) { return api.doPost({ parameter: { ...valid, ...changes } }); }
assert.equal(request().success, true);
assert.equal(rows.length, 2, "First registration creates headers and one record");
assert.equal(rows[1][1], "Vendedor autenticado", "Seller is taken from the server session");
assert.equal(rows[1][5], 150000);
assert.equal(rows[1][6], "'0981000000", "Phone retains leading zero as literal text");
assert.equal(rows[1][8], 4);
assert.equal(rows[1][9], "'=NO_EJECUTAR()", "Observations cannot execute formulas");
assert.equal(formats[0].column, 7);
assert.equal(request({ sessionToken: "supervisor", vendedor: "Vendedor elegido", tipoServicio: "Linea Movil", empresaActual: "Otros", contacto: "+595981000000", pagoMensual: "0" }).success, true);
assert.equal(rows[2][1], "Vendedor elegido", "Supervisor saves the selected external seller");
assert.equal(request({ sessionToken: "supervisor", vendedor: "" }).success, false, "Supervisor must select a seller");
assert.equal(request({ sessionToken: "supervisor", vendedor: "Inventado" }).success, false, "Supervisor cannot submit an unknown seller");
assert.equal(request({ tipoServicio: "Internet/TV\nLinea Movil" }).success, true);
assert.equal(rows[3][4], "Internet/TV\nLinea Movil", "Both selected services are saved in the same cell");
assert.equal(request({ estadoPago: "Sin informar", pagoMensual: "" }).success, true);
assert.equal(rows[4][5], "Sin informar", "Unknown payment is saved explicitly without inventing an amount");
assert.equal(request({ estadoPago: "Sin informar", pagoMensual: "150000" }).success, true);
assert.equal(rows[5][5], "Sin informar", "Unknown payment ignores stale amounts");
assert.equal(request({ estadoPago: "Sabe plan", pagoMensual: "180000" }).success, true);
assert.equal(rows[6][5], 180000, "Known payment is saved as a number");
for (const changes of [
  { nombreApellido: " " }, { empresaActual: "Inventada" }, { tipoServicio: "Otro" },
  { tipoServicio: "" }, { tipoServicio: "Internet/TV\nOtro" }, { tipoServicio: "Internet/TV\nInternet/TV" },
  { pagoMensual: "" }, { pagoMensual: "-1" }, { pagoMensual: "Infinity" }, { pagoMensual: "1.5" },
  { estadoPago: "Desconocido" }, { estadoPago: "Sabe plan", pagoMensual: "" },
  { contacto: "abcdefg" }, { contacto: "1-----" }, { direccion: "" },
  { interesCliente: "" }, { interesCliente: "0" }, { interesCliente: "6" }
]) assert.equal(request(changes).success, false, JSON.stringify(changes));
assert.equal(reads, 6, "Invalid input does not open or write the spreadsheet");
assert.equal(request({ sessionToken: "building" }).type, "auth-forbidden");
assert.equal(request({ sessionToken: "invalid" }).type, "auth-required");
assert.equal(rows.length, 7, "Unauthorized requests cannot save records");
rows[0][0] = "Unexpected schema";
assert.equal(request().success, false, "Unexpected headers are never overwritten");
assert.equal(rows.length, 7);
assert.equal(released, 7, "Locks are released after successful and failed writes");
console.log("Survey registration, validation and authorization checks passed.");
