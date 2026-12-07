const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8");
let rows = [], opens = 0, released = 0, phoneFormats = 0;
const sheet = {
  getSheetId: () => 0,
  getLastRow: () => rows.length,
  getMaxColumns: () => 26,
  getMaxRows: () => 100,
  getRange(row, column, count = 1, width = 1) {
    return {
      setNumberFormat(format) {
        if (column === 7) { assert.equal(format, "@"); phoneFormats += 1; }
        else if (column === 1) { assert.equal(format, "dd/MM/yyyy HH:mm:ss"); }
        else { assert.equal(column, 9); assert.equal(format, "#,##0"); }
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
    assert.equal(id, "1vfCvK35Iw2qUOrnZGN2a5b56VqjY8goFBdwqCuB6yJU", "Commercial actions use their own spreadsheet");
    opens += 1;
    return { getSheets: () => [{ getSheetId: () => 99 }, sheet], getSpreadsheetTimeZone: () => "UTC" };
  }, flush() {} },
  Utilities: { formatDate: date => date.toISOString().slice(0, 10) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, hasLock: () => true, releaseLock() { released += 1; } }) },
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
  action: "registrarAccionComercial", sessionToken: "terrain", vendedor: "Nombre falsificado",
  supervisor: "Rojas", nombreApellido: "Cliente de prueba", tipoVivienda: "Casa",
  domicilio: "Domicilio de prueba", contacto: "0981000000", empresaActual: "TIGO",
  ciudad: "Asunción", latitud: "-25.3", longitud: "-57.6",
  recuerdaPlan: "Si", planActual: "150000", observaciones: "+NO_EJECUTAR()"
};
function request(changes = {}) { return api.doPost({ parameter: { ...valid, ...changes } }); }
const saved = request();
assert.equal(saved.success, true);
assert.equal(saved.type, "commercial-submit");
assert.equal(rows.length, 2, "First record creates headers and one row");
assert.equal(rows[0][2], "SUPERVISOR");
assert.equal(rows[0][16], "ID");
assert.equal(rows[1][16], 1);
assert.equal(rows[1][1], "Vendedor autenticado", "Seller cannot be spoofed from the browser");
assert.equal(rows[1][2], "Rojas Gayoso Jorge", "The sheet stores the full supervisor name");
assert.equal(rows[1][4], "Casa");
assert.equal(rows[1][6], "'0981000000", "Phone keeps its leading zero");
assert.equal(rows[1][8], 150000, "Plan is stored as a numeric currency amount");
assert.deepEqual(rows[1].slice(10, 13), ["Asunción", -25.3, -57.6]);
assert.equal(rows[1][9], "'+NO_EJECUTAR()", "Observations are stored as literal text");
assert.equal(request({ sessionToken: "supervisor", vendedor: "Vendedor elegido", supervisor: "Carlos", tipoVivienda: "Edificio", empresaActual: "PERSONAL", contacto: "+595981000000", recuerdaPlan: "No", planActual: "Dato anterior", observaciones: "" }).success, true);
assert.equal(rows[2][1], "Vendedor elegido", "Supervisor saves the selected external seller");
assert.equal(rows[2][2], "Caceres Riveros Carlos Ruben");
assert.equal(request({ sessionToken: "supervisor", vendedor: "" }).success, false, "Supervisor must select a seller");
assert.equal(request({ sessionToken: "supervisor", vendedor: "Inventado" }).success, false, "Unknown sellers cannot be saved");
assert.equal(rows[2][8], "", "Selecting No ignores stale plan details");
assert.equal(request({ supervisor: "Yadira", empresaActual: "Otros", recuerdaPlan: "Si" }).success, true);
assert.equal(rows[3][2], "Brito Pozo Yadira");
assert.equal(rows[3][8], 150000, "Selecting Yes saves the supplied amount");
for (const changes of [
  { supervisor: "" }, { supervisor: "Desconocido" }, { nombreApellido: " " },
  { tipoVivienda: "Otro" }, { contacto: "abcdef" },
  { ciudad: "Otra" }, { latitud: "" }, { longitud: "" }, { latitud: "91" }, { longitud: "-181" },
  { latitud: "NaN" }, { longitud: "Infinity" },
  { planActual: "=NO_EJECUTAR()" }, { planActual: "-1" }, { planActual: "1.5" }, { planActual: "9007199254740992" },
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
rows = [];
assert.equal(request({ domicilio: "", contacto: "0981-123456", ciudad: "Capiatá", latitud: "0", longitud: "0", planActual: "0" }).success, true);
assert.deepEqual(rows[1].slice(5, 7), ["", "'0981-123456"], "The address remains optional and a phone with the example format is accepted");
assert.equal(request({ contacto: "" }).success, true, "Desembarco can be saved without a phone");
assert.equal(rows.at(-1)[6], "", "An omitted phone leaves the contact cell empty");
assert.deepEqual(rows[1].slice(10, 13), ["Capiatá", 0, 0]);
rows[0] = rows[0].slice(0, 10);
assert.equal(request({ ciudad: "Fernando de la Mora" }).success, true, "Legacy headers gain location columns");
assert.deepEqual(rows[0].slice(10), ["CIUDAD", "LATITUD", "LONGITUD", "ALTURA", "CALLE TRANSVERSAL", "COORDENADAS", "ID"]);
assert.equal(request({ coordenadas: "6G8J+R9 Asunción", latitud: "", longitud: "", altura: "123", calleTransversal: "Secundaria" }).success, true);
assert.deepEqual(rows.at(-1).slice(11, 16), ["", "", "123", "Secundaria", "6G8J+R9 Asunción"]);
assert.equal(request({ coordenadas: "8FVC9G8F+6X", altura: "0" }).success, true);
assert.equal(rows.at(-1)[15], "8FVC9G8F+6X");
assert.equal(request({ coordenadas: "https://www.google.com/maps/@-25.3,-57.6,16z" }).success, true);
assert.deepEqual(rows.at(-1).slice(11, 13), [-25.3, -57.6]);
for (const coordenadas of ["6G8J+R9", "91, -57.6", "texto"]) assert.equal(request({ coordenadas }).success, false);
assert.equal(request({ altura: "-1" }).success, false);
assert.equal(request({ sessionToken: "full" }).success, true);
assert.equal(rows.at(-1)[1], "Vendedor Full", "Full commercial actions use the seller name from the session");
const existingRecord = rows.at(-1).slice(0, 16);
rows[1][16] = 40;
rows.at(-1).pop();
rows.splice(2, 0, []);
const rowCount = rows.length;
const duplicate = request({ sessionToken: "full" });
assert.equal(duplicate.success, false);
assert.equal(duplicate.message, "Registro ya cargado.");
assert.equal(rows.length, rowCount, "Duplicate requests do not append a row");
assert.equal(rows[1][16], 40, "Existing IDs are preserved");
assert.equal(rows[2].length, 0, "Blank rows are not assigned IDs");
assert.deepEqual(rows.at(-1).slice(0, 16), existingRecord, "Existing record data is unchanged");
assert.equal(rows.at(-1)[16], 41, "Missing IDs are assigned to existing records");
rows.at(-1)[0] = "01/01/2020 15:30:00";
assert.equal(request({ sessionToken: "full" }).success, true, "Matching records on another day are allowed");
assert.equal(rows.at(-1)[16], 42, "New IDs continue after the highest existing ID");
console.log("Commercial registration, destination, authorization and validation checks passed.");
