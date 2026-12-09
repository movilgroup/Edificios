const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "auth.js"), "utf8");

const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
const menuScript = [...home.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find(([, script]) => script.includes("const requestedModule"))[1].split("(function () {")[0];

for (const role of ["Supervisor", " Gerencia ", "BACKOFFICE", "Edificios", "Externos", "Full"]) {
  for (const page of ["Usuarios.html", "Consulta.html", "Relevamientos.html", "Auditoria.html"]) {
    const redirects = [];
    const window = { location: { pathname: "/" + page, replace: url => redirects.push(url) }, addEventListener() {}, setTimeout() {}, clearTimeout() {} };
    vm.runInNewContext(source, {
      window,
      document: { createElement: () => ({}), head: { appendChild() {} }, documentElement: { style: {} }, addEventListener() {} },
      sessionStorage: {
        getItem: () => JSON.stringify({ token: "test", rol: role, expiresAt: Date.now() + 60000 }),
        removeItem() {}
      }
    });
    const elevated = ["supervisor", "gerencia", "backoffice"].includes(role.trim().toLowerCase());
    const userAdmin = ["gerencia", "backoffice"].includes(role.trim().toLowerCase());
    assert.equal(window.edificioAuth.hasRole("Supervisor"), elevated);
    assert.equal(window.edificioAuth.hasRole("AdministrarUsuarios"), userAdmin);
    const buildings = elevated || ["Edificios", "Full"].includes(role);
    const externals = elevated || ["Externos", "Full"].includes(role);
    assert.equal(window.edificioAuth.hasRole("Edificios"), buildings);
    assert.equal(window.edificioAuth.hasRole("Externos"), externals);
    const allowed = page === "Usuarios.html" ? userAdmin :
      elevated || (buildings && page === "Consulta.html") || (externals && page === "Relevamientos.html");
    assert.equal(redirects.length, allowed ? 0 : 1, role + " access to " + page);
    if (["Auditoria.html", "Usuarios.html"].includes(page)) {
      const [, , menu, requiredRole] = [...home.matchAll(/href="([^"]+)" data-menu="([^"]+)" data-required-role="([^"]+)"/g)]
        .find(([, href]) => href === page);
      const option = { dataset: { menu, requiredRole }, hidden: true };
      vm.runInNewContext(menuScript, {
        URLSearchParams,
        window: { location: { search: page === "Auditoria.html" ? "?modulo=edificios" : "" } },
        edificioAuth: { ...window.edificioAuth, addTitleIcon() {} },
        document: {
          addEventListener: (_, ready) => ready(),
          querySelectorAll: () => [option],
          body: { classList: { toggle() {} } },
          getElementById: () => ({})
        }
      });
      assert.equal(option.hidden, !allowed, role + " visibility of the " + page + " shortcut");
    }
  }
}

for (const [search, expected] of [
  ["", ["Edificios", "Externos"]],
  ["?modulo=edificios", ["Consulta / Visita", "Edificio Nuevo"]],
  ["?modulo=externos", ["Consulta", "Relevamiento", "Desembarco"]]
]) {
  const options = [...home.matchAll(/data-menu="([^"]+)" data-required-role="([^"]+)"[^>]*>([^<]+)<\/a>/g)]
    .map(([, menu, requiredRole, label]) => ({ dataset: { menu, requiredRole }, label, hidden: true }));
  const classes = new Map();
  const elements = new Map(["menu-title", "back-to-supervisor", "no-role-options"].map(id => [id, {}]));
  vm.runInNewContext(menuScript, {
    URLSearchParams,
    window: { location: { search } },
    edificioAuth: { hasRole: role => ["Edificios", "Externos"].includes(role), addTitleIcon() {} },
    document: {
      addEventListener: (_, ready) => ready(),
      querySelectorAll: () => options,
      body: { classList: { toggle: (name, enabled) => classes.set(name, enabled) } },
      getElementById: id => elements.get(id)
    }
  });
  assert.deepEqual(options.filter(option => !option.hidden).map(option => option.label), expected);
  assert.equal(classes.get("supervisor-home"), false);
  assert.equal(elements.get("back-to-supervisor").hidden, !search);
}
console.log("Role permissions and page guards passed.");
