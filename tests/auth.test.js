/* Run with: node tests/auth.test.js. All spreadsheet data below is synthetic. */
function runAuthTests(source, existingDateColumns) {
  const passed = [];
  const cache = new Map();
  const cacheTtls = new Map();
  const properties = new Map();
  let sequence = 0;
  let writes = 0;
  let lockUnavailable = false;
  const rows = [
    ["Vendedor", "Supervisor", "Usuario", "Clave", "Rol", "Extra"],
    ["Admin", "", "admin", "admin-test", "Gerencia", "=KEEP()"],
    ["Edificio", "Admin", "edificio", "old-test", "Edificios", "=KEEP()"],
    ["Terreno", "Admin", "terreno", "terrain-test", "Terreno", "=KEEP()"]
  ];
  if (existingDateColumns) {
    rows[0].push("Fecha Alta", "Fecha Baja", "Último inicio de sesión");
    rows.slice(1).forEach(row => row.push("", "", ""));
  }
  const displayValue = value => value instanceof Date ? value.toISOString() : String(value || "");
  function assert(value, message) {
    if (!value) throw new Error(message);
    passed.push(message);
  }
  function write(row, column, value) {
    while (rows.length < row) rows.push(Array(6).fill(""));
    rows[row - 1][column - 1] = typeof value === "string" && value.startsWith("'") ? value.slice(1) : value;
    writes += 1;
  }
  const sheet = {
    getSheetId: () => 0,
    getLastRow: () => rows.length,
    getLastColumn: () => rows[0].length,
    insertColumnAfter(column) { rows.forEach(row => row.splice(column, 0, "")); writes += 1; },
    getMaxRows: () => 1000,
    deleteRow(row) { rows.splice(row - 1, 1); writes += 1; },
    getRange(row, column, count = 1, width = 1) {
      return {
        getDisplayValue: () => displayValue(rows[row - 1][column - 1]),
        getDisplayValues: () => Array.from({ length: count }, (_, i) =>
          Array.from({ length: width }, (_, j) => displayValue(rows[row - 1 + i][column - 1 + j]))),
        setNumberFormat() { return this; },
        setValue(value) { write(row, column, value); return this; },
        setValues(values) {
          values.forEach((valuesRow, i) => valuesRow.forEach((value, j) => write(row + i, column + j, value)));
          return this;
        }
      };
    }
  };
  const services = {
    SpreadsheetApp: {
      openById(id) {
        if (id !== "1gmvf8m1c68RnAleHpylar_9MELeLHVAX_VlU40nNAms") throw new Error("Wrong spreadsheet");
        return { getSheets: () => [sheet] };
      },
      flush() {}
    },
    CacheService: { getScriptCache: () => ({ get: key => cache.get(key) || null, put: (key, value, ttl) => { cache.set(key, value); cacheTtls.set(key, ttl); }, remove: key => cache.delete(key) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties.get(key) || null, setProperty: (key, value) => properties.set(key, value) }) },
    LockService: { getScriptLock: () => ({ waitLock() { if (lockUnavailable) throw new Error("Write lock occupied"); }, hasLock: () => !lockUnavailable, releaseLock() {} }) },
    Utilities: {
      getUuid: () => (++sequence).toString(16).padStart(8, "0") + "-1234-1234-1234-123456789abc",
      base64EncodeWebSafe: value => value,
      computeDigest: (_, value) => value,
      DigestAlgorithm: { SHA_256: "SHA_256" }
    },
    HtmlService: { XFrameOptionsMode: { ALLOWALL: 1 }, createHtmlOutput: html => ({ html, setXFrameOptionsMode() { return this; } }) },
    console: { error() {} }
  };
  const api = new Function(...Object.keys(services), source + "; return {doPost, doGet, getAuthSession, readSellers, hasBuildingRole};")(...Object.values(services));
  function post(parameters) {
    const response = api.doPost({ parameter: parameters });
    return JSON.parse(response.html.match(/postMessage\((.*), '\*'\)/)[1]);
  }
  const login = (usuario, clave) => post({ action: "login", usuario, clave });
  const admin = login("admin", "admin-test").record.token;
  const lastLoginColumn = rows[0].indexOf("Último inicio de sesión");
  assert(lastLoginColumn >= 0 && rows[1][lastLoginColumn] instanceof Date,
    "Successful login creates the last login column and stores a native date");
  assert(post({ action: "listarUsuarios", sessionToken: admin }).results.find(user => user.usuario === "edificio").ultimoInicioSesion === "",
    "Users without recorded logins have no invented timestamp");
  const previousLogin = new Date("2020-01-01T00:00:00Z");
  rows[1][lastLoginColumn] = previousLogin;
  const failedLoginWrites = writes;
  assert(!login("admin", "wrong").success && rows[1][lastLoginColumn] === previousLogin && writes === failedLoginWrites,
    "Failed login preserves the previous login timestamp without writes");
  assert(login("ADMIN", "admin-test").success && rows[1][lastLoginColumn] !== previousLogin &&
    rows[1][lastLoginColumn] instanceof Date && rows[1][5] === "=KEEP()",
    "Repeated login updates only the matching user's timestamp and preserves other cells");
  assert(post({ action: "listarUsuarios", sessionToken: admin }).results.find(user => user.usuario === "admin").ultimoInicioSesion === rows[1][lastLoginColumn].toISOString(),
    "User administration returns the stored last login timestamp");
  assert(rows[0].filter(header => header.toLowerCase() === "último inicio de sesión").length === 1,
    "Repeated login reuses the last login column");
  const building = login("edificio", "old-test").record.token;
  const terrain = login("terreno", "terrain-test").record.token;
  const namedSession = login("admin", "admin-test").record;
  const storedSession = cache.get("auth:" + namedSession.token);
  assert(cacheTtls.get("auth:" + namedSession.token) === 1200 &&
    namedSession.expiresAt > Date.now() + 1199000 && namedSession.expiresAt <= Date.now() + 1200000,
    "Session and cache expire 20 minutes after successful login");
  cache.set("auth:" + namedSession.token, JSON.stringify(Object.assign(JSON.parse(storedSession), { expiresAt: Date.now() })));
  assert(api.getAuthSession(namedSession.token) === null, "Expired server session cannot be used even if cached");
  cache.set("auth:" + namedSession.token, storedSession);
  assert(namedSession.nombre === "Admin" && api.getAuthSession(namedSession.token).nombre === "Admin", "Login returns and stores name from Vendedor column");
  rows[3][0] = "";
  assert(login("terreno", "terrain-test").record.nombre === "terreno", "Blank display name falls back to username");
  rows[3][0] = "Terreno";
  const adminPost = parameters => post(Object.assign({ sessionToken: admin }, parameters));
  const terrainSellers = adminPost({ action: "obtenerVendedores", rolVendedor: "Terreno" });
  assert(terrainSellers.success && terrainSellers.record.rolVendedor === "Externos" &&
    terrainSellers.results.join(",") === "Terreno", "Survey seller list includes only Terreno users");
  const buildingSellers = adminPost({ action: "obtenerVendedores", rolVendedor: "Edificios" });
  assert(buildingSellers.success && buildingSellers.record.rolVendedor === "Edificios" &&
    buildingSellers.results.join(",") === "Edificio", "New building seller list excludes Supervisor and Terreno users");
  assert(api.readSellers().length === 3, "Unfiltered seller list remains available to existing building forms");
  rows[3][4] = " terrero ";
  assert(api.readSellers("Terreno").join(",") === "Terreno", "Terreno filter normalizes legacy role spelling");
  rows[3][4] = "Terreno";
  assert(login("terreno", "terrain-test").record.rol === "Externos", "Legacy Terreno users log in with the Externos role");
  const externalSellers = adminPost({ action: "obtenerVendedores", rolVendedor: "Externos" });
  assert(externalSellers.success && externalSellers.record.rolVendedor === "Externos" && externalSellers.results.join(",") === "Terreno", "Externos filter includes legacy users");
  assert(!adminPost({ action: "obtenerVendedores", rolVendedor: "invalid" }).success, "Invalid role filter does not expose unfiltered sellers");
  const responseHtml = api.doPost({ parameter: { action: "listarUsuarios" } }).html;
  const responseScript = responseHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
  const recipients = [];
  const outer = { postMessage: data => recipients.push(["preview", data.type]) };
  outer.parent = outer;
  const app = { parent: outer, postMessage: data => recipients.push(["app", data.type]) };
  const wrapper = { parent: app, postMessage: data => recipients.push(["google", data.type]) };
  new Function("window", responseScript)({ parent: wrapper });
  assert(recipients.some(entry => entry[0] === "app" && entry[1] === "auth-required"), "Response reaches app inside an embedded preview");
  assert(recipients.length === 3, "Response traverses nested frames and stops at top window");
  recipients.length = 0;
  app.parent = app;
  new Function("window", responseScript)({ parent: app });
  assert(recipients.length === 1 && recipients[0][0] === "app", "Response still works in standalone browser");
  assert(login("admin", "wrong").success === false, "Incorrect credentials rejected");
  for (const token of [building, terrain]) {
    for (const action of ["listarUsuarios", "crearUsuario", "actualizarUsuario", "eliminarUsuario"]) {
      const before = writes;
      assert(post({ action, sessionToken: token, usuario: "injected", clave: "x", rol: "Supervisor" }).type === "auth-forbidden" && writes === before,
        "Unauthorized admin action blocked: " + action);
    }
  }
  assert(post({ action: "crearUsuario", usuario: "injected", clave: "x", rol: "Supervisor" }).type === "auth-required", "Anonymous creation blocked");
  const listed = adminPost({ action: "listarUsuarios" });
  assert(listed.success && listed.results.length === 3, "Gerencia can list users");
  assert(listed.results.every(user => user.fechaAlta === ""), "Legacy users have no invented registration date");
  assert(adminPost({ action: "listarUsuarios", estado: "inactivos" }).results.length === 0,
    "Inactive list starts empty when no user has been deactivated");
  assert(!JSON.stringify(listed).includes("admin-test") && !JSON.stringify(listed).includes("old-test") && !Object.hasOwn(listed.results[0], "clave"), "List never exposes passwords");
  assert(adminPost({ action: "crearUsuario", usuario: "nUeVo", clave: "00123", rol: "Terreno", vendedor: "  péREZ   góMEZ, jUAN  cARLOS  " }).success, "Gerencia creates user");
  assert(rows[4][2] === "NUEVO" && rows[4][0] === "Pérez Gómez, Juan Carlos", "Username saved uppercase and every surname and given name starts uppercase");
  assert(login("nuevo", "00123").record.usuario === "NUEVO", "Mixed case login resolves to stored username");
  const createdColumn = rows[0].indexOf("Fecha Alta");
  const createdDate = rows[4][createdColumn];
  assert(createdColumn === (existingDateColumns ? 6 : 7) && createdDate instanceof Date && Number.isFinite(createdDate.getTime()), "Creation uses registration column and saves native date");
  assert(rows[0].filter(header => header.toLowerCase() === "fecha alta").length === 1, "Existing Fecha Alta column is reused without duplicates");
  assert(adminPost({ action: "listarUsuarios" }).results.find(user => user.usuario === "NUEVO").fechaAlta === createdDate.toISOString(), "List returns stored registration date");
  assert(adminPost({ action: "actualizarUsuario", usuario: "NUEVO", rol: "Terreno" }).success && rows[4][createdColumn] === createdDate,
    "Editing preserves original registration date");
  assert(login("NUEVO", "00123").success && rows[4][0] === "Pérez Gómez, Juan Carlos", "New credentials preserve leading zeros and formatted seller name");
  let before = writes;
  assert(!adminPost({ action: "crearUsuario", usuario: "NUEVO", clave: "other", rol: "Supervisor" }).success && writes === before, "Duplicate user rejected without writes");
  assert(!adminPost({ action: "crearUsuario", usuario: "  NUEVO  ", clave: "other", rol: "Supervisor" }).success && writes === before,
    "Duplicate user rejected regardless of case and surrounding spaces without writes");
  assert(!adminPost({ action: "crearUsuario", usuario: "invalid", clave: "x", rol: "Unknown" }).success, "Unknown role rejected");
  assert(!adminPost({ action: "crearUsuario", usuario: "invalid", clave: "x", rol: "__proto__" }).success, "Prototype property cannot be used as a role");
  assert(!adminPost({ action: "crearUsuario", usuario: "invalid", clave: "", rol: "Terreno" }).success, "New user requires password");
  ["usuario123", "dos palabras", "=literal-user", "abcdefghijklmnop", "Ángel", "josé", "María", "Rocío", "Ramón", "Raúl", "juan\u0301"].forEach(function (usuario) {
    const previousWrites = writes;
    assert(!adminPost({ action: "crearUsuario", usuario, clave: "test", rol: "Terreno" }).success && writes === previousWrites,
      "Invalid username rejected without writes: " + usuario);
  });
  assert(adminPost({ action: "crearUsuario", usuario: "Añbcdefghijklmn", clave: "'=00123", rol: "Terreno" }).success &&
    login("Añbcdefghijklmn", "'=00123").success, "Letters including ñ accepted with literal password");
  assert(!adminPost({ action: "actualizarUsuario", usuario: "missing", rol: "Terreno" }).success, "Unknown target rejected");
  before = writes;
  assert(!adminPost({ action: "actualizarUsuario", usuario: "admin", rol: "Supervisor" }).success && writes === before, "Last user administrator cannot be reassigned to Supervisor");
  assert(!adminPost({ action: "eliminarUsuario", usuario: "admin" }).success && writes === before, "Last user administrator cannot be deleted");
  assert(!post({ action: "eliminarUsuario", usuario: "NUEVO" }).success && writes === before, "Anonymous deletion blocked");
  assert(!adminPost({ action: "eliminarUsuario", usuario: "missing" }).success && writes === before, "Unknown deletion target rejected without writes");
  assert(adminPost({ action: "actualizarUsuario", usuario: "edificio", rol: "Edificios", clave: "" }).success && rows[2][3] === "old-test", "Blank edit password preserves existing password");
  assert(api.getAuthSession(building) !== null, "No-op edit keeps current session");
  assert(!adminPost({ action: "actualizarUsuario", usuario: "edificio", rol: "Terreno", rolAnterior: "Supervisor" }).success, "Stale role edit rejected");
  assert(adminPost({ action: "actualizarUsuario", usuario: "edificio", rol: "Terreno", rolAnterior: "Edificios" }).success, "Role update saved");
  assert(api.getAuthSession(building) === null && rows[2][5] === "=KEEP()", "Role change revokes old session and preserves other cells");
  const changedSession = login("edificio", "old-test").record;
  assert(changedSession.rol === "Externos", "Next login gets updated role");
  assert(adminPost({ action: "actualizarUsuario", usuario: "edificio", rol: "Terreno", clave: "00099" }).success, "New password saved");
  assert(api.getAuthSession(changedSession.token) === null, "Password change revokes existing sessions");
  assert(!login("edificio", "old-test").success && login("edificio", "00099").success, "Old password rejected and replacement accepted");
  assert(post({ action: "consulta", sessionToken: terrain }).type === "auth-forbidden", "Terreno cannot write building records");
  assert(adminPost({ action: "crearUsuario", usuario: "ADMINDOS", clave: "second-admin", rol: "Backoffice" }).success, "Additional user administrator can be created");
  assert(adminPost({ action: "listarUsuarios" }).results.find(user => user.usuario === "ADMINDOS").ultimoInicioSesion === "",
    "New users have no last login before their first successful login");
  const deletedSession = login("NUEVO", "00123").record.token;
  const lastLoginBeforeDelete = rows[4][lastLoginColumn];
  const rowCountBeforeDelete = rows.length;
  assert(adminPost({ action: "eliminarUsuario", usuario: "NUEVO" }).success, "Gerencia can delete user");
  assert(!login("NUEVO", "00123").success && !api.getAuthSession(deletedSession), "Deactivation blocks login and revokes active sessions");
  assert(rows[4][lastLoginColumn] === lastLoginBeforeDelete,
    "Deactivation and rejected inactive login preserve the historical last login");
  const removedColumn = rows[0].indexOf("Fecha Baja");
  assert(rows.length === rowCountBeforeDelete && rows[4][removedColumn] instanceof Date && rows[4][createdColumn] === createdDate && rows[4][3] === "00123",
    "Deactivation preserves original row and registration date and records Fecha Baja");
  assert(rows[0].filter(header => header.toLowerCase() === "fecha baja").length === 1, "Existing Fecha Baja column is reused without duplicates");
  assert(!adminPost({ action: "listarUsuarios" }).results.some(user => user.usuario === "NUEVO") && !api.readSellers().includes("NUEVO"),
    "Inactive users are excluded from user and seller lists");
  const inactiveUsers = adminPost({ action: "listarUsuarios", estado: "inactivos" }).results;
  assert(inactiveUsers.length === 1 && inactiveUsers[0].usuario === "NUEVO" && inactiveUsers[0].fechaBaja === rows[4][removedColumn].toISOString(),
    "Inactive list includes deactivated user and stored departure date");
  assert(inactiveUsers[0].ultimoInicioSesion === lastLoginBeforeDelete.toISOString(),
    "Inactive list includes the historical last login");
  assert(!Object.hasOwn(inactiveUsers[0], "clave") && !JSON.stringify(inactiveUsers).includes("00123"), "Inactive list never exposes passwords");
  assert(adminPost({ action: "listarUsuarios", estado: "activos" }).results.every(user => !user.fechaBaja),
    "Explicit active list excludes deactivated users");
  before = writes;
  assert(!adminPost({ action: "actualizarUsuario", usuario: "NUEVO", rol: "Supervisor" }).success &&
    !adminPost({ action: "eliminarUsuario", usuario: "NUEVO" }).success && writes === before,
    "Inactive user cannot be edited or deactivated twice");
  before = writes;
  assert(!adminPost({ action: "crearUsuario", usuario: "NUEVO", clave: "replacement", rol: "Terreno" }).success &&
    writes === before && !api.getAuthSession(deletedSession), "Inactive username cannot be reused or restore old sessions");
  assert(adminPost({ action: "crearUsuario", usuario: "ADMINTRES", clave: "third-admin", rol: "Gerencia" }).success, "User administrator for self-deletion test created");
  const admin3 = login("ADMINTRES", "third-admin").record.token;
  const selfDelete = post({ action: "eliminarUsuario", usuario: "ADMINTRES", sessionToken: admin3 });
  assert(selfDelete.success && selfDelete.record.sessionInvalidated && !api.getAuthSession(admin3), "Self deletion invalidates own session");
  const selfEdit = adminPost({ action: "actualizarUsuario", usuario: "admin", rol: "Terreno", rolAnterior: "Gerencia" });
  assert(selfEdit.success && selfEdit.record.sessionInvalidated && !api.getAuthSession(admin), "Self role change revokes own session");
  const admin2Token = login("ADMINDOS", "second-admin").record.token;
  assert(post({ action: "crearUsuario", usuario: "SUPPRUEBA", clave: "supervisor-test", rol: "Supervisor", sessionToken: admin2Token }).success,
    "Backoffice can create a Supervisor");
  const supervisor = login("SUPPRUEBA", "supervisor-test").record.token;
  assert(api.hasBuildingRole(supervisor), "Supervisor keeps building access");
  for (const action of ["listarUsuarios", "crearUsuario", "actualizarUsuario", "eliminarUsuario"]) {
    const writesBefore = writes;
    assert(post({ action, sessionToken: supervisor, usuario: "edificio", rol: "Full", clave: "test" }).type === "auth-forbidden" &&
      writes === writesBefore, "Supervisor cannot administer users: " + action);
  }
  assert(!post({ action: "eliminarUsuario", usuario: "ADMINDOS", sessionToken: admin2Token }).success,
    "An active Supervisor does not allow deleting the last active user administrator");
  assert(adminPost({ action: "listarUsuarios" }).type === "auth-required", "Demoted user administrator cannot reuse old session");
  assert(post({ action: "crearUsuario", usuario: "VENDEDORFULL", vendedor: "Vendedor Full", clave: "role-test", rol: "Full", sessionToken: admin2Token }).success,
    "Backoffice can create a Full user");
  const fullSession = login("VENDEDORFULL", "role-test").record;
  assert(fullSession.rol === "Full" && fullSession.nombre === "Vendedor Full" && api.hasBuildingRole(fullSession.token),
    "Full login preserves the seller name and permits building operations");
  assert(post({ action: "listarUsuarios", sessionToken: fullSession.token }).type === "auth-forbidden",
    "Full cannot administer users");
  for (const rolVendedor of ["Edificios", "Externos"]) {
    assert(post({ action: "obtenerVendedores", rolVendedor, sessionToken: admin2Token }).results.includes("Vendedor Full"),
      "Full appears among the sellers for " + rolVendedor);
  }
  assert(post({ action: "actualizarUsuario", usuario: "edificio", rol: "Full", rolAnterior: "Externos", sessionToken: admin2Token }).success,
    "Backoffice can assign Full to an existing user");
  assert(post({ action: "actualizarUsuario", usuario: "edificio", rol: "Externos", rolAnterior: "Full", sessionToken: admin2Token }).success,
    "Backoffice can change the role back from Full");
  for (const role of ["Gerencia", "Backoffice"]) {
    const usuario = role.toUpperCase();
    assert(post({ action: "crearUsuario", usuario, clave: "role-test", rol: role.toLowerCase(), sessionToken: admin2Token }).success,
      role + " can be selected when creating a user");
    const session = login(usuario, "role-test").record;
    assert(session.rol === role, role + " is preserved in the login session");
    assert(post({ action: "listarUsuarios", sessionToken: session.token }).success, role + " can administer users");
    assert(api.hasBuildingRole(session.token),
      role + " can access building operations");
    assert(post({ action: "actualizarUsuario", usuario: "edificio", rol: role, sessionToken: session.token }).success,
      role + " can edit user roles");
    assert(post({ action: "actualizarUsuario", usuario: "edificio", rol: "Edificios", sessionToken: session.token }).success,
      role + " can restore a user role");
    assert(post({ action: "eliminarUsuario", usuario, sessionToken: session.token }).success,
      role + " can deactivate users");
  }
  const sessions = Array.from({ length: 30 }, (_, index) => {
    const usuario = "CUENTA" + String.fromCharCode(65 + Math.floor(index / 26), 65 + index % 26);
    assert(post({ action: "crearUsuario", usuario, clave: "session-test", rol: "Gerencia", sessionToken: admin2Token }).success, "Create synthetic concurrent user " + usuario);
    return login(usuario, "session-test").record.token;
  });
  assert(new Set(sessions).size === 30 && sessions.every(token => api.getAuthSession(token)), "Thirty independent sessions remain active together");
  lockUnavailable = true;
  const grouped = sessions.map(sessionToken => post({ action: "listarUsuarios", estado: "todos", sessionToken }));
  assert(grouped.every(response => response.success && response.record.grupos.activos.length >= 30 &&
    response.record.grupos.inactivos.some(user => user.usuario === "NUEVO")), "Thirty session requests can read both groups without waiting for the write lock");
  assert(grouped.every(response => response.record.grupos.activos.every(user => !Object.hasOwn(user, "clave"))), "Combined listing does not disclose passwords");
  assert(!post({ action: "crearUsuario", usuario: "BLOQUEADO", clave: "session-test", rol: "Edificios", sessionToken: admin2Token }).success, "Writes still require the lock");
  return passed;
}

if (typeof require === "function" && typeof module !== "undefined" && require.main === module) {
  const fs = require("node:fs");
  const path = require("node:path");
  const source = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8");
  const results = runAuthTests(source).concat(runAuthTests(source, true));
  console.log(results.length + " checks passed.");
}
