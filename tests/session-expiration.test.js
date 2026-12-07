const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "auth.js"), "utf8");

function setup() {
  let now = 1000000, sequence = 0;
  const timers = new Map(), events = new Map(), redirects = [];
  const registrationId = { textContent: "", hidden: true };
  const initial = { token: "test", rol: "Supervisor", expiresAt: now + 1200000 };
  let stored = JSON.stringify(initial);
  const on = (type, handler) => events.set(type, handler);
  const window = {
    location: { pathname: "/index.html", replace: url => redirects.push(url) },
    addEventListener: on,
    setTimeout(handler, delay) { timers.set(++sequence, {handler, delay}); return sequence; },
    clearTimeout(id) { timers.delete(id); }
  };
  vm.runInNewContext(source, {
    window,
    Date: { now: () => now },
    document: { visibilityState: "visible", createElement: () => ({}), head: {appendChild() {}},
      getElementById: id => id === "registration-success-id" ? registrationId : null,
      documentElement: {style: {}}, addEventListener: on },
    sessionStorage: { getItem: () => stored, setItem: (_, value) => {stored = value;}, removeItem: () => {stored = null;} }
  });
  return {window, timers, events, redirects, registrationId, advance(ms) {now += ms;}, get stored() {return stored;}};
}

const active = setup();
assert.equal([...active.timers.values()][0].delay, 1200000, "Automatic closure scheduled for 20 minutes");
active.advance(600000);
active.events.get("focus")();
assert.equal(active.timers.size, 1);
assert.equal([...active.timers.values()][0].delay, 600000, "Activity does not extend the deadline");
active.advance(600000);
[...active.timers.values()][0].handler();
assert.equal(active.stored, null);
assert.deepEqual(active.redirects, ["Login.html"], "Timer closes the session without any user action");

for (const event of ["pageshow", "focus", "visibilitychange"]) {
  const suspended = setup();
  suspended.advance(1200001);
  suspended.events.get(event)();
  assert.equal(suspended.window.edificioAuth.session(), null);
  assert.equal(suspended.stored, null);
  assert.deepEqual(suspended.redirects, ["Login.html"], "Expired session is closed on " + event);
}
const confirmation = setup();
for (const [message, id] of [
  ["Registro guardado. ID asignado: 7", "7"],
  ["Relevamiento registrado correctamente. ID: 23.", "23"],
  ["Acción comercial registrada correctamente. ID: 54.", "54"]
]) {
  confirmation.window.edificioAuth.showRegistrationId(message);
  assert.deepEqual(confirmation.registrationId, { textContent: "ID: " + id, hidden: false });
}
confirmation.window.edificioAuth.showRegistrationId("Registro exitoso");
assert.deepEqual(confirmation.registrationId, { textContent: "", hidden: true }, "A response without an ID clears the old ID");
console.log("Automatic session expiration and suspended tab checks passed.");
