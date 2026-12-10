const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8");
const timeZone = "America/Asuncion";
const timestamp = "07/12/2026 14:25:36";
let hasLock = false;
const buildingRows = [[], []];

const sheet = {
  getLastRow: () => buildingRows.length,
  getRange(row, column, height = 1, width = 1) {
    const read = (r, c) => buildingRows[r - 1]?.[c - 1] ?? "";
    function write(r, c, value) {
      assert(hasLock, "Building and modification details use the same lock");
      buildingRows[r - 1][c - 1] = value;
    }
    return {
      getValue: () => read(row, column),
      getDisplayValue: () => String(read(row, column)),
      getValues: () => Array.from({ length: height }, (_, r) =>
        Array.from({ length: width }, (_, c) => read(row + r, column + c))),
      getDisplayValues() {
        return this.getValues().map(line => line.map(value => String(value).replace(/^'/, "")));
      },
      setValue(value) { write(row, column, value); return this; },
      setValues(values) {
        values.forEach((line, r) => line.forEach((value, c) => write(row + r, column + c, value)));
        return this;
      },
      setNumberFormat() { return this; }
    };
  }
};
const book = { sheet, getSpreadsheetTimeZone: () => timeZone };
const services = {
  SpreadsheetApp: {
    openById(id) {
      assert.equal(id, "1HhSGfCj4GYk2plcvaT_GyVToeDVo8k9Z3bH-UM5jiJ0", "Only Ficha is opened");
      return book;
    },
    flush() {}
  },
  LockService: {
    getScriptLock: () => ({
      waitLock() { assert(!hasLock); hasLock = true; },
      hasLock: () => hasLock,
      releaseLock() { hasLock = false; }
    })
  },
  Utilities: {
    formatDate(date, zone, format) {
      assert(date instanceof Date);
      assert.equal(zone, timeZone);
      assert.equal(format, "dd/MM/yyyy HH:mm:ss");
      return timestamp;
    }
  }
};

const api = new Function(...Object.keys(services), source + '\n' + [
  'ensureSheetSchema = book => book.sheet;',
  'getAuthSession = token => ({ supervisor: { rol: "Supervisor", usuario: "supervisor-test" },',
  '  seller: { rol: "Edificios", usuario: "seller-test", nombre: "Nombre del vendedor" },',
  '  external: { rol: "Externos", usuario: "external-test" } })[token] || null;',
  'submitResponse = (success, message, type, results, record) => ({ success, message, type, results, record });',
  'return { doPost, HEADERS, FOLLOW_UP_DATE_HEADERS, LAST_BUILDING_EDIT_HEADER, LAST_BUILDING_FOLLOW_UP_HEADER };'
].join('\n'))(...Object.values(services));

const column = header => api.HEADERS.indexOf(header);
const building = buildingRows[1];
building[column("ID")] = "50";
const edit = { action: "editarEdificio", cableado: "No", puntoBonificado: "No" };
const followUp = { action: "consulta", notaAutorizacion: "Si", relevamientoTecnica: "No" };
function request(parameters) {
  return api.doPost({ parameter: { idEdificio: "50", sessionToken: "supervisor", usuario: "forged", nombre: "Nombre falso", ...parameters } });
}
const editColumn = column(api.LAST_BUILDING_EDIT_HEADER);
const followUpColumn = column(api.LAST_BUILDING_FOLLOW_UP_HEADER);
const editMark = timestamp + " \u2014 supervisor-test";
const followUpMark = timestamp + " \u2014 seller-test";

assert.equal(request({ ...edit, sessionToken: "external" }).type, "auth-forbidden");
assert.equal(request({ ...edit, sessionToken: "" }).type, "auth-required");
assert.equal(request({ ...edit, idEdificio: "missing" }).success, false);
assert.equal(request({ ...followUp, notaAutorizacion: "" }).success, false);
assert.equal(building[editColumn], undefined);
assert.equal(building[followUpColumn], undefined);

assert.equal(request(edit).success, true);
assert.equal(building[editColumn], editMark);
assert.equal(building[followUpColumn], undefined);
assert.equal(request({ ...edit, sessionToken: "seller" }).success, true);
assert.equal(building[editColumn], editMark, "An unchanged save does not replace the editor");
assert.equal(building[column("CANT VISITAS")], 1);

assert.equal(request({ ...followUp, sessionToken: "seller" }).success, true);
assert.equal(building[followUpColumn], followUpMark);
assert.equal(building[editColumn], editMark, "Follow-up does not replace the editor");
const visitDateColumn = column(api.FOLLOW_UP_DATE_HEADERS[0]);
const firstVisitAt = building[visitDateColumn];
assert(firstVisitAt instanceof Date, "Per-stage dates retain native date values");
assert.equal(request(followUp).success, true);
assert.equal(building[visitDateColumn], firstVisitAt);
assert.equal(building[followUpColumn], followUpMark, "An unchanged save does not replace the follow-up user");

const details = request({ action: "obtenerFichaTecnica" });
assert.equal(details.success, true);
assert.equal(details.record.ultimaEdicion, editMark);
assert.equal(details.record.ultimoSeguimiento, followUpMark);
assert.equal(details.record.notaAutorizacionModificado, timestamp);
assert.equal(details.record.notaAutorizacionModificadoPor, "Nombre del vendedor");
assert.equal(details.record.relevamientoTecnicaModificadoPor, "Nombre del vendedor");
assert.equal(details.record.instalacionCajaModificadoPor, "");
const search = { action: "buscarEdificios", criterio: "id", busqueda: "50" };
assert.equal(request(search).results[0].notaAutorizacionModificadoPor, "Nombre del vendedor");

assert.equal(request({ ...edit, observacionesEdicion: "Changed", sessionToken: "seller" }).success, true);
assert.equal(building[editColumn], followUpMark, "A later edit replaces the previous editor");
assert.equal(request({ ...followUp, notaAutorizacion: "No" }).success, true);
assert.equal(building[followUpColumn], editMark, "A later follow-up replaces the previous follow-up user");
const updated = request(search).results[0];
assert.equal(updated.notaAutorizacionModificadoPor, "supervisor-test", "The username is the fallback when a name is not available");
assert.equal(updated.relevamientoTecnicaModificadoPor, "Nombre del vendedor", "An unchanged stage keeps the previous author");
assert.equal(updated.instalacionCajaModificadoPor, "", "Unchanged historical stages do not get an invented author");
assert.equal(building[column("CANT VISITAS")], 4);
const searchWithVisits = { ...search, incluirHistorialVisitas: "si" };
const withVisits = request(searchWithVisits).results[0];
assert.equal(withVisits.cantidadVisitas, "4");
assert.deepEqual(withVisits.historialVisitas, [
  timestamp + " - supervisor-test",
  timestamp + " - Nombre del vendedor",
  timestamp + " - Nombre del vendedor",
  timestamp + " - supervisor-test"
], "Only changes that count as a visit are added, with the authenticated visitor");
assert.equal(updated.historialVisitas, undefined, "Other clients do not receive the visit history");

building[column("HISTORIAL DE VISITAS")] = "";
building[editColumn] = "30/11/2026 09:00:00 \u2014 primer-usuario";
building[followUpColumn] = "01/12/2026 08:00:00 \u2014 segundo-usuario";
const previousVisits = request(searchWithVisits).results[0];
assert.equal(previousVisits.cantidadVisitas, "4", "The legacy total remains intact");
assert.deepEqual(previousVisits.historialVisitas, ["01/12/2026 08:00:00 - segundo-usuario", "30/11/2026 09:00:00 - primer-usuario"]);
assert.equal(request({ ...edit, observacionesEdicion: "Another change" }).success, true);
assert.deepEqual(request(searchWithVisits).results[0].historialVisitas, [
  timestamp + " - supervisor-test", ...previousVisits.historialVisitas
], "The first newly logged visit retains the two available legacy visits");
assert.equal(hasLock, false);
console.log("Building and follow-up last-modification checks passed.");
