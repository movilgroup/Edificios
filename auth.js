(function () {
  "use strict";
  const desktopTypography = document.createElement("style");
  desktopTypography.textContent = `
    [data-menu-icon] { gap: .55em; }
    .menu-option-icon { width: 1.2em; height: 1.2em; flex-shrink: 0; }
    @media (min-width: 1024px) {
      :root { --desktop-font-reduction: 2px; }
      body { font-size: calc(16px - var(--desktop-font-reduction)); }
    }
  `;
  document.head.appendChild(desktopTypography);
  const key = "edificio-session-v1";
  let expirationTimer;
  const endpoint = "https://script.google.com/macros/s/AKfycbzPBM56HlmMzZ0eGJYoc0zoKjklXHmgBqKCdCvIq39lwYLv0Mg4usNNp3R-TVqKoEsyig/exec";
  const isLogin = /(?:^|\/)Login\.html$/i.test(window.location.pathname);
  const menuIcons = {
    comercial: "<rect x='3' y='7' width='18' height='14' rx='2'/><path d='M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M7 16l4-4 3 3 3-4M14 11h3v3'/>",
    buscar: "<circle cx='10.5' cy='10.5' r='6.5'/><path d='m15.5 15.5 5 5'/>",
    nuevo: "<path d='M11 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-5'/><path d='M17 2v10M12 7h10' stroke-width='3' />",
    edificios: "<rect x='4' y='3' width='16' height='18' rx='2'/><path d='M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1'/>",
    externos: "<path d='m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8'/>",
    auditoria: "<rect x='5' y='4' width='14' height='17' rx='2'/><path d='M9 4V2h6v2m-6 8 2 2 4-4m-6 7h6'/>",
    usuarios: "<circle cx='12' cy='7' r='4'/><path d='M5 21v-2a7 7 0 0 1 14 0v2'/>"
  };

  function createMenuIcon(name, className) {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.classList.add(className);
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "1.8");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    icon.innerHTML = menuIcons[name];
    return icon;
  }

  function session() {
    try {
      const value = JSON.parse(sessionStorage.getItem(key));
      return value && value.token && typeof value.rol === "string" && value.expiresAt > Date.now() ? value : null;
    } catch (_) { return null; }
  }

  function requireLogin() {
    window.clearTimeout(expirationTimer);
    sessionStorage.removeItem(key);
    window.location.replace("Login.html");
  }

  function scheduleExpiration() {
    window.clearTimeout(expirationTimer);
    const current = session();
    if (current && !isLogin) {
      expirationTimer = window.setTimeout(requireLogin, current.expiresAt - Date.now());
    }
  }

  function hasRole(role) {
    const current = session();
    if (!current) return false;
    const normalize = function (value) {
      const name = value.trim().toLowerCase();
      if (["gerencia", "backoffice"].includes(name)) return "supervisor";
      return ["terrero", "terreno"].includes(name) ? "externos" : name;
    };
    const requiredRole = normalize(role);
    if (requiredRole === "administrarusuarios") {
      return ["gerencia", "backoffice"].includes(current.rol.trim().toLowerCase());
    }
    const assignedRole = normalize(current.rol);
    const permissions = {
      edificios: ["edificios"],
      externos: ["externos"],
      full: ["full", "edificios", "externos"],
      supervisor: ["supervisor", "edificios", "externos"]
    };
    return Array.isArray(permissions[assignedRole]) && permissions[assignedRole].includes(requiredRole);
  }

  function guardPage() {
    if (isLogin) return;
    if (!session()) {
      document.documentElement.style.visibility = "hidden";
      requireLogin();
      return;
    }
    scheduleExpiration();
    if (/(?:^|\/)(Consulta|EdificioNuevo)\.html$/i.test(window.location.pathname) && !hasRole("Edificios")) {
      document.documentElement.style.visibility = "hidden";
      window.location.replace("index.html");
    }
    if ((/(?:^|\/)(Terrero|Terreno|Externos|Relevamientos|ConsultaTerreno|AccionesComerciales)\.html$/i.test(window.location.pathname) && !hasRole("Externos")) ||
        (/(?:^|\/)(Dashboard|Auditoria)\.html$/i.test(window.location.pathname) && !hasRole("Supervisor")) ||
        (/(?:^|\/)Usuarios\.html$/i.test(window.location.pathname) && !hasRole("AdministrarUsuarios"))) {
      document.documentElement.style.visibility = "hidden";
      window.location.replace("index.html");
    }
  }

  function fromFrame(event, frame) {
    if (!/^https:\/\/(script\.google\.com|[a-z0-9-]+\.googleusercontent\.com)$/.test(event.origin)) return false;
    try {
      let source = event.source;
      while (source && source !== frame.contentWindow) {
        const parent = source.parent;
        if (parent === source) return false;
        source = parent;
      }
      return Boolean(source && source === frame.contentWindow);
    } catch (_) { return false; }
  }

  window.edificioAuth = {
    endpoint: endpoint,
    session: session,
    hasRole: hasRole,
    requireLogin: requireLogin,
    fromFrame: fromFrame,
    showRegistrationId: function (message) {
      const element = document.getElementById("registration-success-id");
      const match = typeof message === "string" && /\bID(?: asignado)?:\s*(\d+)\.?\s*$/i.exec(message);
      element.textContent = match ? "ID: " + match[1] : "";
      element.hidden = !match;
    },
    save: function (value) {
      sessionStorage.setItem(key, JSON.stringify(value));
      scheduleExpiration();
    },
    authorizeForm: function (form) {
      const current = session();
      if (!current) { requireLogin(); return false; }
      let input = form.querySelector('input[name="sessionToken"]');
      if (!input) {
        input = document.createElement("input");
        input.type = "hidden";
        input.name = "sessionToken";
        form.appendChild(input);
      }
      input.value = current.token;
      form.method = "post";
      return true;
    },
    logout: function () {
      const form = document.createElement("form");
      const frame = document.createElement("iframe");
      frame.name = "logout-response";
      frame.hidden = true;
      document.body.appendChild(frame);
      form.action = endpoint;
      form.target = frame.name;
      form.hidden = true;
      const action = document.createElement("input");
      action.name = "action";
      action.value = "logout";
      form.appendChild(action);
      document.body.appendChild(form);
      if (!this.authorizeForm(form)) return;
      window.addEventListener("message", function (event) {
        if (fromFrame(event, frame) && event.data && event.data.type === "auth-logout") requireLogin();
      });
      sessionStorage.removeItem(key);
      form.submit();
      window.setTimeout(requireLogin, 3000);
    }
  };

  guardPage();
  window.edificioAuth.addTitleIcon = function (name) {
    const title = document.querySelector("main h1");
    if (!title || !menuIcons[name] || title.querySelector(".page-title-icon")) return;
    const icon = createMenuIcon(name, "page-title-icon");
    icon.style.cssText = "display:inline-block;width:1.1em;height:1.1em;vertical-align:-.18em;margin-right:.4em";
    title.prepend(icon);
  };
  window.addEventListener("pageshow", guardPage);
  window.addEventListener("focus", guardPage);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") guardPage();
  });
  document.addEventListener("DOMContentLoaded", function () {
    const current = session();
    const pageName = window.location.pathname.split("/").pop().toLowerCase();
    const titleIcon = pageName === "auditoria.html" ? "auditoria"
      : pageName === "usuarios.html" ? "usuarios"
      : ["consulta.html", "edificionuevo.html"].includes(pageName) ? "edificios"
      : pageName === "accionescomerciales.html" ? "comercial"
      : ["relevamientos.html", "consultaterreno.html"].includes(pageName) ? "externos" : "";
    if (!isLogin && current) window.edificioAuth.addTitleIcon(titleIcon);
    if (!isLogin && current) {
      document.body.classList.add("desktop-page");
      const footerStyle = document.createElement("style");
      footerStyle.textContent = `
          body.desktop-page { box-sizing: border-box; display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; }
          body.desktop-page > main { display: flex; flex-direction: column; flex: 1 0 auto; width: 100%; min-height: 0; margin: 0 auto; }
          body.desktop-page > main > footer { flex-shrink: 0; margin-top: auto; padding-top: 28px; width: 100%; }
          body.desktop-page > footer { flex-shrink: 0; margin-top: auto; }
      `;
      document.head.appendChild(footerStyle);
    }
    if (!isLogin && current && (hasRole("Supervisor") || hasRole("Edificios") || hasRole("Externos"))) {
      const isSupervisor = hasRole("Supervisor");
      const hasBothModules = hasRole("Edificios") && hasRole("Externos");
      const style = document.createElement("style");
      style.textContent = `
        #supervisor-sidebar, #supervisor-session, #supervisor-session .profile-role { display: none; }
        #supervisor-menu-toggle { display: none; }
        #supervisor-menu-panel { display: flex; flex-direction: column; flex: 1; gap: 12px; }
        @media (max-width: 1023px) {
          body:is(.has-supervisor-sidebar, .has-mobile-menu) { display: flex; flex-direction: column; }
          body:is(.has-supervisor-sidebar, .has-mobile-menu) main .logo,
          body:is(.has-supervisor-sidebar, .has-mobile-menu) main .session-user-name,
          body:is(.has-supervisor-sidebar, .has-mobile-menu) main .session-actions { display: none; }
          #supervisor-sidebar { order: -2; display: flex; flex-direction: row; align-items: center; flex-wrap: wrap; gap: 12px; box-sizing: border-box; width: 100%; padding: 16px; background: #1b1b1b; border-bottom: 1px solid #3c3c3c; }
          #supervisor-sidebar .sidebar-logo { width: 80px; height: auto; margin: 0 auto 0 0; }
          #supervisor-menu-toggle { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; padding: 10px; border: 1px solid #666; border-radius: 8px; background: #292929; color: #fff; cursor: pointer; }
          #supervisor-menu-toggle svg { width: 24px; height: 24px; }
          #supervisor-menu-panel { display: none; flex: 0 0 100%; min-width: 0; }
          #supervisor-sidebar.is-menu-open #supervisor-menu-panel { display: flex; }
          #supervisor-sidebar nav { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
          #supervisor-sidebar nav a { display: flex; align-items: center; justify-content: center; gap: 8px; min-width: 0; min-height: 48px; padding: 10px 8px; border-radius: 10px; background: #292929; color: #eee; font: 14px Arial, sans-serif; line-height: 1.3; text-align: center; text-decoration: none; }
          #supervisor-sidebar nav a[aria-current="page"] { background: #d72d32; color: #fff; }
          #supervisor-sidebar .sidebar-icon { width: 20px; height: 20px; flex-shrink: 0; }
          #supervisor-sidebar .sidebar-logout { min-height: 44px; padding: 10px; border: 1px solid #777; border-radius: 8px; background: #333; color: #fff; font: 14px Arial, sans-serif; cursor: pointer; }
          #supervisor-sidebar .sidebar-logout:disabled { opacity: .55; cursor: wait; }
          #supervisor-sidebar a:focus-visible, #supervisor-sidebar button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
          #supervisor-session { order: -1; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 16px 16px 0; text-align: center; font-family: Arial, sans-serif; }
          #supervisor-session p { margin: 0; line-height: 1.4; overflow-wrap: anywhere; }
          #supervisor-session .profile-name { color: #ef4444; font-size: 15px; font-weight: 600; }
        }
        @media (min-width: 1024px) {
          body.has-supervisor-sidebar { padding-left: 252px; padding-top: 148px; }
          body.has-supervisor-sidebar main .logo,
          body:is(.has-supervisor-sidebar, .has-mobile-menu) main .session-user-name,
          body.has-supervisor-sidebar main .session-actions { display: none; }
          body.has-supervisor-sidebar #supervisor-sidebar { box-sizing: border-box; display: flex; flex-direction: column; position: fixed; inset: 0 auto 0 0; width: 252px; padding: 32px 18px; background: #1b1b1b; border-right: 1px solid #3c3c3c; z-index: 100; overflow-y: auto; }
          #supervisor-sidebar .sidebar-logo { display: block; width: 120px; height: auto; margin: 0 auto 24px; }
          #supervisor-sidebar nav { display: grid; gap: 10px; width: 100%; }
          #supervisor-sidebar nav a { box-sizing: border-box; display: flex; align-items: center; justify-content: flex-start; min-height: 50px; padding: 12px 16px; border-radius: 10px; background: transparent; color: #eee; font: calc(16px - var(--desktop-font-reduction, 0px)) Arial, sans-serif; text-decoration: none; text-align: left; }
          #supervisor-sidebar nav a:hover { background: #333; }
          #supervisor-sidebar nav a[aria-current="page"] { background: #d72d32; color: #fff; }
          #supervisor-sidebar nav a:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
          #supervisor-sidebar nav a { gap: 10px; }
          #supervisor-sidebar .sidebar-icon { width: 20px; height: 20px; flex-shrink: 0; }
          #supervisor-session { box-sizing: border-box; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; position: absolute; top: 24px; right: 32px; max-width: min(320px, 24vw); text-align: right; font-family: Arial, sans-serif; }
          #supervisor-session p { margin: 0; line-height: 1.4; overflow-wrap: anywhere; }
          #supervisor-session .profile-name { color: #ef4444; font-size: calc(17px - var(--desktop-font-reduction, 0px)); font-weight: 600; }
          #supervisor-session .profile-role { display: block; color: #ddd; font-size: calc(15px - var(--desktop-font-reduction, 0px)); }
          #supervisor-sidebar .sidebar-logout { flex-shrink: 0; margin-top: auto; min-height: 44px; width: 100%; padding: 8px 14px; border: 1px solid #777; border-radius: 8px; background: #333; color: #fff; font: calc(14px - var(--desktop-font-reduction, 0px)) Arial, sans-serif; cursor: pointer; }
          #supervisor-sidebar .sidebar-logout:hover { background: #444; }
          #supervisor-sidebar .sidebar-logout:disabled { opacity: .55; cursor: wait; }
          #supervisor-sidebar .sidebar-logout:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
        }
      `;
      document.head.appendChild(style);
      const sidebar = document.createElement("aside");
      sidebar.id = "supervisor-sidebar";
      const sidebarLogo = document.createElement("img");
      sidebarLogo.className = "sidebar-logo";
      sidebarLogo.src = "https://i.postimg.cc/prB8Q5s6/logo-claro.png";
      sidebarLogo.alt = "Claro";
      const nav = document.createElement("nav");
      nav.setAttribute("aria-label", "Menú de " + (isSupervisor ? "Supervisor" : hasBothModules ? "Full" : hasRole("Edificios") ? "Edificios" : "Externos"));
      const page = window.location.pathname.split("/").pop().toLowerCase();
      const requestedModule = new URLSearchParams(window.location.search).get("modulo");
      const module = ["terreno", "terrero"].includes(requestedModule) ? "externos" : requestedModule;
      const active = page === "usuarios.html" ? "usuarios"
        : ["consulta.html", "edificionuevo.html", "auditoria.html"].includes(page) ? "edificios"
        : ["relevamientos.html", "consultaterreno.html", "accionescomerciales.html"].includes(page) ? "externos"
        : ["edificios", "externos"].includes(module) ? module : "inicio";
      const navigationItems = hasBothModules ? [
        ["inicio", "Inicio", "index.html"],
        ["edificios", "Edificios", "index.html?modulo=edificios"],
        ["externos", "Externos", "index.html?modulo=externos"]
      ] : hasRole("Edificios") ? [
        ["inicio", "Inicio", "index.html"],
        ["buscar", "Consulta / Visita", "Consulta.html"],
        ["nuevo", "Edificio Nuevo", "EdificioNuevo.html"]
      ] : [
        ["inicio", "Inicio", "index.html"],
        ["buscar", "Consulta", "ConsultaTerreno.html"],
        ["nuevo", "Relevamiento", "Relevamientos.html"],
        ["comercial", "Desembarco", "AccionesComerciales.html"]
      ];
      if (hasRole("AdministrarUsuarios")) navigationItems.push(["usuarios", "Administrar usuarios", "Usuarios.html"]);
      navigationItems.forEach(function (item) {
        const link = document.createElement("a");
        link.href = item[2];
        link.textContent = item[1];
        if (menuIcons[item[0]]) link.prepend(createMenuIcon(item[0], "sidebar-icon"));
        if (hasBothModules ? active === item[0] : page === item[2].toLowerCase() ||
            (item[0] === "inicio" && (!page || page === "index.html"))) link.setAttribute("aria-current", "page");
        nav.appendChild(link);
      });
      const menuToggle = document.createElement("button");
      menuToggle.id = "supervisor-menu-toggle";
      menuToggle.type = "button";
      menuToggle.setAttribute("aria-controls", "supervisor-menu-panel");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menú");
      menuToggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
      const menuPanel = document.createElement("div");
      menuPanel.id = "supervisor-menu-panel";
      menuPanel.appendChild(nav);
      sidebar.append(sidebarLogo, menuToggle, menuPanel);
      const mobileMenu = window.matchMedia("(max-width: 1023px)");
      function setMenuOpen(open) {
        const expanded = Boolean(open && mobileMenu.matches);
        sidebar.classList.toggle("is-menu-open", expanded);
        menuToggle.setAttribute("aria-expanded", String(expanded));
        menuToggle.setAttribute("aria-label", expanded ? "Cerrar menú" : "Abrir menú");
        menuToggle.querySelector("path").setAttribute("d", expanded ? "m6 6 12 12M6 18 18 6" : "M4 6h16M4 12h16M4 18h16");
      }
      menuToggle.addEventListener("click", function () {
        setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
          setMenuOpen(false);
          menuToggle.focus();
        }
      });
      document.addEventListener("click", function (event) {
        if (!sidebar.contains(event.target)) setMenuOpen(false);
      });
      nav.addEventListener("click", function (event) {
        if (event.target.closest("a")) setMenuOpen(false);
      });
      mobileMenu.addEventListener("change", function () { setMenuOpen(false); });
      document.body.prepend(sidebar);
      const profile = document.createElement("div");
      profile.id = "supervisor-session";
      profile.setAttribute("role", "group");
      profile.setAttribute("aria-label", "Sesión actual");
      const profileName = document.createElement("p");
      profileName.className = "profile-name";
      profileName.textContent = current.nombre || current.usuario;
      const profileRole = document.createElement("p");
      profileRole.className = "profile-role";
      profileRole.textContent = current.rol.trim();
      const logout = document.createElement("button");
      logout.className = "sidebar-logout";
      logout.type = "button";
      logout.textContent = "Cerrar sesión";
      logout.addEventListener("click", function () {
        logout.disabled = true;
        window.edificioAuth.logout();
      });
      profile.append(profileName, profileRole);
      menuPanel.appendChild(logout);
      document.body.prepend(profile);
      document.body.classList.add(isSupervisor ? "has-supervisor-sidebar" : "has-mobile-menu");
    }
    const logo = document.querySelector("main .logo");
    if (!isLogin && current && logo) {
      const name = document.createElement("p");
      name.className = "session-user-name";
      name.style.cssText = "color:#ef4444;font-size:calc(17px - var(--desktop-font-reduction, 0px));font-weight:600;line-height:1.4;margin:-8px 0 22px;text-align:center;width:100%;overflow-wrap:anywhere";
      name.textContent = current.nombre || current.usuario;
      logo.insertAdjacentElement("afterend", name);
    }
    const options = document.querySelectorAll("[data-required-role]");
    options.forEach(function (option) {
      option.hidden = !hasRole(option.dataset.requiredRole);
      if (option.hidden) option.remove();
    });
    document.querySelectorAll("[data-menu-icon]").forEach(function (option) {
      if (menuIcons[option.dataset.menuIcon]) {
        option.prepend(createMenuIcon(option.dataset.menuIcon, "menu-option-icon"));
      }
    });
    const empty = document.getElementById("no-role-options");
    if (empty) empty.hidden = Array.from(options).some(function (option) { return !option.hidden; });
  });
  window.addEventListener("message", function (event) {
    if (!event.data || !["auth-required", "auth-forbidden"].includes(event.data.type)) return;
    if (Array.from(document.querySelectorAll("iframe")).some(function (frame) {
      return fromFrame(event, frame);
    })) {
      if (event.data.type === "auth-required") requireLogin();
      else window.location.replace("index.html");
    }
  });
})();
