const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
let currentHeaders = [];
const saved = [];
const sheet = {
  getSheetId: () => 0,
  getName: () => 'Ficha',
  getLastColumn: () => currentHeaders.length,
  getLastRow: () => saved.length + 1,
  insertColumnAfter(column) { currentHeaders.splice(column, 0, ''); },
  appendRow(row) { saved.push(row); },
  getRange(row, column) {
    return {
      getDisplayValues: () => [currentHeaders.slice()],
      setNumberFormat(format) { assert.equal(column, 1); assert.equal(format, 'dd/MM/yyyy HH:mm:ss'); },
      setValue(value) { assert.equal(row, 1); currentHeaders[column - 1] = value; }
    };
  },
  clearContents() { throw new Error('Migration must not clear records'); },
  copyTo() { throw new Error('Current schema must not be archived'); }
};
const spreadsheet = { getSheets: () => [sheet] };
let lockAcquisitions = 0;
let flushes = 0;
const api = new Function('SpreadsheetApp', 'LockService', source + `
  readSellers = () => ['Test'];
  getAuthSession = token => token === 'full' ? { rol: 'Full', nombre: 'Vendedor Full' } : null;
  createUniqueId = () => 7;
  submitResponse = (success, message) => ({success, message});
  return {doPost, getBuildingData, saveEdificioNuevo, ensureSheetSchema, getBuildingReadSheet_, HEADERS,
    HEADERS_WITHOUT_CROSS_STREET, HEADERS_WITHOUT_OUT_OF_ZONE, HEADERS_WITHOUT_EDIT_OBSERVATIONS, PROJECT_TYPES};
`)(
  { openById: () => spreadsheet, flush() { flushes += 1; } },
  { getScriptLock: () => ({ waitLock() { lockAcquisitions += 1; }, hasLock: () => true, releaseLock() {} }) }
);

currentHeaders = api.HEADERS_WITHOUT_OUT_OF_ZONE.slice();
const originalHeaders = currentHeaders.slice();
assert.equal(api.ensureSheetSchema(spreadsheet, true), null, 'Read-only schema check does not migrate');
assert.deepEqual(currentHeaders, originalHeaders);
assert.equal(api.getBuildingReadSheet_(spreadsheet), sheet);
assert.equal(lockAcquisitions, 1, 'A legacy sheet is migrated under the write lock');
assert.equal(flushes, 1, 'The migration is committed before other readers use it');
assert.equal(api.getBuildingReadSheet_(spreadsheet), sheet);
assert.equal(lockAcquisitions, 1, 'A current sheet stays readable without a write lock');
assert.deepEqual(currentHeaders, api.HEADERS);
assert.deepEqual(currentHeaders.slice(0, originalHeaders.length), originalHeaders);
api.ensureSheetSchema(spreadsheet);
assert.deepEqual(currentHeaders, api.HEADERS, 'Schema migration is idempotent');
currentHeaders = api.HEADERS_WITHOUT_EDIT_OBSERVATIONS.slice();
api.ensureSheetSchema(spreadsheet);
assert.deepEqual(currentHeaders, api.HEADERS, 'Earlier schema receives both missing columns');
currentHeaders = api.HEADERS_WITHOUT_CROSS_STREET.slice();
api.ensureSheetSchema(spreadsheet);
assert.deepEqual(currentHeaders, api.HEADERS, 'Cross street is appended without shifting existing columns');

const parameters = { vendedor: 'Test', nombreEdificio: 'Prueba', tipoProyecto: api.PROJECT_TYPES[0], calle: 'Calle', altura: '100', torres: '0', pisos: '0', deptos: '0', presenciaCompetencia: 'No' };
assert.equal(api.getBuildingData(parameters).ventaFueraZona, 'No');
assert.equal(api.getBuildingData(parameters).calleTransversal, '');
for (const value of ['No', 'Si']) {
  const response = api.saveEdificioNuevo({ ...parameters, ventaFueraZona: value, calleTransversal: '  Calle secundaria  ' });
  assert.equal(response.success, true, response.message);
  const row = saved.at(-1);
  assert.equal(row.length, api.HEADERS.length, 'Saved row follows the expanded schema');
  assert.equal(row[api.HEADERS.indexOf('VENTA FUERA DE ZONA')], value);
  assert.equal(row[api.HEADERS.indexOf('CALLE TRANSVERSAL')], 'Calle secundaria');
  assert.equal(row[api.HEADERS.indexOf('ID')], 7, 'Existing column positions remain correct');
}
const count = saved.length;
assert.equal(api.saveEdificioNuevo({ ...parameters, ventaFueraZona: 'invalid' }).success, false);
assert.equal(saved.length, count, 'Invalid values are not saved');
for (const empresa of ['TIGO', 'PERSONAL', 'CLARO', 'NEO', 'COPACO', 'Otros']) {
  const response = api.saveEdificioNuevo({ ...parameters, presenciaCompetencia: 'Si', empresa, promocionCompetencia: 'Sin bonificación' });
  assert.equal(response.success, true, empresa + ': ' + response.message);
  assert.equal(saved.at(-1)[api.HEADERS.indexOf('EMPRESA')], empresa);
}
assert.equal(api.saveEdificioNuevo({ ...parameters, presenciaCompetencia: 'Si', empresa: 'Inventada', promocionCompetencia: 'Sin bonificación' }).success, false);
const fullRegistration = api.doPost({ parameter: { ...parameters, sessionToken: 'full' } });
assert.equal(fullRegistration.success, true, fullRegistration.message);
assert.equal(saved.at(-1)[api.HEADERS.indexOf('VENDEDOR')], 'Vendedor Full', 'Full registration uses the seller name from the session');
console.log('Out-of-zone defaults, registration and schema migration checks passed.');
