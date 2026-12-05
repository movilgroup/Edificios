const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
let rows = [
  ['FECHA', 'VENDEDOR', 'NOMBRE Y APELLIDO', 'CONTACTO', 'DIRECCIÓN', 'SUPERVISOR'],
  [new Date('2026-12-03T02:30:00Z'), 'Ana Pérez', 'Sebastián Gómez', '0981000000', 'Calle 1', 'Rojas Gayoso Jorge'],
  ['02/12/2026 15:30:00', 'Luis', 'Sebastian Vera', '0981111111', 'Calle 2', ''],
  ['', '', '', '', '']
];
let reads = 0;
const accessed = [];
const commercialRows = [
  ['FECHA', 'VENDEDOR', 'SUPERVISOR', 'NOMBRE Y APELLIDO', 'TIPO DE VIVIENDA', 'DOMICILIO', 'CONTACTO', 'EMPRESA ACTUAL', 'PLAN ACTUAL', 'OBSERVACIONES'],
  ['02/12/2026', 'Ana Pérez', 'Rojas', 'Sebastián Comercial', 'Casa', 'Calle comercial', '0981222222', 'CLARO', '100000', 'Interesado'],
  ['02/12/2026', 'Luis', 'Carlos', 'Sebastian Otro', 'Edificio', 'Otra calle', '', 'TIGO', '', '']
];
let broken = false;
const sheet = {
  getSheetId: () => 0, getLastRow: () => rows.length, getLastColumn: () => rows[0]?.length || 0,
  getRange(row, column, count = 1, width = 1) {
    return makeRange(rows, row, column, count, width);
  }
};
function makeRange(records, row, column, count, width) {
  const values = () => records.slice(row - 1, row - 1 + count).map(r => r.slice(column - 1, column - 1 + width));
  return {getValues: values, getDisplayValues: () => values().map(r => r.map(value => value instanceof Date ? '02/12/2026 23:30:00' : value))};
}
const api = new Function('SpreadsheetApp', 'Utilities', 'console', source + `
  getAuthSession = token => ({admin: {rol: 'Supervisor'}, external: {rol: 'Externos', nombre: 'Ana Pérez'},
    full: {rol: 'Full', nombre: 'Ana Pérez'}, building: {rol: 'Edificios'}, unnamed: {rol: 'Externos'}}[token] || null);
  submitResponse = (success, message, type, results) => ({success, message, type, results});
  return {doGet, doPost};
`)(
  {openById(id) {
    reads++;
    accessed.push(id);
    assert(['1oOvlb4NRRQ0pd3bzyKk3_fAhv_8e571a6zWjTscYvBQ', '1vfCvK35Iw2qUOrnZGN2a5b56VqjY8goFBdwqCuB6yJU'].includes(id));
    if (broken) throw Error('offline');
    const commercial = {
      getSheetId: () => 0, getLastRow: () => commercialRows.length, getLastColumn: () => commercialRows[0].length,
      getRange(row, column, count = 1, width = 1) {
        return makeRange(commercialRows, row, column, count, width);
      }
    };
    return {getSheets: () => [id === '1oOvlb4NRRQ0pd3bzyKk3_fAhv_8e571a6zWjTscYvBQ' ? sheet : commercial], getSpreadsheetTimeZone: () => 'America/Asuncion'};
  }}, {formatDate(date, timeZone, format) {
    if (format === 'yyyy-MM-dd') return new Intl.DateTimeFormat('en-CA', {timeZone, year: 'numeric', month: '2-digit', day: '2-digit'}).format(date);
    assert.equal(format, 'dd/MM/yyyy HH:mm:ss');
    const day = new Intl.DateTimeFormat('en-GB', {timeZone, year: 'numeric', month: '2-digit', day: '2-digit'}).format(date);
    const time = new Intl.DateTimeFormat('en-GB', {timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit'}).format(date);
    return day + ' ' + time;
  }}, {error() {}}
);
for (const method of ['doGet', 'doPost']) {
  const search = (token, nombre = '  sebastian  ') => api[method]({parameter: {action: 'buscarRelevamientos', sessionToken: token, nombre}});
  const before = reads;
  for (const token of ['missing', 'building']) assert.equal(search(token).success, false);
  assert.equal(search('admin', ' ').success, false);
  assert.equal(search('admin', 'x'.repeat(201)).success, false);
  assert.equal(reads, before, 'Invalid queries and unauthorized actors never read the sheet');
  const result = search('admin');
  assert.equal(result.type, 'terrain-search');
  assert.equal(result.results.length, 2, 'Partial search ignores accents and case');
  assert.equal(result.results[0].direccion, 'Calle 1');
  assert.equal(result.results[0].fecha, '02/12/2026 23:30:00', 'Native dates are shown day-first in the spreadsheet time zone');
  assert.equal(result.results[0].supervisor, 'Rojas Gayoso Jorge');
  assert.equal(result.results[1].supervisor, '');
  assert.equal(result.results[0].contacto, '0981000000', 'Contact retains leading zeros');
  assert.equal(search('external').results.length, 1, 'External sellers only receive their own records');
  assert.equal(search('unnamed').results.length, 0);
  assert.equal(search('admin', 'Sin coincidencias').results.length, 0);
  broken = true;
  assert.equal(search('admin').success, false, 'Read failures do not appear as no matches');
  broken = false;
  const filteredSearch = (token, tipo) => api[method]({parameter: {action: 'buscarRelevamientos', sessionToken: token, nombre: 'sebastian', tipo}});
  const readStart = accessed.length;
  const commercial = filteredSearch('admin', 'accionesComerciales');
  assert.equal(commercial.results.length, 2);
  assert.equal(commercial.results[0].tipo, 'accionesComerciales');
  assert.equal(commercial.results[0].direccion, 'Calle comercial');
  assert.equal(commercial.results[0].planActual, '100000');
  assert.equal(commercial.results[0].fecha, '02/12/2026', 'A historical date-only record does not gain an artificial time');
  assert.deepEqual(accessed.slice(readStart), ['1vfCvK35Iw2qUOrnZGN2a5b56VqjY8goFBdwqCuB6yJU'], 'Single-type search only opens the selected spreadsheet');
  const all = filteredSearch('admin', 'todos');
  assert.equal(all.results.length, 4);
  assert.deepEqual([...new Set(all.results.map(r => r.tipo))], ['relevamientos', 'accionesComerciales']);
  assert.equal(filteredSearch('external', 'todos').results.length, 2, 'Both sources enforce seller ownership');
  assert.deepEqual(filteredSearch('full', 'todos').results, filteredSearch('external', 'todos').results,
    'Full can search both external sources but only sees their own records');
  const invalidStart = reads;
  assert.equal(filteredSearch('admin', 'invalid').success, false);
  assert.equal(reads, invalidStart, 'Invalid selector does not access spreadsheets');
  const byDate = (token, fechaCarga = '2026-12-02') => api[method]({parameter: {action: 'buscarRelevamientos', sessionToken: token, tipo: 'todos', fechaCarga}});
  assert.equal(byDate('admin').results.length, 4, 'Load dates match native and historical timestamps without a name query');
  assert.equal(byDate('external').results.length, 2, 'Load-date filtering preserves seller ownership in both sources');
  assert.equal(byDate('admin', '2026-12-03').results.length, 0, 'Matching uses the spreadsheet day, not UTC');
  assert.equal(byDate('admin', '2026-02-30').success, false);
  assert.equal(byDate('building').type, 'auth-forbidden');
}
rows = [];
assert.deepEqual(api.doPost({parameter: {action: 'buscarRelevamientos', sessionToken: 'admin', nombre: 'a'}}).results, []);
rows = [['FECHA', 'VENDEDOR']];
assert.equal(api.doGet({parameter: {action: 'buscarRelevamientos', sessionToken: 'admin', nombre: 'a'}}).success, false);
new Function(fs.readFileSync(path.join(__dirname, '..', 'consulta-terreno.js'), 'utf8'));
console.log('Terrain name search, accents, permissions, data formatting and failure checks passed.');
