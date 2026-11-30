const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const script = fs.readFileSync(path.join(__dirname, "..", "relevamientos.js"), "utf8");

for (const [kind, role] of [["survey", "Terreno"], ["survey", "Supervisor"], ["commercial", "Terreno"], ["commercial", "Supervisor"]]) {
  const events = new Map(), nodes = new Map(), timers = new Map();
  let submits = 0, resets = 0, busy = false, timerId = 0, lastDelay;
  const location = { href: "Relevamientos.html" };
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, {
      value: "", defaultValue: "", dataset: {}, open: false, handlers: new Map(), classList: { toggle() {} },
      showModal() { this.open = true; }, close() { this.open = false; this.handlers.get("close")?.(); },
      addEventListener(name, handler) { this.handlers.set(name, handler); },
      setAttribute() {}, removeAttribute() {}, reportValidity: () => true
    });
    return nodes.get(id);
  }
  const form = get("survey-form");
  form.querySelectorAll = () => [];
  form.dataset.kind = kind;
  form.submit = () => { submits += 1; };
  form.reset = () => {
    resets += 1;
    form.handlers.get("reset")({ preventDefault() {} });
    get("survey-seller").value = get("survey-seller").defaultValue;
  };
  vm.runInNewContext(script, {
    edificioAuth: {
      session: () => ({ rol: role, nombre: "Vendedor de prueba" }), hasRole: () => true,
      authorizeForm: () => true, fromFrame: event => event.trusted, endpoint: "https://example.test"
    },
    document: { getElementById: get, querySelector: () => get("frame") },
    window: {
      location,
      addEventListener: (name, handler) => events.set(name, handler),
      setTimeout(handler, delay) {
        lastDelay = delay;
        const id = ++timerId;
        timers.set(id, () => { timers.delete(id); handler(); });
        return id;
      },
      clearTimeout(id) { timers.delete(id); },
      surveyPageLoader: { setBusy(value) { busy = value; } }
    }
  });
  assert.equal(get("survey-seller").value, "Vendedor de prueba", "Every role gets its seller automatically without loading a dropdown");
  assert.equal(submits, 0);
  const submit = () => form.handlers.get("submit")({ preventDefault() {} });
  const respond = (success, trusted = true) => events.get("message")({ trusted, data: { type: kind === "commercial" ? "commercial-submit" : "survey-submit", success, message: success ? "Guardado" : "Error" } });
  submit(); submit();
  assert.equal(submits, 1, "Double submit is ignored while saving");
  assert.equal(busy, true);
  assert.equal(get("clear-form").disabled, true);
  respond(true, false);
  assert.equal(resets, 0, "Untrusted responses cannot clear entered data");
  assert.equal(get("registration-success").open, false, "Untrusted responses cannot show success");
  respond(false);
  assert.equal(resets, 0, "Server errors preserve entered data");
  assert.equal(get("survey-status").textContent, "Error");
  assert.equal(busy, false);
  assert.equal(get("registration-success").open, false, "Server errors never show success");
  submit(); respond(true);
  assert.equal(resets, 1, "Confirmed save clears the form once");
  assert.equal(get("survey-seller").value, "Vendedor de prueba", "Reset retains the signed-in seller");
  assert.equal(get("survey-status").textContent, "Guardado");
  assert.equal(get("registration-success").open, true, "Confirmed save shows the success dialog");
  assert.equal(lastDelay, 2000, "Success uses the same two-second delay as Edificio Nuevo");
  assert.equal(location.href, "Relevamientos.html", "The confirmation is shown before navigation");
  [...timers.values()].forEach(handler => handler());
  assert.equal(get("registration-success").open, false, "Success dialog closes automatically");
  assert.equal(location.href, "index.html?modulo=externos", "Confirmed registration returns to the terrain menu");
  submit();
  [...timers.values()].forEach(handler => handler());
  assert.equal(busy, false);
  assert.equal(get("register-survey").disabled, false);
  assert.match(get("survey-status").textContent, /evitar duplicados/);
  assert.equal(resets, 1, "Timeout preserves entered data");
}
console.log("Survey form seller, save, reset and error handling checks passed.");
