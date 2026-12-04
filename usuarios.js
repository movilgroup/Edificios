(function () {
  "use strict";
  if (!edificioAuth.hasRole("Supervisor")) return;
  const createForm = document.getElementById("create-user-form");
  const usernameInput = createForm.elements.usuario;
  const usernameError = document.getElementById("new-usuario-error");
  function roleLabel(value) {
    return /^(terreno|terrero)$/i.test(String(value || "").trim()) ? "Externos" : value;
  }
  function formatPersonName(value) {
    return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("es").replace(/(^|[\s,'’-])(\p{L})/gu, function (_, separator, letter) {
      return separator + letter.toLocaleUpperCase("es");
    });
  }
  function setUsernameError(message) {
    usernameError.textContent = message;
    usernameError.hidden = !message;
    usernameInput.setCustomValidity(message);
    if (message) usernameInput.setAttribute("aria-invalid", "true");
    else usernameInput.removeAttribute("aria-invalid");
  }
  function normalizeUsername() {
    const start = usernameInput.selectionStart;
    const end = usernameInput.selectionEnd;
    const direction = usernameInput.selectionDirection;
    const value = usernameInput.value;
    usernameInput.value = value.toUpperCase();
    if (start !== null && end !== null) {
      usernameInput.setSelectionRange(value.slice(0, start).toUpperCase().length, value.slice(0, end).toUpperCase().length, direction);
    }
  }
  usernameInput.addEventListener("input", function () {
    normalizeUsername();
    setUsernameError("");
  });
  usernameInput.addEventListener("change", normalizeUsername);
  window.addEventListener("pageshow", normalizeUsername);
  normalizeUsername();
  createForm.addEventListener("reset", function () {
    setUsernameError("");
    createForm.elements.nombres.setCustomValidity("");
    window.setTimeout(updateRoleColors, 0);
  });
  const editForm = document.getElementById("edit-user-form");
  const editor = document.getElementById("edit-user-dialog");
  const status = document.getElementById("admin-status");
  const results = document.getElementById("user-results");
  const list = document.getElementById("user-list");
  const search = document.getElementById("user-search");
  const refresh = document.getElementById("refresh-users");
  const views = {
    activos: { button: document.getElementById("active-users"), count: document.getElementById("active-count") },
    inactivos: { button: document.getElementById("inactive-users"), count: document.getElementById("inactive-count") }
  };
  const loader = document.getElementById("loader");
  const content = document.querySelector("main");
  const successDialog = document.getElementById("registration-success");
  const deleteDialog = document.getElementById("delete-user-dialog");
  const roleSelects = [createForm.elements.rol, editForm.elements.rol];
  function validateFullName() {
    const fullName = [createForm.elements.apellidos.value.trim(), createForm.elements.nombres.value.trim()].join(", ");
    createForm.elements.nombres.setCustomValidity(fullName.length > 200 ? "El apellido y el nombre juntos no deben superar los 200 caracteres." : "");
  }
  [createForm.elements.apellidos, createForm.elements.nombres].forEach(function (input) {
    input.addEventListener("input", validateFullName);
    input.addEventListener("blur", function () {
      input.value = formatPersonName(input.value);
      validateFullName();
    });
  });
  let deleteTarget = null;
  function updateRoleColors() {
    roleSelects.forEach(function (select) { select.classList.toggle("role-selected", Boolean(select.value)); });
  }
  roleSelects.forEach(function (select) { select.addEventListener("change", updateRoleColors); });
  let usersByState = { activos: null, inactivos: null };
  let busy = false;
  let selectedState = "";

  function setBusy(value, message) {
    busy = value;
    loader.setAttribute("aria-label", message || "Cargando usuarios");
    loader.hidden = !value;
    loader.classList.toggle("is-running", value);
    loader.classList.toggle("is-saving", value);
    content.inert = value;
    const sidebar = document.getElementById("supervisor-sidebar");
    if (sidebar) sidebar.inert = value;
    content.setAttribute("aria-busy", String(value));
    document.getElementById("create-fields").disabled = value;
    document.getElementById("edit-fields").disabled = value;
    refresh.disabled = value;
    Object.values(views).forEach(function (view) { view.button.disabled = value; });
    list.querySelectorAll("button").forEach(function (button) { button.disabled = value; });
  }

  function showStatus(message, error) {
    status.textContent = message;
    status.dataset.error = String(Boolean(error));
  }

  function request(action, values) {
    return new Promise(function (resolve, reject) {
      const frame = document.createElement("iframe");
      frame.name = "users-response-" + Date.now() + "-" + Math.random().toString(36).slice(2);
      frame.title = "Respuesta de administración de usuarios";
      frame.hidden = true;
      document.body.appendChild(frame);
      const form = document.createElement("form");
      form.hidden = true;
      form.action = edificioAuth.endpoint;
      form.target = frame.name;
      Object.entries(Object.assign({}, values, { action: action })).forEach(function (entry) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = entry[0];
        input.value = entry[1];
        form.appendChild(input);
      });
      document.body.appendChild(form);
      let timeout;
      function cleanup() {
        clearTimeout(timeout);
        window.removeEventListener("message", receive);
        form.remove();
        frame.remove();
      }
      function receive(event) {
        if (!edificioAuth.fromFrame(event, frame) || !event.data) return;
        const response = event.data;
        if (!["users-admin", "auth-required", "auth-forbidden"].includes(response.type)) return;
        cleanup();
        if (!response.success) reject(new Error(response.message || "No se pudo completar la operación."));
        else resolve(response);
      }
      window.addEventListener("message", receive);
      timeout = setTimeout(function () {
        cleanup();
        reject(new Error("No llegó respuesta. Actualizá la lista para comprobar si se guardaron los cambios antes de reintentar."));
      }, 45000);
      if (!edificioAuth.authorizeForm(form)) {
        cleanup();
        reject(new Error("Ingresá nuevamente."));
        return;
      }
      form.submit();
      form.querySelectorAll('input[name="clave"]').forEach(function (input) { input.value = ""; });
    });
  }

  function formatUserDate(value) {
    const text = String(value || "");
    if (!text) return "No registrada";
    const localDate = /^(\d{2}\/\d{2}\/\d{4})(?:\s|$)/.exec(text);
    if (localDate) return localDate[1];
    if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
      const date = new Date(text);
      return Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date)
        : "No registrada";
    }
    return text;
  }

  function formatLastLogin(value) {
    const text = String(value || "").trim();
    if (!text) return "Sin registro";
    if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
      const date = new Date(text);
      return Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat("es-AR", {
          timeZone: "America/Argentina/Buenos_Aires", day: "2-digit", month: "2-digit", year: "numeric",
          hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
        }).format(date)
        : "Sin registro";
    }
    return text;
  }

  function render() {
    if (!selectedState) return;
    const showInactive = selectedState === "inactivos";
    list.replaceChildren();
    const query = search.value.trim().toLowerCase();
    const matches = usersByState[selectedState].filter(function (user) {
      return [user.usuario, user.vendedor, roleLabel(user.rol)].join(" ").toLowerCase().includes(query);
    });
    matches.forEach(function (user) {
      const item = document.createElement("li");
      item.className = "user-card";
      const description = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = user.usuario;
      const created = document.createElement("p");
      created.className = "user-created";
      created.textContent = "Fecha de alta: " + formatUserDate(user.fechaAlta);
      const role = document.createElement("p");
      role.textContent = "Rol: " + (roleLabel(user.rol) || "Sin asignar");
      description.append(name, created, role);
      const lastLogin = document.createElement("p");
      lastLogin.className = "user-last-login";
      lastLogin.textContent = "Último inicio de sesión: " + formatLastLogin(user.ultimoInicioSesion);
      description.appendChild(lastLogin);
      if (showInactive) {
        const removed = document.createElement("p");
        removed.className = "user-removed";
        removed.textContent = "Fecha de baja: " + formatUserDate(user.fechaBaja);
        description.appendChild(removed);
      }
      if (user.vendedor && user.vendedor !== user.usuario) {
        const seller = document.createElement("p");
        seller.textContent = user.vendedor;
        description.appendChild(seller);
      }
      if (showInactive) {
        item.appendChild(description);
        list.appendChild(item);
        return;
      }
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "modify-user";
      edit.textContent = "Modificar";
      edit.setAttribute("aria-label", "Modificar " + user.usuario);
      edit.disabled = busy;
      edit.addEventListener("click", function () {
        editForm.reset();
        editForm.elements.usuario.value = user.usuario;
        editForm.elements.rol.value = roleLabel(user.rol);
        editForm.dataset.previousRole = user.rol;
        updateRoleColors();
        editor.showModal();
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-user";
      remove.textContent = "Eliminar";
      remove.setAttribute("aria-label", "Eliminar " + user.usuario);
      remove.disabled = busy;
      remove.addEventListener("click", function () {
        if (busy) return;
        deleteTarget = user.usuario;
        document.getElementById("delete-user-name").textContent = user.usuario;
        deleteDialog.showModal();
        document.getElementById("cancel-delete").focus();
      });
      const actions = document.createElement("div");
      actions.className = "user-actions";
      actions.append(edit, remove);
      item.append(description, actions);
      list.appendChild(item);
    });
    const empty = document.getElementById("empty-users");
    empty.hidden = matches.length > 0;
    empty.textContent = query ? "No se encontraron usuarios con ese filtro."
      : "No hay usuarios " + selectedState + " para mostrar.";
  }

  function updateCounts() {
    Object.entries(views).forEach(function ([state, view]) {
      view.count.textContent = usersByState[state]?.length ?? "—";
    });
  }

  async function loadUsers() {
    const response = await request("listarUsuarios", { estado: "todos" });
    let groups = response.record?.grupos;
    if (!groups) {
      // El despliegue anterior devuelve los activos para cualquier estado distinto de "inactivos".
      const inactive = await request("listarUsuarios", { estado: "inactivos" });
      groups = { activos: response.results, inactivos: inactive.results };
    }
    if (!Object.keys(views).every(function (state) { return Array.isArray(groups[state]); })) {
      throw new Error("No se pudo cargar la lista de usuarios.");
    }
    usersByState = groups;
    updateCounts();
    render();
  }

  function selectUsers(state) {
    if (selectedState !== state) search.value = "";
    selectedState = state;
    Object.entries(views).forEach(function ([key, view]) {
      view.button.setAttribute("aria-pressed", String(key === state));
    });
    results.hidden = false;
    render();
  }

  async function run(work, message, confirmSuccess) {
    if (busy) return;
    setBusy(true, message);
    showStatus("");
    let completed = false;
    let duplicateUsername = false;
    let result;
    try {
      result = await work();
      completed = true;
    }
    catch (error) {
      if (/^Ya existe un usuario con ese nombre/.test(error.message)) {
        setUsernameError("Ya existe un usuario con ese nombre.");
        duplicateUsername = true;
      } else showStatus(error.message, true);
    }
    finally { setBusy(false); }
    if (duplicateUsername) usernameInput.focus();
    if (completed && confirmSuccess) {
      document.getElementById("registration-success-title").textContent = "Registro exitoso";
      if (result && result.sessionInvalidated) {
        successDialog.addEventListener("close", edificioAuth.requireLogin, { once: true });
      }
      successDialog.showModal();
      window.setTimeout(function () { if (successDialog.open) successDialog.close(); }, 2000);
    }
  }

  createForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy || !createForm.reportValidity()) return;
    const values = Object.fromEntries(new FormData(createForm));
    values.vendedor = [formatPersonName(values.apellidos), formatPersonName(values.nombres)].join(", ");
    delete values.apellidos;
    delete values.nombres;
    values.usuario = values.usuario.trim().toUpperCase();
    function isDuplicate(user) {
      return String(user.usuario || "").trim().toLowerCase() === values.usuario.toLowerCase();
    }
    function duplicateExists() {
      return Object.values(usersByState).some(function (users) { return users?.some(isDuplicate); });
    }
    if (duplicateExists()) {
      showStatus("");
      setUsernameError("Ya existe un usuario con ese nombre.");
      usernameInput.focus();
      return;
    }
    run(async function () {
      await loadUsers();
      if (duplicateExists()) {
        throw new Error("Ya existe un usuario con ese nombre, activo o inactivo.");
      }
      const response = await request("crearUsuario", values);
      createForm.reset();
      updateRoleColors();
      if (response.record?.user) {
        usersByState.activos.push(response.record.user);
        updateCounts();
        render();
      }
      try { await loadUsers(); }
      catch (_) { showStatus(response.message + " No se pudo actualizar la lista. Pulsá Actualizar lista.", true); }
    }, "Creando usuario...", true);
  });

  editForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy || !editForm.reportValidity()) return;
    const values = Object.fromEntries(new FormData(editForm));
    values.rolAnterior = editForm.dataset.previousRole;
    editor.close();
    editForm.elements.clave.value = "";
    run(async function () {
      const response = await request("actualizarUsuario", values);
      const record = response.record;
      if (record && record.user) {
        usersByState.activos = usersByState.activos.map(function (user) {
          return user.usuario === values.usuario ? record.user : user;
        });
        render();
      }
      if (record && record.sessionInvalidated) {
        showStatus("Cambios guardados. Ingresá nuevamente con tus datos actualizados.");
        return { sessionInvalidated: true };
      }
      if (!record || !record.user) {
        try { await loadUsers(); }
        catch (_) { showStatus(response.message + " No se pudo actualizar la lista. Pulsá Actualizar lista.", true); }
      }
    }, "Guardando cambios...", true);
  });
  editor.addEventListener("cancel", function (event) { if (busy) event.preventDefault(); });
  document.getElementById("cancel-delete").addEventListener("click", function () { deleteDialog.close(); });
  deleteDialog.addEventListener("close", function () { if (!deleteDialog.open) deleteTarget = null; });
  document.getElementById("delete-user-form").addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy || !deleteTarget) return;
    const usuario = deleteTarget;
    deleteDialog.close();
    run(async function () {
      const response = await request("eliminarUsuario", { usuario: usuario });
      if (response.record && response.record.sessionInvalidated) {
        showStatus("Usuario eliminado. Ingresá nuevamente.");
        return { sessionInvalidated: true };
      }
      usersByState.activos = usersByState.activos.filter(function (user) { return user.usuario !== usuario; });
      render();
      try { await loadUsers(); }
      catch (_) {
        usersByState.inactivos = null;
        updateCounts();
        showStatus("Usuario eliminado. No se pudo actualizar la lista. Pulsá Actualizar lista.", true);
      }
    }, "Eliminando usuario...", true);
  });
  editor.addEventListener("close", function () { editForm.elements.clave.value = ""; });
  document.getElementById("cancel-edit").addEventListener("click", function () { editor.close(); });
  search.addEventListener("input", render);
  refresh.addEventListener("click", function () {
    run(loadUsers, "Cargando usuarios...");
  });
  Object.entries(views).forEach(function ([state, view]) {
    view.button.addEventListener("click", function () {
      if (busy) return;
      if (usersByState[state]) selectUsers(state);
      else run(async function () {
        await loadUsers();
        selectUsers(state);
      }, "Cargando usuarios " + state + "...");
    });
  });
  updateRoleColors();
  run(loadUsers, "Cargando usuarios...");
})();
