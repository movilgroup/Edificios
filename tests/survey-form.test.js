const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const script = fs.readFileSync(path.join(__dirname, "..", "relevamientos.js"), "utf8");

for (const [kind, role] of [["survey", "Terreno"], ["survey", "Supervisor"], ["survey", "Full"], ["commercial", "Terreno"], ["commercial", "Supervisor"], ["commercial", "Full"]]) {
  const events = new Map(), nodes = new Map(), timers = new Map();
  const openedMaps = [];
  let submits = 0, sellerRequests = 0, resets = 0, busy = false, timerId = 0, lastDelay, generatedId = 0;
  let confirmationMessage;
  const location = { href: "Relevamientos.html" };
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, {
      id, name: id === "survey-seller" ? "vendedor" : "", children: [],
      value: "", defaultValue: "", dataset: {}, open: false, handlers: new Map(), classList: { toggle() {} },
      append(...items) { this.children.push(...items); },
      appendChild(item) { this.children.push(item); },
      replaceChildren(...items) { this.children = items; this.value = items[0]?.value || ""; },
      replaceWith(element) { nodes.set(this.id, element); },
      remove() {}, submit() { sellerRequests += 1; },
      showModal() { this.open = true; }, close() { this.open = false; this.handlers.get("close")?.(); },
      addEventListener(name, handler) { this.handlers.set(name, handler); },
      setAttribute() {}, removeAttribute() {}, reportValidity: () => true,
      setCustomValidity(message) { this.validationMessage = message; }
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
    get("survey-seller").value = role === "Supervisor" ? "" : get("survey-seller").defaultValue;
  };
  vm.runInNewContext(script, {
    edificioAuth: {
      session: () => ({ rol: role, nombre: "Vendedor de prueba" }), hasRole: required => required !== "Supervisor" || role === "Supervisor",
      showRegistrationId: message => { confirmationMessage = message; },
      authorizeForm: () => true, fromFrame: event => event.trusted, endpoint: "https://example.test"
    },
    Option: function (text, value) { this.text = text; this.value = value; },
    document: { getElementById: get, querySelector: () => get("frame"),
      createElement: () => get("generated-" + (++generatedId)), body: { appendChild() {} } },
    window: {
      location,
      open: (...args) => openedMaps.push(args),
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
  if (role === "Supervisor") {
    assert.equal(sellerRequests, 1, "Supervisor loads the seller list once");
    assert.equal(get("register-survey").disabled, true, "Registration waits for seller loading");
    const sellersResponse = trusted => events.get("message")({ trusted, data: {
      type: "edificio-sellers", success: true, results: ["Vendedor elegido"], record: { rolVendedor: "Externos" }
    } });
    sellersResponse(false);
    assert.equal(get("register-survey").disabled, true, "Untrusted seller list is ignored");
    events.get("message")({ trusted: true, data: {
      type: "edificio-sellers", success: true, results: ["Vendedor de otro rol"], record: { rolVendedor: "Edificios" }
    } });
    assert.equal(get("register-survey").disabled, true, "A list from another role cannot enable registration");
    assert.equal(get("external-sellers-retry").hidden, false, "Failed seller loading can be retried");
    get("external-sellers-retry").handlers.get("click")();
    assert.equal(sellerRequests, 2);
    sellersResponse(true);
    assert.equal(get("survey-seller").value, "", "Supervisor must choose a seller");
    assert.equal(get("survey-seller").name, "vendedor");
    get("survey-seller").value = "Vendedor elegido";
  } else {
    assert.equal(get("survey-seller").value, "Vendedor de prueba", "External users get their own seller automatically");
    assert.equal(sellerRequests, 0, "External users do not request a seller list");
  }
  assert.equal(submits, 0);
  {
    const coordinates = get("survey-coordinates");
    const openMap = get("survey-open-map").handlers.get("click");
    const prefix = kind === "commercial" ? "commercial-" : "survey-";
    openMap();
    assert.deepEqual(openedMaps.pop(), ["https://www.google.com/maps/", "_blank", "noopener,noreferrer"]);
    get(prefix + "address").value = "Av. España";
    get("survey-height").value = "123";
    get(prefix + "city").value = "Asunción";
    openMap();
    assert.equal(new URL(openedMaps.pop()[0]).searchParams.get("query"), "Av. España 123 Asunción");
    coordinates.value = " -25.3000, -57.6000 ";
    coordinates.handlers.get("input")();
    assert.equal(coordinates.validationMessage, "");
    assert.equal(get("survey-latitude").value, "-25.3");
    assert.equal(get("survey-longitude").value, "-57.6");
    openMap();
    assert.equal(new URL(openedMaps.pop()[0]).searchParams.get("query"), "-25.3,-57.6");
    coordinates.value = "6g8j+r9 Asunción";
    openMap();
    assert.equal(new URL(openedMaps.pop()[0]).searchParams.get("query"), "6G8J+R9 Asunción");
    for (const valid of ["6G8J+R9 Asunción", "8FVC9G8F+6X", "https://www.google.com/maps/@-25.3,-57.6,16z"]) {
      coordinates.value = valid;
      coordinates.handlers.get("input")();
      assert.equal(coordinates.validationMessage, "", valid);
    }
    for (const invalid of ["6G8J+R9", "91, -57.6", "-25.3, -181", "-25.3", "texto"]) {
      coordinates.value = invalid;
      coordinates.handlers.get("input")();
      assert.notEqual(coordinates.validationMessage, "");
      assert.equal(get("survey-latitude").value, "");
      assert.equal(get("survey-longitude").value, "");
    }
    coordinates.value = "-25.3, -57.6";
    coordinates.handlers.get("input")();
  }
  const submit = () => form.handlers.get("submit")({ preventDefault() {} });
  const respond = (success, trusted = true) => events.get("message")({ trusted, data: { type: kind === "commercial" ? "commercial-submit" : "survey-submit", success, message: success ? "Guardado. ID: 42." : "Error" } });
  submit(); submit();
  assert.equal(submits, 1, "Double submit is ignored while saving");
  assert.equal(busy, true);
  assert.equal(get("clear-form").disabled, true);
  assert.equal(get("survey-status").textContent, kind === "commercial" ? "Guardado Desembarco" : "Guardando relevamiento...");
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
  assert.equal(get("survey-seller").value, role === "Supervisor" ? "" : "Vendedor de prueba", "Reset clears the selection or retains the assigned seller");
  assert.equal(get("survey-status").textContent, "Guardado. ID: 42.");
  assert.equal(confirmationMessage, "Guardado. ID: 42.", "The confirmed response supplies the ID shown in the dialog");
  assert.equal(get("registration-success").open, true, "Confirmed save shows the success dialog");
  assert.equal(lastDelay, 2000, "Success uses the same two-second delay as Edificio Nuevo");
  assert.equal(location.href, "Relevamientos.html", "The confirmation is shown before navigation");
  [...timers.values()].forEach(handler => handler());
  assert.equal(get("registration-success").open, false, "Success dialog closes automatically");
  assert.equal(location.href, "index.html?modulo=externos", "Confirmed registration returns to the terrain menu");
  if (role === "Supervisor") get("survey-seller").value = "Vendedor elegido";
  submit();
  [...timers.values()].forEach(handler => handler());
  assert.equal(busy, false);
  assert.equal(get("register-survey").disabled, false);
  assert.match(get("survey-status").textContent, /evitar duplicados/);
  assert.equal(resets, 1, "Timeout preserves entered data");
}
console.log("Survey form seller, save, reset and error handling checks passed.");
