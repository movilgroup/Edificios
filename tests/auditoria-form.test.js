const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const code = fs.readFileSync(path.join(root, "Code.gs"), "utf8");
const html = fs.readFileSync(path.join(root, "Auditoria.html"), "utf8");
const rows = [];
let locked = false;
let flushes = 0;
let auditAvailable = true;
let tabCreated = false;

const sheet = {
  getLastRow: () => rows.length,
  getMaxColumns: () => 26,
  getMaxRows: () => 1000,
  getRange(row, column, height = 1, width = 1) {
    return {
      getDisplayValues: () => [Array.from({ length: width }, (_, index) => rows[row - 1]?.[column - 1 + index] ?? "")],
      setNumberFormat(format) {
        assert.equal(column, 1);
        assert.equal(format, "dd/MM/yyyy HH:mm:ss");
        assert(locked);
      },
      setValues([values]) {
        assert(locked);
        const target = (rows[row - 1] ??= []);
        values.forEach((value, index) => { target[column - 1 + index] = value; });
      },
      createTextFinder(value) {
        assert.equal(column, 6);
        return {
          matchEntireCell(matched) {
            assert(matched);
            return this;
          },
          findNext: () => rows.slice(row - 1).find(line => line[column - 1] === "'" + value)
        };
      }
    };
  }
};
const buildingSheet = {
  getLastRow: () => 2,
  getRange(row, column) {
    assert.equal(row, 2);
    if (column === api.HEADERS.indexOf("ID") + 1) {
      return { getDisplayValues: () => [["42"]] };
    }
    assert.equal(column, api.HEADERS.indexOf("NOMBRE EDIFICIO") + 1);
    return { getDisplayValue: () => "Edificio de Ficha" };
  }
};
const spreadsheet = {
  getSheetByName(name) {
    assert.equal(name, "Abordaje");
    return tabCreated ? sheet : null;
  },
  insertSheet(name) {
    assert.equal(name, "Abordaje");
    assert(locked);
    tabCreated = true;
    return sheet;
  }
};
const api = new Function("SpreadsheetApp", "LockService", "console", code + "\n" + [
  'getAuthSession = token => ({',
  '  supervisor: { usuario: "audit-user", nombre: "Nombre del supervisor", rol: "Supervisor" },',
  '  gerencia: { usuario: "audit-manager", rol: "Gerencia" },',
  '  backoffice: { usuario: "audit-backoffice", nombre: "Nombre de Backoffice", rol: "Backoffice" },',
  '  edificios: { usuario: "other-user", rol: "Edificios" },',
  '  full: { usuario: "other-full", rol: "Full" },',
  '  externos: { usuario: "other-external", rol: "Externos" }',
  '})[token] || null;',
  'readSellers = role => ({ Edificios: ["Vendedor A"], Supervisor: ["Supervisor A", "Supervisor B"] })[role] || [];',
  'getBuildingReadSheet_ = book => book.sheet;',
  'submitResponse = (success, message, type, results, record) => ({ success, message, type, record });',
  'return { doPost, HEADERS };'
].join("\n"))({
  openById(id) {
    if (id === "1HhSGfCj4GYk2plcvaT_GyVToeDVo8k9Z3bH-UM5jiJ0") return { sheet: buildingSheet };
    assert.equal(id, "1tF7Vf-MC9KCiV0KZCpqchxUCm90g6RbAPf6fp0fbv2M", "Only Auditoría is written");
    if (!auditAvailable) throw new Error("No write access");
    return spreadsheet;
  },
  flush() { flushes++; }
}, {
  getScriptLock: () => ({
    tryLock() { assert(!locked); locked = true; return true; },
    hasLock: () => locked,
    releaseLock() { locked = false; }
  })
}, { error() {} });

