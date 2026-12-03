const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "auth.js"), "utf8");

for (const role of ["Supervisor", " Gerencia ", "BACKOFFICE", "Edificios", "Externos"]) {
  for (const page of ["Usuarios.html", "Consulta.html", "Relevamientos.html"]) {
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
    assert.equal(window.edificioAuth.hasRole("Supervisor"), elevated);
    assert.equal(window.edificioAuth.hasRole("Edificios"), elevated || role === "Edificios");
    assert.equal(window.edificioAuth.hasRole("Externos"), elevated || role === "Externos");
    const allowed = elevated || (role === "Edificios" && page === "Consulta.html") || (role === "Externos" && page === "Relevamientos.html");
    assert.equal(redirects.length, allowed ? 0 : 1, role + " access to " + page);
  }
}
console.log("Role permissions and page guards passed.");
