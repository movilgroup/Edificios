const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8");
let rows = [], reads = 0, released = 0, formats = [], maxColumns = 19;
let maxRows = 100, busy = false, formatFailure = false;
const sheet = {
  getSheetId: () => 0,
  getLastRow: () => rows.length,
  getMaxColumns: () => maxColumns,
  getMaxRows: () => maxRows,
  insertColumnsAfter(column, count) { assert.equal(column, maxColumns); maxColumns += count; },
  insertRowsAfter(row, count) { assert.equal(row, maxRows); maxRows += count; },
  getRange(row, column, count = 1, width = 1) {
    assert(column + width - 1 <= maxColumns, "Ranges must fit the sheet grid");
    assert(row + count - 1 <= maxRows, "Ranges must fit the sheet rows");
    return {
      setNumberFormat(format) {
        if (formatFailure && column === 13) throw new Error("No se pudo aplicar el formato");
        formats.push({ row, column, format });
      },
      getDisplayValues: () => [rows[row - 1].slice(column - 1, column - 1 + width)],
      getValues: () => rows.slice(row - 1, row - 1 + count).map(values =>
        Array.from({ length: width }, (_, index) => {
          const value = values[column + index - 1] ?? "";
          return typeof value === "string" && value.startsWith("'") ? value.slice(1) : value;
        })),
      setValue(value) { this.setValues([[value]]); },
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
    return { getSheets: () => [sheet], getSpreadsheetTimeZone: () => "UTC" };
  }, flush() {} },
  Utilities: { formatDate: date => date.toISOString().slice(0, 10) },
  LockService: { getScriptLock: () => ({ tryLock: () => !busy, hasLock: () => !busy, releaseLock() { released += 1; } }) },
  console: { error() {} }
};
const api = new Function(...Object.keys(services), source + `
  getAuthSession = token => ({terrain: {rol: 'Terreno', nombre: 'Vendedor autenticado'}, full: {rol: 'Full', nombre: 'Vendedor Full'},
    supervisor: {rol: 'Supervisor', nombre: 'Supervisor autenticado'}, building: {rol: 'Edificios'}}[token] || null);
  submitResponse = (success, message, type) => ({success, message, type});
  readSellers = role => { if (role !== 'Externos') throw new Error('Unexpected seller role'); return ['Vendedor elegido']; };
  return {doPost};
`)(...Object.values(services));
const valid = {
  action: "registrarRelevamiento", sessionToken: "terrain", vendedor: "Vendedor falsificado",
  supervisor: "Rojas",
  nombreApellido: "Cliente de prueba", empresaActual: "TIGO", tipoServicio: "Internet/TV",
  pagoMensual: "150000", contacto: "0981000000", direccion: "Dirección de prueba",
  ciudad: "Asunción", latitud: "-25.3", longitud: "-57.6",
  interesCliente: "4", observacionesReclamos: "=NO_EJECUTAR()"
};
function request(changes = {}) { return api.doPost({ parameter: { ...valid, ...changes } }); }
assert.equal(request().success, true);
assert.equal(rows.length, 2, "First registration creates headers and one record");
assert.equal(rows[1][1], "Vendedor autenticado", "Seller is taken from the server session");
assert.equal(rows[0][19], "SUPERVISOR");
assert.equal(rows[0][20], "ID");
assert.equal(rows[1][20], 1, "The first survey receives the first numeric ID");
assert.equal(rows[1][19], "Rojas Gayoso Jorge", "The full supervisor name is stored");
assert.equal(rows[1][5], 150000);
assert.equal(rows[1][6], "'0981000000", "Phone retains leading zero as literal text");
assert.equal(rows[1][8], 4);
assert.equal(rows[1][9], "'=NO_EJECUTAR()", "Observations cannot execute formulas");
assert.equal(formats[0].column, 7);
assert.equal(request({ sessionToken: "supervisor", vendedor: "Vendedor elegido", supervisor: "Carlos", tipoServicio: "Linea Movil", empresaActual: "Otros", contacto: "+595981000000", pagoMensual: "0" }).success, true);
assert.equal(rows[2][1], "Vendedor elegido", "Supervisor saves the selected external seller");
assert.equal(rows[2][19], "Caceres Riveros Carlos Ruben");
assert.equal(request({ sessionToken: "supervisor", vendedor: "" }).success, false, "Supervisor must select a seller");
assert.equal(request({ sessionToken: "supervisor", vendedor: "Inventado" }).success, false, "Supervisor cannot submit an unknown seller");
assert.equal(request({ tipoServicio: "Internet/TV\nLinea Movil" }).success, true);
assert.equal(rows[3][4], "Internet/Tv, Linea Movil", "Both services use the requested text in the same cell");
assert.equal(request({ estadoPago: "Sin informar", pagoMensual: "" }).success, true);
assert.equal(rows[4][5], "Sin informar", "Unknown payment is saved explicitly without inventing an amount");
assert.equal(request({ estadoPago: "Sin informar", pagoMensual: "150000", interesCliente: "5" }).success, true);
assert.equal(rows[5][5], "Sin informar", "Unknown payment ignores stale amounts");
assert.equal(request({ estadoPago: "Sabe plan", pagoMensual: "180000" }).success, true);
assert.equal(rows[6][5], 180000, "Known payment is saved as a number");
for (const changes of [
  { supervisor: "" }, { supervisor: "Inventado" }, { nombreApellido: " " }, { empresaActual: "Inventada" }, { tipoServicio: "Otro" },
  { tipoServicio: "" }, { tipoServicio: "Internet/TV\nOtro" }, { tipoServicio: "Internet/TV\nInternet/TV" },
  { pagoMensual: "" }, { pagoMensual: "-1" }, { pagoMensual: "Infinity" }, { pagoMensual: "1.5" },
  { estadoPago: "Desconocido" }, { estadoPago: "Sabe plan", pagoMensual: "" },
  { contacto: "" }, { contacto: "abcdefg" }, { contacto: "1-----" },
  { ciudad: "Otra" }, { latitud: "" }, { longitud: "" }, { latitud: "91" }, { longitud: "-181" },
  { latitud: "NaN" }, { longitud: "Infinity" },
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
rows = [];
assert.equal(request({ poseeDeudaClaro: "Si", ciDeuda: "01234567", montoDeuda: "1500000" }).success, true);
assert.deepEqual(rows[1].slice(10, 13), ["Si", "'01234567", 1500000], "Debt saves CI as literal text and amount as an integer");
assert.deepEqual(rows[1].slice(13, 16), ["Asunción", -25.3, -57.6], "City and numeric coordinates are saved");
assert.equal(formats.at(-1).format, "#,##0", "Debt amount is displayed without decimals");
for (const changes of [
  { ciDeuda: "12345" }, { ciDeuda: "123456789" }, { ciDeuda: "12345a" },
  { montoDeuda: "" }, { montoDeuda: "-1" }, { montoDeuda: "1.5" }, { montoDeuda: "9007199254740992" },
  { poseeDeudaClaro: "Otro" }
]) assert.equal(request({ poseeDeudaClaro: "Si", ciDeuda: "123456", montoDeuda: "1000", ...changes }).success, false);
assert.equal(request({ poseeDeudaClaro: "No", ciDeuda: "123456", montoDeuda: "1000" }).success, true);
assert.deepEqual(rows.at(-1).slice(10, 13), ["No", "", ""], "No debt discards stale CI and amount");
assert.equal(request({ direccion: "", contacto: "0981-123456", ciudad: "Capiatá", latitud: "0", longitud: "0" }).success, true);
assert.deepEqual(rows.at(-1).slice(6, 8), ["'0981-123456", ""], "Hyphenated phones are stored as text and the address remains optional");
assert.deepEqual(rows.at(-1).slice(13, 16), ["Capiatá", 0, 0], "Zero is a valid coordinate");
assert.equal(request({ ciudad: "Fernando de la Mora" }).success, true);
rows[0] = rows[0].slice(0, 10);
rows[1] = rows[1].slice(0, 20);
maxColumns = 20;
const historicalRow = rows[1].slice();
const highestId = rows.at(-1)[20];
assert.equal(request({ interesCliente: "3" }).success, true, "Legacy headers gain debt columns without moving existing data");
assert.deepEqual(rows[0].slice(10), ["POSEE DEUDA EN CLARO", "CI DEUDA", "MONTO DEUDA", "CIUDAD", "LATITUD", "LONGITUD", "ALTURA", "CALLE TRANSVERSAL", "COORDENADAS", "SUPERVISOR", "ID"]);
assert.deepEqual(rows[1].slice(0, 20), historicalRow, "Backfilling IDs does not change saved records");
assert.equal(rows[1][20], highestId + 1, "A historical survey receives a missing ID");
assert.equal(rows.at(-1)[20], highestId + 2, "A new survey receives the next ID");
assert.equal(request({ coordenadas: "6G8J+R9 Asunción", latitud: "", longitud: "", altura: "123", calleTransversal: "Secundaria" }).success, true);
assert.deepEqual(rows.at(-1).slice(14, 19), ["", "", "123", "Secundaria", "6G8J+R9 Asunción"], "Plus Codes and new address fields survive saving");
assert.equal(request({ coordenadas: "8FVC9G8F+6X", altura: "0" }).success, true);
assert.equal(rows.at(-1)[18], "8FVC9G8F+6X");
assert.equal(request({ coordenadas: "https://www.google.com/maps/@-25.3,-57.6,16z", interesCliente: "5" }).success, true);
assert.deepEqual(rows.at(-1).slice(14, 16), [-25.3, -57.6]);
for (const coordenadas of ["6G8J+R9", "91, -57.6", "texto"]) assert.equal(request({ coordenadas }).success, false);
assert.equal(request({ altura: "-1" }).success, false);
assert.equal(request({ altura: "1.5" }).success, false);
assert.equal(request({ estadoPago: "Desconoce", pagoMensual: "", poseeDeudaClaro: "Sin datos obtenidos" }).success, true);
assert.equal(rows.at(-1)[5], "Desconoce");
assert.deepEqual(rows.at(-1).slice(10, 13), ["Sin datos obtenidos", "", ""]);
assert.equal(request({
  estadoPago: "Desconoce", pagoMensual: "150000", interesCliente: "5",
  poseeDeudaClaro: "Sin datos obtenidos", ciDeuda: "123456", montoDeuda: "1000"
}).success, true);
assert.equal(rows.at(-1)[5], "Desconoce", "Unknown payment ignores stale amounts");
assert.deepEqual(rows.at(-1).slice(10, 13), ["Sin datos obtenidos", "", ""], "Unknown debt ignores stale details");
assert.equal(request({ sessionToken: "full" }).success, true);
assert.equal(rows.at(-1)[1], "Vendedor Full", "Full surveys use the seller name from the session");
assert.equal(request({ tipoServicio: "Linea Movil\nInternet/TV" }).success, true);
assert.equal(rows.at(-1)[4], "Internet/Tv, Linea Movil", "The saved order does not depend on the input order");
const duplicateCount = rows.length;
const previousId = rows.at(-1)[20];
assert.equal(request({ tipoServicio: "Internet/TV\nLinea Movil" }).message, "Registro ya cargado.");
assert.equal(rows.length, duplicateCount, "Identical records for the same seller and day are not written again");
rows.at(-1)[0] = "01/01/2020 15:30:00";
assert.equal(request({ tipoServicio: "Internet/TV\nLinea Movil" }).success, true, "An existing record from another day is allowed");
assert.equal(rows.at(-1)[20], previousId + 1, "Duplicates do not consume a new ID");
maxRows = rows.length;
assert.equal(request({ interesCliente: "1" }).success, true, "A full sheet gains a row before writing");
assert.equal(rows.length, maxRows);
const rowCount = rows.length;
busy = true;
assert.match(request().message, /planilla está ocupada/);
assert.equal(rows.length, rowCount, "A busy sheet is left unchanged");
busy = false;
formatFailure = true;
assert.equal(request({ interesCliente: "2" }).success, false);
assert.equal(rows.length, rowCount, "Formatting failure does not leave a saved record behind");
formatFailure = false;
assert.equal(request({ interesCliente: "2" }).success, true);
assert.equal(rows.length, rowCount + 1, "Retry after a formatting failure saves exactly once");
console.log("Survey registration, validation and authorization checks passed.");