function request(overrides = {}) {
  return api.doPost({ parameter: {
    sessionToken: "supervisor",
    action: "registrarAuditoria",
    vendedor: "Vendedor A",
    idEdificio: "42",
    edificio: "Nombre enviado por el navegador",
    torres: "2",
    pisos: "4",
    deptos: "0",
    calificacion: "4",
    calificacionNegociacion: "3",
    observacionesNegociacion: "Objeciones abordadas",
    calificacionCierre: "5",
    observacionesCierre: "Acuerdo",
    calificacionSeguimiento: "2",
    observacionesSeguimiento: "Pendiente",
    calificacionPlanificacion: "1",
    observacionesPlanificacion: "Revisar agenda",
    observaciones: "=1+1",
    supervisor: "Nombre enviado por el navegador",
    fecha: "2000-01-01",
    solicitud: "00000000000000000000000000000001",
    ...overrides
  } });
}

assert.equal(request({ sessionToken: "" }).type, "auth-required");
for (const role of ["edificios", "full", "externos"]) {
  assert.equal(request({ sessionToken: role }).success, false, role + " cannot save an audit");
}
for (const role of ["supervisor", "gerencia", "backoffice"]) {
  const response = request({ sessionToken: role, action: "obtenerVendedores", rolVendedor: "Edificios" });
  assert.equal(response.success, true, role + " can load the audit seller list");
  assert.deepEqual(response.record, { rolVendedor: "Edificios" });
}
for (const role of ["gerencia", "backoffice"]) {
  const options = { action: "obtenerVendedores", rolVendedor: "Edificios", opcionesAuditoria: "supervisores" };
  const response = request({ sessionToken: role, ...options });
  assert.deepEqual(response.record.supervisoresAuditoria, ["Supervisor A", "Supervisor B"]);
  assert.equal(request({ sessionToken: role, supervisor: "" }).success, false);
  assert.equal(request({ sessionToken: role, supervisor: "Nombre no permitido" }).success, false);
}
assert.equal(request({ sessionToken: "supervisor", action: "obtenerVendedores", rolVendedor: "Edificios",
  opcionesAuditoria: "supervisores" }).type, "auth-forbidden");
assert.equal(request({ vendedor: "No registrado" }).success, false);
assert.equal(request({ idEdificio: "99" }).success, false);
assert.equal(request({ idEdificio: "" }).success, false);
assert.equal(request({ torres: "-1" }).success, false);
assert.equal(request({ pisos: "1.5" }).success, false);
assert.equal(request({ calificacion: "6" }).success, false);
assert.equal(request({ calificacion: "4.0" }).success, false);
assert.equal(request({ calificacionNegociacion: "" }).success, false);
assert.equal(request({ calificacionPlanificacion: "0" }).success, false);
assert.equal(request({ solicitud: "" }).success, false);
assert.equal(tabCreated, false);
auditAvailable = false;
assert.equal(request().success, false);
assert.equal(locked, false);
auditAvailable = true;
const now = Date.now();
const saved = request();
assert.equal(saved.success, true);
assert.equal(saved.record.requestId, "00000000000000000000000000000001");
const originalHeaders = ["FECHA Y HORA", "SUPERVISOR", "VENDEDOR", "CALIFICACIÓN ABORDAJE", "OBSERVACIONES", "ID ENVÍO"];
const extendedHeaders = [
  ...originalHeaders,
  "CALIFICACIÓN NEGOCIACIÓN", "OBSERVACIONES NEGOCIACIÓN",
  "CALIFICACIÓN CIERRE", "OBSERVACIONES CIERRE",
  "CALIFICACIÓN SEGUIMIENTO", "OBSERVACIONES SEGUIMIENTO",
  "CALIFICACIÓN PLANIFICACIÓN ACCIONES COMERCIALES", "OBSERVACIONES PLANIFICACIÓN ACCIONES COMERCIALES",
  "ID EDIFICIO", "EDIFICIO", "TORRES", "PISOS", "DEPTOS"
];
assert.deepEqual(rows[0], extendedHeaders);
assert(rows[1][0] instanceof Date && rows[1][0].getTime() >= now && rows[1][0].getTime() <= Date.now());
assert.deepEqual(rows[1].slice(1, 5), ["'Nombre del supervisor", "'Vendedor A", 4, "'=1+1"]);
assert.deepEqual(rows[1].slice(6, 14), [3, "'Objeciones abordadas", 5, "'Acuerdo", 2, "'Pendiente", 1, "'Revisar agenda"]);
assert.deepEqual(rows[1].slice(14), ["'42", "'Edificio de Ficha", 2, 4, 0]);
assert.equal(request().success, true);
assert.equal(rows.length, 2, "A retry does not duplicate an audit");
assert.equal(flushes, 1);
rows[0] = extendedHeaders.slice(0, 14);
rows[1] = rows[1].slice(0, 14);
const previousAudit = rows[1].slice();
assert.equal(request({ sessionToken: "gerencia", supervisor: "Supervisor A", observaciones: "", deptos: "", solicitud: "00000000000000000000000000000002" }).success, true);
assert.deepEqual(rows[0], extendedHeaders, "Existing tabs receive the additional columns");
assert.deepEqual(rows[1], previousAudit, "Existing audit data and request ID are unchanged");
assert.equal(rows[2][1], "'Supervisor A");
assert.equal(rows[2][4], "");
assert.equal(rows[2][18], "", "Unknown counts can be left blank");
assert.equal(request({ sessionToken: "backoffice", supervisor: " Supervisor B ", solicitud: "00000000000000000000000000000003" }).success, true);
assert.equal(rows[3][1], "'Supervisor B");
assert.equal(locked, false);

