const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "visitas.js"), "utf8");

function setup(role, alreadyChecked = false) {
  const events = new Map();
  const storage = new Map(alreadyChecked ? [["edificio-visitas-inicio", "test-token"]] : []);
  function element() {
    return {
      children: [], open: false, textContent: "",
      append(...children) { this.children.push(...children); },
      replaceChildren() { this.children = []; },
      setAttribute() {}, removeAttribute() {}, addEventListener() {},
      showModal() { this.open = true; }, close() { this.open = false; }
    };
  }
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const form = get("today-visits-form");
  let submissions = 0;
  form.elements = { busqueda: { value: "" } };
  form.submit = () => { submissions += 1; };
  vm.runInNewContext(source, {
    edificioAuth: {
      session: () => ({ rol: role, token: "test-token" }),
      authorizeForm: () => true,
      fromFrame: event => event.trustedFrame,
      endpoint: "https://example.test/visits"
    },
    document: { getElementById: get, querySelector: () => get("frame"), createElement: element },
    window: {
      addEventListener: (name, handler) => events.set(name, handler),
      setTimeout: () => 1, clearTimeout() {}
    },
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }
  });
  return {
    dialog: get("today-visits"), list: get("today-visits-list"), storage, form,
    get submissions() { return submissions; },
    ready() { events.get("home-ready")?.(); },
    respond(results, trustedFrame = true) {
      events.get("message")?.({ trustedFrame, data: { type: "consulta-search", success: true, results } });
    }
  };
}

const supervisor = setup(" Supervisor ");
for (const role of ["Gerencia", "Backoffice"]) {
  const admin = setup(role);
  admin.ready();
  assert.equal(admin.submissions, 1, role + " loads today's visits");
  assert.equal(admin.dialog.open, false);
  admin.respond([{ nombre: "Edificio de prueba", direccion: "Calle 100" }]);
  assert.equal(admin.dialog.open, true, role + " sees scheduled visits like Supervisor");
}
supervisor.ready();
assert.equal(supervisor.submissions, 1);
assert.match(supervisor.form.elements.busqueda.value, /^\d{4}-\d{2}-\d{2}$/);
assert.equal(supervisor.dialog.open, false);
supervisor.respond([{ nombre: "Edificio de prueba", direccion: "Calle 100" }], false);
assert.equal(supervisor.dialog.open, false, "Untrusted messages cannot open the reminder");
supervisor.respond([{ nombre: "Edificio de prueba", direccion: "Calle 100", vendedor: "Ana de prueba" }]);
assert.equal(supervisor.dialog.open, true, "Supervisor sees today's scheduled visits");
assert.equal(supervisor.list.children.length, 1);
assert.equal(supervisor.list.children[0].children[0].textContent, "Edificio de prueba");
assert.equal(supervisor.list.children[0].children[2].textContent, "Vendedor: Ana de prueba");
assert.equal(supervisor.list.children[0].children[2].className, "today-visit-seller");
assert.equal(supervisor.storage.get("edificio-visitas-inicio"), "test-token");

const noVisits = setup("Supervisor");
noVisits.ready();
noVisits.respond([]);
assert.equal(noVisits.dialog.open, false, "No popup for Supervisor without visits");
assert.equal(noVisits.storage.get("edificio-visitas-inicio"), "test-token");

const checked = setup("Supervisor", true);
checked.ready();
assert.equal(checked.submissions, 0, "Reminder is checked once per login session");

const buildings = setup("Edificios");
buildings.ready();
assert.equal(buildings.dialog.open, true, "Existing Edificios reminder still opens");
assert.equal(buildings.submissions, 1);

const terrain = setup("Terreno");
terrain.ready();
assert.equal(terrain.submissions, 0, "Terreno does not request building visits");
console.log("Visit reminder checks passed.");