assert.doesNotThrow(() => new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]));
assert.match(html, /id="audit-supervisor" type="text" readonly[\s\S]*id="audit-sellers"[\s\S]*<h2>Abordaje<\/h2>[\s\S]*<legend>Calificación<\/legend>[\s\S]*id="audit-observations"/);
assert.deepEqual([...html.matchAll(/type="radio" name="calificacion" value="(\d)"/g)].map(match => match[1]), ["1", "2", "3", "4", "5"]);
for (const key of ["Negociacion", "Cierre", "Seguimiento", "Planificacion"]) {
  assert.deepEqual([...html.matchAll(new RegExp('name="calificacion' + key + '" value="([1-5])"', 'g'))]
    .map(match => match[1]), ["1", "2", "3", "4", "5"]);
  assert(html.includes('name="observaciones' + key + '"'));
}
assert.match(html, /<dialog id="registration-success"[\s\S]*Carga exitosa/);
assert.match(html, /id="audit-menu"[^>]*href="index\.html\?modulo=edificios"/);
assert.match(html, /id="audit-clear" type="reset"/);
assert.match(html, /id="audit-submit"[^>]*>[^<]+<\/button>\s*<div class="audit-actions">\s*<a id="audit-menu"[\s\S]*<button id="audit-clear"/);
assert.equal([...html.matchAll(/type="submit"/g)].length, 1);
assert.match(html, /<footer class="site-footer">/);
assert.match(html, /<select id="audit-supervisor-choice" name="supervisor" required hidden disabled>/);
assert.match(html, /name="opcionesAuditoria"/);
assert.match(html, /id="audit-supervisor"[\s\S]*id="audit-sellers"[\s\S]*id="audit-building-query"[\s\S]*id="audit-building-id" type="hidden" name="idEdificio"/);
assert.match(html, /class="audit-counts"[\s\S]*type="number" name="torres"[\s\S]*type="number" name="pisos"[\s\S]*type="number" name="deptos"/);
assert.match(html, /name="action" value="buscarEdificios"[\s\S]*name="criterio" value="nombre"/);
assert.doesNotMatch(html, /name="(?:fecha|hora)"/);
console.log("Audit form, permissions, server timestamp and safe retry checks passed.");
