const SPREADSHEET_ID = "1HhSGfCj4GYk2plcvaT_GyVToeDVo8k9Z3bH-UM5jiJ0";
const TARGET_SHEET_ID = 0;
const AUDIT_SPREADSHEET_ID = "1tF7Vf-MC9KCiV0KZCpqchxUCm90g6RbAPf6fp0fbv2M";
const TERRAIN_SPREADSHEET_ID = "1oOvlb4NRRQ0pd3bzyKk3_fAhv_8e571a6zWjTscYvBQ";
const COMMERCIAL_SPREADSHEET_ID = "1vfCvK35Iw2qUOrnZGN2a5b56VqjY8goFBdwqCuB6yJU";
const SHEET_NAME = "Ficha";
const SELLERS_SPREADSHEET_ID = "1gmvf8m1c68RnAleHpylar_9MELeLHVAX_VlU40nNAms";
const SELLERS_SHEET_ID = 0;
const EXTERNAL_SUPERVISORS = new Map([
  ["Rojas", "Rojas Gayoso Jorge"],
  ["Carlos", "Caceres Riveros Carlos Ruben"],
  ["Yadira", "Brito Pozo Yadira"]
]);
const BUILDING_SUPERVISOR_ALIASES = new Map([
  ["Rojas", ["Gayoso", "Rojas Gayoso", "Jorge Gayoso", "Jorge Rojas"]],
  ["Carlos", ["Caceres", "Caceres Riveros", "Carlos Caceres", "Carlos Ruben Caceres"]],
  ["Yadira", ["Brito", "Brito Pozo", "Yadira Brito"]]
]);
const FOLLOW_UP_FIELDS = [
  { header: "NOTA DE AUTORIZACIÓN", parameter: "notaAutorizacion" },
  { header: "RELEVAMIENTO TÉCNICA", parameter: "relevamientoTecnica" },
  { header: "INSTALACIÓN DE CAJA", parameter: "instalacionCaja" },
  { header: "PERMISOS ACCIONES", parameter: "permisosAcciones" },
  { header: "ACCIONES COMERCIALES", parameter: "accionesComerciales" },
  { header: "VENTAS", parameter: "ventas" }
];
const FOLLOW_UP_HEADERS = FOLLOW_UP_FIELDS.map(function (field) {
  return field.header;
});
const FOLLOW_UP_DATE_HEADERS = FOLLOW_UP_FIELDS.map(function (field) {
  return field.header + " - FECHA MODIFICACION";
});
const FOLLOW_UP_AUTHOR_HEADERS = FOLLOW_UP_FIELDS.map(function (field) {
  return field.header + " - USUARIO MODIFICACION";
});
const VISIT_COUNT_HEADER = "CANT VISITAS";
const VISIT_HISTORY_HEADER = "HISTORIAL DE VISITAS";
const EDIT_EXTRA_HEADERS = ["ACRONIMO", "TEXTO ACRONIMO", "FECHA PROXIMA VISITA"];
const MANAGEMENT_HEADER = "GESTION REALIZADA";
const EDIT_OBSERVATIONS_HEADER = "OBSERVACIONES EDICION";
const MANAGEMENT_OPTIONS = [
  "Relevamiento inicial",
  "Se habló con encargado/ administración",
  "Se dejó información comercial",
  "Se verificó infraestructura",
  "Se verificó competencia",
  "Se coordinó próxima reunión",
  "No se pudo contactar a nadie",
  "Se solicitó datos de contacto"
];
const PROJECT_TYPES = [
  "Edificio premium pendiente de acometimiento",
  "Edificio sin acometer",
  "Edificio acometido con puertos libres",
  "Edificio pequeño sin administración",
  "Edificio nuevo/ en construcción",
  "Proyecto especial",
  "Barrio privado",
  "Country",
  "Condominio"
];
const COMPETITION_PROMOTIONS = [
  "Sin bonificación",
  "200 MB por 100.000 guaranies mensuales",
  "200 MB por 110.000 guaranies mensuales",
  "Sin especificar"
];
const PROJECT_HEADERS = ["TIPO DE PROYECTO", "PROMOCION DE LA COMPETENCIA"];
const HEADERS_WITHOUT_SUPERVISOR = [
  "FECHA",
  "VENDEDOR",
  "NOMBRE EDIFICIO",
  "TIPO DE PROYECTO",
  "CALLE",
  "ALTURA",
  "GOOGLE MAPS",
  "LATITUD",
  "LONGITUD",
  "TORRES",
  "PISOS",
  "DEPTOS",
  "ADMINISTRADOR",
  "CARGO",
  "TELEFONO",
  "CORREO",
  "PRESENCIA DE COMPETENCIA",
  "EMPRESA",
  "PROMOCION DE LA COMPETENCIA",
  "OBSERVACIONES",
  "CABLEADO",
  "PUNTO BONIFICADO?",
  "PISO CAJA",
  "PUERTOS LIBRES",
  ...EDIT_EXTRA_HEADERS,
  ...FOLLOW_UP_HEADERS,
  ...FOLLOW_UP_DATE_HEADERS,
  VISIT_COUNT_HEADER,
  "ID",
  MANAGEMENT_HEADER,
  EDIT_OBSERVATIONS_HEADER,
  "VENTA FUERA DE ZONA",
  "CALLE TRANSVERSAL"
];
const HEADERS_WITHOUT_MODIFICATION_DETAILS = [...HEADERS_WITHOUT_SUPERVISOR, "SUPERVISOR"];
const LAST_BUILDING_EDIT_HEADER = "ULTIMA EDICION - FECHA HORA Y USUARIO";
const LAST_BUILDING_FOLLOW_UP_HEADER = "ULTIMO SEGUIMIENTO - FECHA HORA Y USUARIO";
const HEADERS = [...HEADERS_WITHOUT_MODIFICATION_DETAILS, LAST_BUILDING_EDIT_HEADER, LAST_BUILDING_FOLLOW_UP_HEADER, ...FOLLOW_UP_AUTHOR_HEADERS, VISIT_HISTORY_HEADER];
const HEADERS_WITHOUT_CROSS_STREET = HEADERS_WITHOUT_SUPERVISOR.filter(function (header) {
  return header !== "CALLE TRANSVERSAL";
});
const HEADERS_WITHOUT_OUT_OF_ZONE = HEADERS_WITHOUT_CROSS_STREET.filter(function (header) {
  return header !== "VENTA FUERA DE ZONA";
});
const HEADERS_WITHOUT_EDIT_OBSERVATIONS = HEADERS_WITHOUT_OUT_OF_ZONE.filter(function (header) {
  return header !== EDIT_OBSERVATIONS_HEADER;
});
const HEADERS_WITHOUT_MANAGEMENT = HEADERS_WITHOUT_EDIT_OBSERVATIONS.filter(function (header) {
  return header !== MANAGEMENT_HEADER;
});
const HEADERS_WITHOUT_FOLLOW_UP_DATES = HEADERS_WITHOUT_MANAGEMENT.filter(function (header) {
  return FOLLOW_UP_DATE_HEADERS.indexOf(header) === -1;
});
const HEADERS_WITHOUT_PROJECT_FIELDS = HEADERS_WITHOUT_FOLLOW_UP_DATES.filter(function (header) {
  return PROJECT_HEADERS.indexOf(header) === -1;
});
const HEADERS_WITHOUT_EDIT_EXTRAS = HEADERS_WITHOUT_PROJECT_FIELDS.filter(function (header) {
  return EDIT_EXTRA_HEADERS.indexOf(header) === -1;
});
const HEADERS_WITHOUT_VISIT_COUNT = HEADERS_WITHOUT_EDIT_EXTRAS.filter(function (header) {
  return header !== VISIT_COUNT_HEADER;
});
const HEADERS_WITHOUT_FOLLOW_UP = HEADERS_WITHOUT_VISIT_COUNT.filter(function (header) {
  return FOLLOW_UP_HEADERS.indexOf(header) === -1;
});
const HEADERS_WITHOUT_BONUS = HEADERS_WITHOUT_FOLLOW_UP.filter(function (header) {
  return header !== "PUNTO BONIFICADO?";
});
const PREVIOUS_HEADERS = HEADERS_WITHOUT_BONUS.filter(function (header) {
  return header !== "CARGO";
});
const LEGACY_SCHEMAS = [
  [
    "FECHA",
    "VENDEDOR",
    "NOMBRE EDIFICIO",
    "CALLE",
    "ALTURA",
    "GOOGLE MAPS",
    "LATITUD",
    "LONGITUD",
    "TORRES",
    "PISOS",
    "DEPTOS",
    "ADMINISTRADOR",
    "TELEFONO",
    "CORREO",
    "PRESENCIA DE COMPETENCIA",
    "EMPRESA",
    "OBSERVACIONES",
    "ID"
  ],
  [
    "FECHA",
    "VENDEDOR",
    "CALLE",
    "ALTURA",
    "GOOGLE MAPS",
    "LATITUD",
    "LONGITUD",
    "TORRES",
    "PISOS",
    "DEPTOS",
    "ADMINISTRADOR",
    "TELEFONO",
    "CORREO",
    "PRESENCIA DE COMPETENCIA",
    "OBSERVACIONES",
    "ID"
  ],
  [
    "FECHA",
    "VENDEDOR",
    "NOMBRE",
    "CALLE",
    "ALTURA",
    "LATITUD",
    "LONGITUD",
    "TORRES",
    "PISOS",
    "DPTOS",
    "ADMINISTRADOR",
    "TELEFONO",
    "CORREO",
    "PRESENCIA DE COMPETENCIA",
    "EMPRESA",
    "CABLEADO",
    "EN QUÉ PISO LA CAJA",
    "PUERTOS LIBRES?",
    "CANT VISITAS",
    "ULTIMO REGISTRO",
    "OBSERVACIONES"
  ],
  ["FECHA", "VENDEDOR", "NOMBRE", "DIRECCION"],
  ["FECHA", "VENDEDOR", "NOMBRE", "DIRECCION", "ID"]
];

function doPost(event) {
  const parameters = event && event.parameter ? event.parameter : {};
  if (parameters.action === "login") return login(parameters);
  const actor = getAuthSession(parameters.sessionToken);
  if (!actor) {
    return submitResponse(false, "La sesión venció. Ingresá nuevamente.", "auth-required");
  }
  if (parameters.action === "logout") {
    CacheService.getScriptCache().remove("auth:" + parameters.sessionToken);
    return submitResponse(true, "Sesión cerrada.", "auth-logout");
  }
  if (["listarUsuarios", "crearUsuario", "actualizarUsuario", "eliminarUsuario"].includes(parameters.action)) {
    return manageUsers(parameters);
  }
  if (parameters.action === "registrarAuditoria") {
    return saveBuildingAudit_(parameters, actor);
  }
  if (parameters.action === "registrarRelevamiento") {
    return saveTerrainSurvey(parameters);
  }
  if (parameters.action === "registrarAccionComercial") {
    return saveCommercialAction(parameters);
  }
  if (parameters.action === "listarRelevamientos") return listTerrainSurveys(parameters);
  if (parameters.action === "buscarRelevamientos") return searchTerrainSurveys(parameters);
  if (!hasBuildingRole(parameters.sessionToken)) {
    return submitResponse(false, "Tu rol no tiene acceso a las opciones de Edificios.", "auth-forbidden");
  }
  if (["obtenerVendedores", "buscarEdificios", "listarEdificios", "obtenerEdificio", "obtenerFichaTecnica"].includes(parameters.action)) {
    return doGet(event);
  }
  if (parameters.action === "consulta") {
    return saveConsulta(parameters, actor);
  }
  if (parameters.action === "editarEdificio") {
    return updateEdificio(parameters, actor);
  }
  return saveEdificioNuevo(parameters);
}

function saveBuildingAudit_(parameters, actor) {
  const requestId = String(parameters.solicitud || "").trim();
  function respond(success, message) {
    return submitResponse(success, message, "audit-submit", [], { requestId: requestId });
  }

  if (!hasSupervisorRole_(actor.rol)) {
    return respond(false, "Tu rol no tiene acceso a Auditoría.");
  }

  const canAssignSupervisor = normalizeUserRole_(actor.rol) !== "Supervisor";
  const supervisor = canAssignSupervisor ? String(parameters.supervisor || "").trim() :
    String(actor.nombre || "").trim() || String(actor.usuario || "").trim();
  if (!supervisor) return respond(false, "Seleccioná un supervisor.");

  const seller = String(parameters.vendedor || "").trim();
  const buildingId = String(parameters.idEdificio || "").trim();
  const buildingCounts = ["torres", "pisos", "deptos"].map(function (key) {
    const value = String(parameters[key] === undefined ? "" : parameters[key]).trim();
    return value === "" ? "" : parseNonNegativeInteger(value);
  });
  const sections = [
    ["", "ABORDAJE"],
    ["Negociacion", "NEGOCIACIÓN"],
    ["Cierre", "CIERRE"],
    ["Seguimiento", "SEGUIMIENTO"],
    ["Planificacion", "PLANIFICACIÓN ACCIONES COMERCIALES"]
  ].map(function ([key, title]) {
    return {
      title: title,
      rating: String(parameters["calificacion" + key] || "").trim(),
      observations: String(parameters["observaciones" + key] || "").trim()
    };
  });

  if (!seller || !/^[a-f0-9]{32}$/.test(requestId) ||
      sections.some(function (section) { return !/^[1-5]$/.test(section.rating); })) {
    return respond(false, "Seleccioná un vendedor y una calificación de 1 a 5 en cada sección.");
  }

  if (!buildingId || buildingCounts.includes(null)) {
    return respond(false, "Seleccioná un edificio e ingresá números enteros no negativos para Torres, Pisos y Deptos.");
  }

  const additionalSections = sections.slice(1);
  const baseHeaders = ["FECHA Y HORA", "SUPERVISOR", "VENDEDOR", "CALIFICACIÓN ABORDAJE", "OBSERVACIONES", "ID ENVÍO"];
  const headers = baseHeaders.concat(additionalSections.flatMap(function (section) {
    return ["CALIFICACIÓN " + section.title, "OBSERVACIONES " + section.title];
  }), ["ID EDIFICIO", "EDIFICIO", "TORRES", "PISOS", "DEPTOS"]);
  const lock = LockService.getScriptLock();
  try {
    if (canAssignSupervisor && !readSellers("Supervisor").includes(supervisor)) {
      return respond(false, "Seleccioná un supervisor disponible.");
    }
    if (!readSellers("Edificios").includes(seller)) {
      return respond(false, "Seleccioná un vendedor de Edificios disponible.");
    }
    const buildingSheet = getBuildingReadSheet_(SpreadsheetApp.openById(SPREADSHEET_ID));
    const buildingIndex = findBuildingRow(buildingSheet, buildingId);
    if (buildingIndex === -1) return respond(false, "No se encontró el edificio seleccionado.");
    const buildingName = buildingSheet.getRange(buildingIndex + 2, HEADERS.indexOf("NOMBRE EDIFICIO") + 1)
      .getDisplayValue().trim();
    if (!buildingName) return respond(false, "El edificio seleccionado no tiene un nombre registrado.");

    if (!lock.tryLock(30000)) {
      return respond(false, "La planilla está ocupada. Volvé a intentar en unos segundos.");
    }

    const spreadsheet = SpreadsheetApp.openById(AUDIT_SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName("Abordaje") || spreadsheet.insertSheet("Abordaje");
    const maxColumns = sheet.getMaxColumns();
    if (maxColumns < headers.length) sheet.insertColumnsAfter(maxColumns, headers.length - maxColumns);
    const lastRow = sheet.getLastRow();
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    if (!lastRow) {
      headerRange.setValues([headers]);
    } else {
      const existingHeaders = headerRange.getDisplayValues()[0];
      const validBase = sameHeaders(existingHeaders.slice(0, baseHeaders.length), baseHeaders);
      const validAdditional = existingHeaders.slice(baseHeaders.length).every(function (header, index) {
        return !header || header === headers[baseHeaders.length + index];
      });
      if (!validBase || !validAdditional) throw new Error("Los encabezados de Auditoría no coinciden.");
      if (!sameHeaders(existingHeaders, headers)) {
        sheet.getRange(1, baseHeaders.length + 1, 1, headers.length - baseHeaders.length)
          .setValues([headers.slice(baseHeaders.length)]);
      }
    }

    const message = "Auditoría guardada correctamente.";
    if (lastRow > 1 && sheet.getRange(2, baseHeaders.length, lastRow - 1, 1)
      .createTextFinder(requestId).matchEntireCell(true).findNext()) {
      return respond(true, message);
    }

    const nextRow = Math.max(2, lastRow + 1);
    const maxRows = sheet.getMaxRows();
    if (nextRow > maxRows) sheet.insertRowsAfter(maxRows, nextRow - maxRows);
    sheet.getRange(nextRow, 1).setNumberFormat("dd/MM/yyyy HH:mm:ss");
    sheet.getRange(nextRow, 1, 1, headers.length).setValues([[
      new Date(), userSheetText_(supervisor), userSheetText_(seller), Number(sections[0].rating),
      userSheetText_(sections[0].observations), userSheetText_(requestId),
      ...additionalSections.flatMap(function (section) {
        return [Number(section.rating), userSheetText_(section.observations)];
      }),
      userSheetText_(buildingId), userSheetText_(buildingName), ...buildingCounts
    ]]);
    SpreadsheetApp.flush();
    return respond(true, message);
  } catch (error) {
    console.error(error);
    return respond(false, "No se pudo guardar la auditoría. Revisá el acceso a la planilla.");
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function externalSellerForRecord_(actor, parameters) {
  if (!hasSupervisorRole_(actor.rol)) {
    return String(actor.nombre || actor.usuario || "").trim();
  }
  const selected = String(parameters.vendedor || "").trim();
  if (!selected || !readSellers("Externos").includes(selected)) {
    throw new Error("Seleccioná un vendedor de Externos disponible.");
  }
  return selected;
}

function externalLocation_(parameters) {
  const raw = String(parameters.coordenadas || "").trim();
  const coordinates = parseCoordinatePair(raw || (String(parameters.latitud || "").trim() + "," + String(parameters.longitud || "").trim()));
  const validPair = Number.isFinite(coordinates.latitud) && Number.isFinite(coordinates.longitud);
  const height = String(parameters.altura || "").trim();
  return {
    valid: Boolean(coordinates.plusCode || validPair) && (!height || /^\d+$/.test(height)),
    latitude: validPair ? coordinates.latitud : "",
    longitude: validPair ? coordinates.longitud : "",
    coordinates: coordinates.plusCode || (validPair ? coordinates.latitud + ", " + coordinates.longitud : ""),
    height: height,
    crossStreet: String(parameters.calleTransversal || "").trim()
  };
}

function isContactPhone_(value) {
  return /^\+?[0-9][0-9() .-]{5,24}$/.test(value) && value.replace(/\D/g, "").length >= 6;
}

function hasDuplicateExternalRecord_(rows, record, timeZone) {
  const recordDate = normalizeSearchDate(record[0], timeZone);
  return rows.some(function (saved) {
    if (normalizeSearchDate(saved[0], timeZone) !== recordDate) return false;
    return record.every(function (value, column) {
      if (column === 0) return true;
      const stored = String(saved[column] ?? "");
      const submitted = String(value);
      // Sheets can consume the leading apostrophe used to force literal text.
      return stored === submitted || (submitted.startsWith("'") && stored === submitted.slice(1));
    });
  });
}

function assignExternalRecordIds_(sheet, rows, idColumn) {
  const existing = new Set();
  let maxId = 0;
  const missingRows = [];
  rows.forEach(function (row, index) {
    const value = row[idColumn - 1] ?? "";
    if (value === "") {
      if (row.slice(0, idColumn - 1).some(function (cell) { return cell !== ""; })) missingRows.push(index + 2);
      return;
    }
    const id = parseNonNegativeInteger(value);
    if (!id || existing.has(id)) throw new Error("Hay IDs de registros inválidos o repetidos.");
    existing.add(id);
    maxId = Math.max(maxId, id);
  });
  const nextId = maxId + missingRows.length + 1;
  if (!Number.isSafeInteger(nextId)) throw new Error("No se pudo asignar un ID de registro.");
  missingRows.forEach(function (row) {
    maxId += 1;
    sheet.getRange(row, idColumn).setValue(maxId);
  });
  return nextId;
}

function saveCommercialAction(parameters) {
  const actor = getAuthSession(parameters.sessionToken);
  if (!actor || !hasExternalRole_(actor.rol)) {
    return submitResponse(false, "Tu rol no tiene acceso a Acciones Comerciales.", "auth-forbidden");
  }
  const text = function (key) { return String(parameters[key] || "").trim(); };
  let seller;
  try { seller = externalSellerForRecord_(actor, parameters); }
  catch (error) { return submitResponse(false, "No se pudo validar el vendedor. Seleccioná un vendedor de Externos disponible.", "commercial-submit"); }
  const supervisor = EXTERNAL_SUPERVISORS.get(text("supervisor"));
  const customer = text("nombreApellido");
  const home = text("tipoVivienda");
  const address = text("domicilio");
  const contact = text("contacto");
  const company = text("empresaActual");
  const remembersPlan = text("recuerdaPlan");
  const planText = remembersPlan === "No" ? "" : text("planActual");
  const plan = planText ? Number(planText) : "";
  const city = text("ciudad");
  const location = externalLocation_(parameters);
  const latitude = location.latitude;
  const longitude = location.longitude;
  if (!seller || !customer ||
      !["Asunción", "Fernando de la Mora", "Capiatá"].includes(city) ||
      !location.valid ||
      !supervisor ||
      !["Casa", "Edificio"].includes(home) ||
      (remembersPlan && !["Si", "No"].includes(remembersPlan)) || (remembersPlan === "Si" && !planText) ||
      (planText && (!/^[0-9]+$/.test(planText) || !Number.isSafeInteger(plan) || plan < 0)) ||
      !["TIGO", "PERSONAL", "CLARO", "NEO", "COPACO", "Otros"].includes(company) ||
      (contact && !isContactPhone_(contact))) {
    return submitResponse(false, "Completá los campos requeridos con datos válidos.", "commercial-submit");
  }
  const headers = ["FECHA", "VENDEDOR", "SUPERVISOR", "NOMBRE Y APELLIDO", "TIPO DE VIVIENDA",
    "DOMICILIO", "CONTACTO", "EMPRESA ACTUAL", "PLAN ACTUAL", "OBSERVACIONES", "CIUDAD", "LATITUD", "LONGITUD",
    "ALTURA", "CALLE TRANSVERSAL", "COORDENADAS", "ID"];
  const lock = LockService.getScriptLock();
  try {
    const spreadsheet = SpreadsheetApp.openById(COMMERCIAL_SPREADSHEET_ID);
    const sheet = spreadsheet.getSheets().find(function (candidate) { return candidate.getSheetId() === 0; });
    if (!sheet) throw new Error("No se encontró la pestaña de Acciones Comerciales gid=0.");
    if (!lock.tryLock(30000)) {
      return submitResponse(false, "La planilla está ocupada. Volvé a intentar en unos segundos.", "commercial-submit");
    }
    const maxColumns = sheet.getMaxColumns();
    const currentHeaders = sheet.getLastRow()
      ? sheet.getRange(1, 1, 1, Math.min(maxColumns, headers.length)).getDisplayValues()[0] : [];
    if (currentHeaders.length && (!sameHeaders(currentHeaders.slice(0, 10), headers.slice(0, 10)) ||
        currentHeaders.slice(10).some(function (value, index) { return value && value !== headers[index + 10]; }))) {
      throw new Error("Los encabezados de Acciones Comerciales no coinciden.");
    }
    if (maxColumns < headers.length) sheet.insertColumnsAfter(maxColumns, headers.length - maxColumns);
    if (!currentHeaders.length) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    } else if (!sameHeaders(currentHeaders, headers)) {
      sheet.getRange(1, 11, 1, headers.length - 10).setValues([headers.slice(10)]);
    }
    const record = [
      new Date(), safeSheetText(seller), supervisor, safeSheetText(customer), home,
      safeSheetText(address), userSheetText_(contact), company,
      plan, safeSheetText(text("observaciones")), city, latitude, longitude,
      safeSheetText(location.height), safeSheetText(location.crossStreet), safeSheetText(location.coordinates)
    ];
    const lastRow = sheet.getLastRow();
    const rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, headers.length).getValues() : [];
    const id = assignExternalRecordIds_(sheet, rows, headers.length);
    if (rows.length && hasDuplicateExternalRecord_(rows, record, spreadsheet.getSpreadsheetTimeZone())) {
      SpreadsheetApp.flush();
      return submitResponse(false, "Registro ya cargado.", "commercial-submit");
    }
    const row = lastRow + 1;
    const maxRows = sheet.getMaxRows();
    if (row > maxRows) sheet.insertRowsAfter(maxRows, row - maxRows);
    sheet.getRange(row, 7).setNumberFormat("@");
    sheet.getRange(row, 1).setNumberFormat("dd/MM/yyyy HH:mm:ss");
    sheet.getRange(row, 9).setNumberFormat("#,##0");
    SpreadsheetApp.flush();
    sheet.getRange(row, 1, 1, headers.length).setValues([[...record, id]]);
    SpreadsheetApp.flush();
    return submitResponse(true, "Acción comercial registrada correctamente. ID: " + id + ".", "commercial-submit");
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudo guardar la acción comercial. Revisá la configuración y el acceso a la planilla.", "commercial-submit");
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function saveTerrainSurvey(parameters) {
  const actor = getAuthSession(parameters.sessionToken);
  if (!actor || !hasExternalRole_(actor.rol)) {
    return submitResponse(false, "Tu rol no tiene acceso a Relevamientos.", "auth-forbidden");
  }
  const text = function (key) { return String(parameters[key] || "").trim(); };
  let seller;
  try { seller = externalSellerForRecord_(actor, parameters); }
  catch (error) { return submitResponse(false, "No se pudo validar el vendedor. Seleccioná un vendedor de Externos disponible.", "survey-submit"); }
  const supervisor = EXTERNAL_SUPERVISORS.get(text("supervisor"));
  const customer = text("nombreApellido");
  const company = text("empresaActual");
  const services = text("tipoServicio").split(/\r?\n/).map(function (value) { return value.trim(); }).filter(Boolean);
  const service = services.length === 2 ? "Internet/Tv, Linea Movil" : services[0];
  const paymentText = text("pagoMensual");
  const paymentStatus = text("estadoPago") || "Sabe plan";
  const payment = paymentStatus === "Sabe plan" ? Number(paymentText) : paymentStatus;
  const contact = text("contacto");
  const address = text("direccion");
  const interest = text("interesCliente");
  const hasDebt = text("poseeDeudaClaro") || "No";
  const debtCI = hasDebt === "Si" ? text("ciDeuda") : "";
  const debtAmountText = hasDebt === "Si" ? text("montoDeuda") : "";
  const debtAmount = hasDebt === "Si" ? Number(debtAmountText) : "";
  const city = text("ciudad");
  const location = externalLocation_(parameters);
  const latitude = location.latitude;
  const longitude = location.longitude;
  if (!seller || !supervisor || !customer ||
      !["Asunción", "Fernando de la Mora", "Capiatá"].includes(city) ||
      !location.valid ||
      !["TIGO", "PERSONAL", "CLARO", "NEO", "COPACO", "Otros"].includes(company) ||
      !services.length || services.length > 2 || new Set(services).size !== services.length ||
      services.some(function (value) { return !["Internet/TV", "Linea Movil"].includes(value); }) ||
      !["Sin informar", "Sabe plan", "Desconoce"].includes(paymentStatus) ||
      (paymentStatus === "Sabe plan" && (!paymentText || !Number.isSafeInteger(payment) || payment < 0)) ||
      !isContactPhone_(contact) ||
      !/^[1-5]$/.test(interest) ||
      !["Si", "No", "Sin datos obtenidos"].includes(hasDebt) ||
      (hasDebt === "Si" && (!/^[0-9]{6,8}$/.test(debtCI) || !/^[0-9]+$/.test(debtAmountText) ||
        !Number.isSafeInteger(debtAmount) || debtAmount < 0))) {
    return submitResponse(false, "Completá los campos requeridos con datos válidos.", "survey-submit");
  }
  const headers = ["FECHA", "VENDEDOR", "NOMBRE Y APELLIDO", "EMPRESA ACTUAL", "TIPO DE SERVICIO",
    "PAGO MENSUAL", "CONTACTO", "DIRECCION", "INTERES DEL CLIENTE", "OBSERVACIONES / RECLAMOS",
    "POSEE DEUDA EN CLARO", "CI DEUDA", "MONTO DEUDA", "CIUDAD", "LATITUD", "LONGITUD",
    "ALTURA", "CALLE TRANSVERSAL", "COORDENADAS", "SUPERVISOR", "ID"];
  const lock = LockService.getScriptLock();
  let step = "abrir la planilla";
  try {
    const spreadsheet = SpreadsheetApp.openById(TERRAIN_SPREADSHEET_ID);
    const sheet = spreadsheet.getSheets().find(function (candidate) { return candidate.getSheetId() === 0; });
    if (!sheet) throw new Error("No se encontró la pestaña de Relevamientos gid=0.");
    step = "obtener el bloqueo";
    if (!lock.tryLock(30000)) {
      return submitResponse(false, "La planilla está ocupada. Volvé a intentar en unos segundos.", "survey-submit");
    }
    step = "verificar los encabezados";
    const maxColumns = sheet.getMaxColumns();
    const currentHeaders = sheet.getLastRow()
      ? sheet.getRange(1, 1, 1, Math.min(maxColumns, headers.length)).getDisplayValues()[0] : [];
    if (currentHeaders.length && (!sameHeaders(currentHeaders.slice(0, 10), headers.slice(0, 10)) ||
        currentHeaders.slice(10).some(function (value, index) { return value && value !== headers[index + 10]; }))) {
      throw new Error("Los encabezados de Relevamientos no coinciden.");
    }
    if (maxColumns < headers.length) sheet.insertColumnsAfter(maxColumns, headers.length - maxColumns);
    if (!currentHeaders.length) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    } else if (!sameHeaders(currentHeaders, headers)) {
      sheet.getRange(1, 11, 1, headers.length - 10).setValues([headers.slice(10)]);
    }
    const record = [
      new Date(), safeSheetText(seller), safeSheetText(customer), company, service,
      payment, userSheetText_(contact), safeSheetText(address), Number(interest), safeSheetText(text("observacionesReclamos")),
      hasDebt, debtCI ? userSheetText_(debtCI) : "", debtAmount, city, latitude, longitude,
      safeSheetText(location.height), safeSheetText(location.crossStreet), safeSheetText(location.coordinates), supervisor
    ];
    const lastRow = sheet.getLastRow();
    step = "asignar IDs";
    const rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, headers.length).getValues() : [];
    const id = assignExternalRecordIds_(sheet, rows, headers.length);
    step = "buscar relevamientos duplicados";
    if (rows.length && hasDuplicateExternalRecord_(rows, record, spreadsheet.getSpreadsheetTimeZone())) {
      SpreadsheetApp.flush();
      return submitResponse(false, "Registro ya cargado.", "survey-submit");
    }
    step = "preparar la fila";
    const row = lastRow + 1;
    const maxRows = sheet.getMaxRows();
    if (row > maxRows) sheet.insertRowsAfter(maxRows, row - maxRows);
    sheet.getRange(row, 7).setNumberFormat("@");
    sheet.getRange(row, 1).setNumberFormat("dd/MM/yyyy HH:mm:ss");
    sheet.getRange(row, 6).setNumberFormat("#,##0");
    sheet.getRange(row, 13).setNumberFormat("#,##0");
    SpreadsheetApp.flush();
    step = "escribir el registro";
    sheet.getRange(row, 1, 1, headers.length).setValues([[...record, id]]);
    SpreadsheetApp.flush();
    return submitResponse(true, "Relevamiento registrado correctamente. ID: " + id + ".", "survey-submit");
  } catch (error) {
    console.error("Error al " + step + " en Relevamientos.");
    console.error(error);
    return submitResponse(false, "No se pudo guardar el relevamiento. Revisá la configuración y el acceso a la planilla.", "survey-submit");
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function searchTerrainSurveys(parameters) {
  const actor = getAuthSession(parameters.sessionToken);
  if (!actor) return submitResponse(false, "La sesión venció. Ingresá nuevamente.", "auth-required");
  const supervisor = hasSupervisorRole_(actor.rol);
  if (!hasExternalRole_(actor.rol)) {
    return submitResponse(false, "Tu rol no tiene acceso a Relevamientos.", "auth-forbidden");
  }
  const normalize = function (value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().trim().replace(/\s+/g, " ");
  };
  const query = normalize(parameters.nombre);
  const byLoadDate = Object.prototype.hasOwnProperty.call(parameters, "fechaCarga");
  const loadDate = String(parameters.fechaCarga || "").trim();
  if (byLoadDate ? (!loadDate || normalizeSearchDate(loadDate) !== loadDate) : (!query || query.length > 200)) {
    const message = byLoadDate ? "Seleccioná una fecha de carga válida." : "Ingresá un nombre válido para buscar.";
    return submitResponse(false, message, "terrain-search", []);
  }
  const type = String(parameters.tipo || "relevamientos");
  if (!["todos", "relevamientos", "accionesComerciales"].includes(type)) {
    return submitResponse(false, "Seleccioná un tipo de registro válido.", "terrain-search", []);
  }
  const sources = [
    { tipo: "relevamientos", id: TERRAIN_SPREADSHEET_ID },
    { tipo: "accionesComerciales", id: COMMERCIAL_SPREADSHEET_ID }
  ].filter(function (source) { return type === "todos" || type === source.tipo; });
  try {
    const results = [];
    sources.forEach(function (source) {
      const spreadsheet = SpreadsheetApp.openById(source.id);
      const sheet = spreadsheet.getSheets().find(function (candidate) { return candidate.getSheetId() === 0; });
      if (!sheet) throw new Error("No se encontró la pestaña gid=0 de " + source.tipo + ".");
      if (sheet.getLastRow() < 1) return;
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0].map(normalize);
      const nameColumn = headers.indexOf("nombre y apellido");
      const sellerColumn = headers.indexOf("vendedor");
      const dateColumn = headers.indexOf("fecha");
      if (nameColumn < 0 || sellerColumn < 0) throw new Error("Faltan las columnas NOMBRE Y APELLIDO y VENDEDOR.");
      if (byLoadDate && dateColumn < 0) throw new Error("Falta la columna FECHA.");
      const actorName = normalize(actor.nombre || actor.usuario);
      const fields = source.tipo === "accionesComerciales" ? [
        ["fecha", "fecha"], ["vendedor", "vendedor"], ["supervisor", "supervisor"],
        ["nombreApellido", "nombre y apellido"], ["tipoVivienda", "tipo de vivienda"],
        ["direccion", "domicilio"], ["contacto", "contacto"], ["empresaActual", "empresa actual"],
        ["planActual", "plan actual"], ["observaciones", "observaciones"],
        ["ciudad", "ciudad"], ["latitud", "latitud"], ["longitud", "longitud"],
        ["altura", "altura"], ["calleTransversal", "calle transversal"], ["coordenadas", "coordenadas"]
      ] : [
        ["fecha", "fecha"], ["vendedor", "vendedor"], ["supervisor", "supervisor"], ["nombreApellido", "nombre y apellido"],
        ["empresaActual", "empresa actual"], ["tipoServicio", "tipo de servicio"],
        ["pagoMensual", "pago mensual"], ["contacto", "contacto"], ["direccion", "direccion"],
        ["interesCliente", "interes del cliente"], ["observacionesReclamos", "observaciones / reclamos"],
        ["poseeDeudaClaro", "posee deuda en claro"], ["ciDeuda", "ci deuda"], ["montoDeuda", "monto deuda"],
        ["ciudad", "ciudad"], ["latitud", "latitud"], ["longitud", "longitud"],
        ["altura", "altura"], ["calleTransversal", "calle transversal"], ["coordenadas", "coordenadas"]
      ];
      const columns = fields.map(function (field) { return [field[0], headers.indexOf(field[1])]; });
      if (sheet.getLastRow() > 1) {
        const rowCount = sheet.getLastRow() - 1;
        const dates = dateColumn < 0 ? [] : sheet.getRange(2, dateColumn + 1, rowCount, 1).getValues();
        const timeZone = spreadsheet.getSpreadsheetTimeZone();
        sheet.getRange(2, 1, rowCount, headers.length).getDisplayValues().forEach(function (row, rowIndex) {
          if (!supervisor && (!actorName || normalize(row[sellerColumn]) !== actorName)) return;
          const name = normalize(row[nameColumn]);
          if (!name || (byLoadDate ? normalizeSearchDate(dates[rowIndex][0], timeZone) !== loadDate : !name.includes(query))) return;
          const record = { tipo: source.tipo };
          columns.forEach(function (field) {
            record[field[0]] = field[1] < 0 ? "" : row[field[1]];
          });
          if (dateColumn >= 0) record.fecha = formatRecordDate_(dates[rowIndex][0], timeZone);
          results.push(record);
        });
      }
    });
    return submitResponse(true, results.length ? "Registros encontrados." : "No se encontraron registros.", "terrain-search", results);
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudieron consultar los registros. Revisá el acceso y los encabezados de las planillas seleccionadas.", "terrain-search", []);
  }
}

function listTerrainSurveys(parameters) {
  const actor = getAuthSession(parameters.sessionToken);
  if (!actor) return submitResponse(false, "La sesión venció. Ingresá nuevamente.", "auth-required");
  if (!hasSupervisorRole_(actor.rol)) {
    return submitResponse(false, "Solo Supervisor, Gerencia y Backoffice pueden consultar el resumen de relevamientos.", "auth-forbidden");
  }
  try {
    const includeCommercial = parameters.incluirDesembarco === "1";
    const surveys = readTerrainDashboardRows_(TERRAIN_SPREADSHEET_ID, "relevamientos");
    const results = includeCommercial
      ? surveys.concat(readTerrainDashboardRows_(COMMERCIAL_SPREADSHEET_ID, "desembarco"))
      : surveys;
    return submitResponse(true, "Registros de Externos cargados.", "terrain-list", results, { incluyeDesembarco: includeCommercial });
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudieron cargar los registros de Externos. Revisá el acceso a las planillas.", "terrain-list", []);
  }
}

function readTerrainDashboardRows_(spreadsheetId, type) {
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  const sheet = spreadsheet.getSheets().find(function (candidate) { return candidate.getSheetId() === 0; });
  if (!sheet) throw new Error("No se encontró la pestaña gid=0 de " + type + ".");
  const lastRow = sheet.getLastRow();
  if (lastRow === 0) return [];
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0]
    .map(function (value) { return value.trim().toUpperCase(); });
  const dateColumn = headers.indexOf("FECHA");
  const sellerColumn = headers.indexOf("VENDEDOR");
  const supervisorColumn = headers.indexOf("SUPERVISOR");
  if (dateColumn < 0 || sellerColumn < 0) throw new Error("Faltan las columnas FECHA y VENDEDOR en " + type + ".");
  if (lastRow === 1) return [];
  const timeZone = spreadsheet.getSpreadsheetTimeZone();
  return sheet.getRange(2, 1, lastRow - 1, headers.length).getValues()
    .filter(function (row) { return row.some(function (value) { return value !== ""; }); })
    .map(function (row) {
      const timestamp = row[dateColumn];
      const date = normalizeSearchDate(timestamp, timeZone);
      return {
        tipo: type,
        fecha: date,
        hora: date ? normalizeSheetTime_(timestamp, timeZone) : "",
        vendedor: String(row[sellerColumn] || "").trim().replace(/\s+/g, " "),
        supervisor: supervisorColumn < 0 ? "" : String(row[supervisorColumn] || "").trim()
      };
    });
}

function doGet(event) {
  const parameters = event && event.parameter ? event.parameter : {};
  if (parameters.action === "buscarRelevamientos") return searchTerrainSurveys(parameters);
  if (parameters.action === "listarRelevamientos") return listTerrainSurveys(parameters);
  if (!getAuthSession(parameters.sessionToken)) {
    return submitResponse(false, "La sesión venció. Ingresá nuevamente.", "auth-required");
  }
  if (!hasBuildingRole(parameters.sessionToken)) {
    return submitResponse(false, "Tu rol no tiene acceso a las opciones de Edificios.", "auth-forbidden");
  }
  if (parameters.action === "obtenerVendedores") {
    return getSellers(parameters);
  }
  if (["buscarEdificios", "listarEdificios"].includes(parameters.action)) {
    return searchBuildings(parameters);
  }
  if (parameters.action === "obtenerEdificio") {
    return getBuildingForEdit(parameters);
  }
  if (parameters.action === "obtenerFichaTecnica") {
    return getBuildingTechnicalSheet(parameters);
  }
  return submitResponse(false, "Acción GET no válida.", "consulta-search", []);
}

function getAuthSession(token) {
  if (!/^[a-f0-9-]{72}$/.test(String(token || ""))) return null;
  const value = CacheService.getScriptCache().get("auth:" + token);
  if (!value) return null;
  const session = JSON.parse(value);
  return typeof session.rol === "string" && session.expiresAt > Date.now() &&
    (session.authVersion || "0") === getUserAuthVersion_(session.usuario) ? session : null;
}

function userAuthKey_(usuario) {
  return "auth-version:" + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(usuario)));
}

function getUserAuthVersion_(usuario) {
  return PropertiesService.getScriptProperties().getProperty(userAuthKey_(usuario)) || "0";
}

function normalizeUserRole_(value) {
  const role = String(value || "").trim().toLowerCase();
  const roles = { edificios: "Edificios", externos: "Externos", terreno: "Externos", terrero: "Externos", full: "Full", supervisor: "Supervisor", gerencia: "Gerencia", backoffice: "Backoffice" };
  return Object.prototype.hasOwnProperty.call(roles, role) ? roles[role] : "";
}

function hasSupervisorRole_(role) {
  return ["Supervisor", "Gerencia", "Backoffice"].includes(normalizeUserRole_(role));
}

function canManageUsers_(role) {
  return ["Gerencia", "Backoffice"].includes(normalizeUserRole_(role));
}

function hasExternalRole_(role) {
  return ["Externos", "Full"].includes(normalizeUserRole_(role)) || hasSupervisorRole_(role);
}

function userSheetText_(value) {
  // Force literal text while preserving leading apostrophes and zeros in credentials.
  return value === "" ? "" : "'" + String(value);
}

function userDateColumn_(headers, kind) {
  return headers.findIndex(function (header) {
    return ["fecha " + kind, "fecha de " + kind, "fecha" + kind].includes(header.trim().toLowerCase());
  });
}

function isActiveUserRow_(row, headers) {
  const column = userDateColumn_(headers, "baja");
  return column < 0 || !String(row[column] || "").trim();
}

function manageUsers(parameters) {
  const listing = parameters.action === "listarUsuarios";
  const lock = listing ? null : LockService.getScriptLock();
  try {
    if (lock) lock.waitLock(30000);
    const actor = getAuthSession(parameters.sessionToken);
    if (!actor) return submitResponse(false, "Ingresá nuevamente.", "auth-required");
    if (!canManageUsers_(actor.rol)) {
      return submitResponse(false, "Solo Gerencia y Backoffice pueden administrar usuarios.", "auth-forbidden");
    }
    const sheet = SpreadsheetApp.openById(SELLERS_SPREADSHEET_ID).getSheets().find(function (candidate) {
      return candidate.getSheetId() === SELLERS_SHEET_ID;
    });
    if (!sheet) throw new Error("No se encontró la hoja de usuarios.");
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0]
      .map(function (value) { return value.trim().toLowerCase(); });
    const userColumn = headers.indexOf("usuario");
    const passwordColumn = headers.indexOf("clave");
    const roleColumn = headers.indexOf("rol");
    const sellerColumn = headers.indexOf("vendedor");
    const supervisorColumn = headers.indexOf("supervisor");
    let createdColumn = userDateColumn_(headers, "alta");
    const removedColumn = userDateColumn_(headers, "baja");
    const lastLoginColumn = headers.indexOf("último inicio de sesión");
    if ([userColumn, passwordColumn, roleColumn].some(function (column) { return column < 0; })) {
      throw new Error("Faltan columnas de usuarios.");
    }
    const rows = sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getDisplayValues() : [];
    function publicUser(row) {
      return {
        usuario: row[userColumn].trim(),
        rol: normalizeUserRole_(row[roleColumn]) || row[roleColumn].trim(),
        vendedor: sellerColumn < 0 ? "" : row[sellerColumn].trim(),
        fechaAlta: createdColumn < 0 ? "" : String(row[createdColumn] || "").trim(),
        fechaBaja: removedColumn < 0 ? "" : String(row[removedColumn] || "").trim(),
        ultimoInicioSesion: lastLoginColumn < 0 ? "" : String(row[lastLoginColumn] || "").trim()
      };
    }
    if (listing) {
      if (parameters.estado === "todos") {
        const groups = { activos: [], inactivos: [] };
        rows.forEach(function (row) {
          if (!row[userColumn].trim()) return;
          groups[isActiveUserRow_(row, headers) ? "activos" : "inactivos"].push(publicUser(row));
        });
        return submitResponse(true, "Usuarios cargados.", "users-admin", [], { action: parameters.action, grupos: groups });
      }
      const inactive = parameters.estado === "inactivos";
      return submitResponse(true, "Usuarios cargados.", "users-admin", rows.filter(function (row) {
        return row[userColumn].trim() && isActiveUserRow_(row, headers) !== inactive;
      }).map(publicUser), { action: parameters.action });
    }
    const usuario = parameters.action === "crearUsuario"
      ? String(parameters.usuario || "").trim().toUpperCase()
      : String(parameters.usuario || "").trim();
    if (parameters.action === "eliminarUsuario") {
      const targets = rows.map(function (row, index) {
        return row[userColumn].trim() === usuario && isActiveUserRow_(row, headers) ? index : -1;
      }).filter(function (index) { return index >= 0; });
      if (!usuario || targets.length !== 1) {
        return submitResponse(false, "No se pudo identificar un único usuario. Actualizá la lista.", "users-admin");
      }
      const index = targets[0];
      const otherAdministrators = rows.some(function (row, rowIndex) {
        return rowIndex !== index && isActiveUserRow_(row, headers) && row[userColumn].trim() && row[passwordColumn] &&
          canManageUsers_(row[roleColumn]);
      });
      if (canManageUsers_(rows[index][roleColumn]) && !otherAdministrators) {
        return submitResponse(false, "Debe quedar al menos un usuario activo con rol Gerencia o Backoffice.", "users-admin");
      }
      PropertiesService.getScriptProperties().setProperty(userAuthKey_(usuario), Utilities.getUuid());
      let removedColumn = userDateColumn_(headers, "baja");
      if (removedColumn < 0) {
        sheet.insertColumnAfter(headers.length);
        removedColumn = headers.length;
        sheet.getRange(1, removedColumn + 1).setValue("Fecha Baja");
      }
      sheet.getRange(index + 2, removedColumn + 1).setNumberFormat("dd/MM/yyyy HH:mm:ss").setValue(new Date());
      SpreadsheetApp.flush();
      return submitResponse(true, "Usuario eliminado.", "users-admin", [], {
        action: parameters.action,
        sessionInvalidated: !getAuthSession(parameters.sessionToken)
      });
    }
    const clave = String(parameters.clave || "");
    const rol = normalizeUserRole_(parameters.rol);
    const creating = parameters.action === "crearUsuario";
    if (creating && !/^[a-zA-ZñÑ]{1,15}$/.test(usuario)) {
      return submitResponse(false, "El usuario debe contener solo letras sin tildes y hasta 15 caracteres, sin espacios ni números.", "users-admin");
    }
    if (!usuario || usuario.length > 200 || !rol || clave.length > 500 || (creating && !clave)) {
      return submitResponse(false, "Completá usuario, clave y un rol válido. La clave nueva es opcional al editar.", "users-admin");
    }
    const matchingIndexes = [];
    rows.forEach(function (row, index) {
      if (row[userColumn].trim() === usuario && isActiveUserRow_(row, headers)) matchingIndexes.push(index);
    });
    if (creating && rows.some(function (row) {
      return row[userColumn].trim().toLowerCase() === usuario.toLowerCase();
    })) {
      return submitResponse(false, "Ya existe un usuario con ese nombre.", "users-admin");
    }
    if (!creating && matchingIndexes.length !== 1) {
      return submitResponse(false, "No se pudo identificar un único usuario. Revisá la planilla.", "users-admin");
    }
    let targetRow;
    if (creating) {
      const vendedor = String(parameters.vendedor || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("es")
        .replace(/(^|[\s,'’-])(\p{L})/gu, function (_, separator, letter) {
          return separator + letter.toLocaleUpperCase("es");
        }) || usuario;
      const supervisor = String(parameters.supervisor || "").trim();
      if (vendedor.length > 200 || supervisor.length > 200) {
        return submitResponse(false, "Los nombres no deben superar los 200 caracteres.", "users-admin");
      }
      if (createdColumn < 0) {
        sheet.insertColumnAfter(headers.length);
        createdColumn = headers.length;
        sheet.getRange(1, createdColumn + 1).setValue("Fecha Alta");
        headers.push("fecha alta");
      }
      targetRow = Array(headers.length).fill("");
      const createdAt = new Date();
      targetRow[createdColumn] = createdAt.toISOString();
      targetRow[userColumn] = usuario;
      targetRow[passwordColumn] = clave;
      targetRow[roleColumn] = rol;
      if (sellerColumn >= 0) targetRow[sellerColumn] = vendedor;
      if (supervisorColumn >= 0) targetRow[supervisorColumn] = supervisor;
      const nextRow = sheet.getLastRow() + 1;
      if (nextRow > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 1);
      PropertiesService.getScriptProperties().setProperty(userAuthKey_(usuario), Utilities.getUuid());
      sheet.getRange(nextRow, 1, 1, headers.length).setNumberFormat("@")
        .setValues([targetRow.map(userSheetText_)]);
      sheet.getRange(nextRow, createdColumn + 1).setNumberFormat("dd/MM/yyyy HH:mm:ss").setValue(createdAt);
    } else {
      const index = matchingIndexes[0];
      targetRow = rows[index].slice();
      const previousRole = normalizeUserRole_(targetRow[roleColumn]);
      if (parameters.rolAnterior !== undefined && (normalizeUserRole_(parameters.rolAnterior) || String(parameters.rolAnterior)) !==
          (previousRole || targetRow[roleColumn].trim())) {
        return submitResponse(false, "El rol cambió desde que abriste la lista. Actualizá la lista antes de guardar.", "users-admin");
      }
      const otherAdministrators = rows.some(function (row, rowIndex) {
        return rowIndex !== index && isActiveUserRow_(row, headers) && row[userColumn].trim() && row[passwordColumn] &&
          canManageUsers_(row[roleColumn]);
      });
      if (canManageUsers_(previousRole) && !canManageUsers_(rol) && !otherAdministrators) {
        return submitResponse(false, "Debe quedar al menos un usuario activo con rol Gerencia o Backoffice.", "users-admin");
      }
      if (rol !== previousRole || clave) {
        PropertiesService.getScriptProperties().setProperty(userAuthKey_(usuario), Utilities.getUuid());
      }
      if (rol !== previousRole) {
        sheet.getRange(index + 2, roleColumn + 1).setNumberFormat("@").setValue(rol);
        targetRow[roleColumn] = rol;
      }
      if (clave) sheet.getRange(index + 2, passwordColumn + 1).setNumberFormat("@").setValue(userSheetText_(clave));
    }
    SpreadsheetApp.flush();
    return submitResponse(true, creating ? "Usuario creado." : "Usuario actualizado.", "users-admin", [], {
      action: parameters.action,
      user: publicUser(targetRow),
      sessionInvalidated: !getAuthSession(parameters.sessionToken)
    });
  } catch (error) {
    console.error("No se pudo completar la administración de usuarios.");
    return submitResponse(false, "No se pudieron guardar o cargar los usuarios. Revisá los permisos y encabezados de la planilla.", "users-admin");
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

function hasBuildingRole(token) {
  const session = getAuthSession(token);
  return Boolean(session && (["Edificios", "Full"].includes(normalizeUserRole_(session.rol)) || hasSupervisorRole_(session.rol)));
}

function login(parameters) {
  let usuario = String(parameters.usuario || "").trim();
  const clave = String(parameters.clave || "");
  if (!usuario || !clave || usuario.length > 200 || clave.length > 500) {
    return submitResponse(false, "Ingresá un usuario y una clave válidos.", "auth-login");
  }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const cache = CacheService.getScriptCache();
    const attemptKey = "login-attempt:" + Utilities.base64EncodeWebSafe(
      Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, usuario.toLowerCase()));
    const storedAttempt = JSON.parse(cache.get(attemptKey) || "null");
    const attempt = storedAttempt && storedAttempt.until > Date.now()
      ? storedAttempt : { count: 0, until: Date.now() + 900000 };
    if (attempt.count >= 10) {
      return submitResponse(false, "Demasiados intentos. Intentá nuevamente en 15 minutos.", "auth-login");
    }
    const sheet = SpreadsheetApp.openById(SELLERS_SPREADSHEET_ID).getSheets().find(function (candidate) {
      return candidate.getSheetId() === SELLERS_SHEET_ID;
    });
    const lastRow = sheet ? sheet.getLastRow() : 0;
    if (lastRow < 2) throw new Error("No hay usuarios configurados.");
    const rows = sheet.getRange(1, 1, lastRow, sheet.getLastColumn()).getDisplayValues();
    const headers = rows.shift()
      .map(function (value) { return value.trim().toLowerCase(); });
    const userColumn = headers.indexOf("usuario");
    const passwordColumn = headers.indexOf("clave");
    const roleColumn = headers.indexOf("rol");
    if (userColumn < 0 || passwordColumn < 0 || roleColumn < 0) throw new Error("Faltan las columnas Usuario, Clave y Rol.");
    const matches = rows.filter(function (row) {
      return row[userColumn].trim().toUpperCase() === usuario.toUpperCase() && isActiveUserRow_(row, headers);
    });
    if (matches.length !== 1 || !matches[0][passwordColumn] || matches[0][passwordColumn] !== clave) {
      attempt.count += 1;
      cache.put(attemptKey, JSON.stringify(attempt), Math.max(1, Math.ceil((attempt.until - Date.now()) / 1000)));
      return submitResponse(false, "Usuario o clave incorrectos.", "auth-login");
    }
    let lastLoginColumn = headers.indexOf("último inicio de sesión");
    if (lastLoginColumn < 0) {
      sheet.insertColumnAfter(headers.length);
      lastLoginColumn = headers.length;
      sheet.getRange(1, lastLoginColumn + 1).setValue("Último inicio de sesión");
    }
    sheet.getRange(rows.indexOf(matches[0]) + 2, lastLoginColumn + 1)
      .setNumberFormat("dd/MM/yyyy HH:mm:ss").setValue(new Date());
    SpreadsheetApp.flush();
    cache.remove(attemptKey);
    usuario = matches[0][userColumn].trim();
    const token = Utilities.getUuid() + Utilities.getUuid();
    const nameColumn = headers.indexOf("vendedor");
    const nombre = nameColumn >= 0 ? matches[0][nameColumn].trim() || usuario : usuario;
    const session = {
      usuario: usuario,
      nombre: nombre,
      rol: normalizeUserRole_(matches[0][roleColumn]) || matches[0][roleColumn].trim(),
      authVersion: getUserAuthVersion_(usuario),
      expiresAt: Date.now() + 20 * 60 * 1000
    };
    cache.put("auth:" + token, JSON.stringify(session), 20 * 60);
    return submitResponse(true, "Bienvenido.", "auth-login", [], {
      token: token, usuario: usuario, nombre: session.nombre, rol: session.rol, expiresAt: session.expiresAt
    });
  } catch (error) {
    console.error("No se pudo validar el acceso.");
    return submitResponse(false, "No se pudo iniciar sesión. Revisá los permisos y las columnas Usuario, Clave y Rol de la planilla.", "auth-login");
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function readSellers(requiredRole) {
  requiredRole = requiredRole ? (normalizeUserRole_(requiredRole) || requiredRole) : "";
  const spreadsheet = SpreadsheetApp.openById(SELLERS_SPREADSHEET_ID);
  const sheet = spreadsheet.getSheets().find(function (candidate) {
    return candidate.getSheetId() === SELLERS_SHEET_ID;
  });
  if (!sheet || sheet.getLastRow() < 2) {
    throw new Error("No hay vendedores disponibles en la planilla.");
  }
  if (sheet.getRange(1, 1).getDisplayValue().trim().toLowerCase() !== "vendedor") {
    throw new Error("La columna A debe tener el encabezado Vendedor.");
  }
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  const roleColumn = headers.findIndex(function (header) { return header.trim().toLowerCase() === "rol"; });
  if (requiredRole && roleColumn < 0) throw new Error("Falta la columna Rol para filtrar vendedores.");
  const sellerRoles = ["Edificios", "Externos"].includes(requiredRole) ? [requiredRole, "Full"] : [requiredRole];
  const sellers = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getDisplayValues()
    .filter(function (row) { return isActiveUserRow_(row, headers); })
    .filter(function (row) { return !requiredRole || sellerRoles.includes(normalizeUserRole_(row[roleColumn])); })
    .map(function (row) { return row[0].trim(); })
    .filter(Boolean);
  const uniqueSellers = Array.from(new Set(sellers));
  if (!uniqueSellers.length) {
    throw new Error("No hay vendedores disponibles en la planilla.");
  }
  return uniqueSellers;
}

function getSellers(parameters) {
  try {
    const requestedRole = String(parameters && parameters.rolVendedor || "").trim();
    const role = normalizeUserRole_(requestedRole);
    if (requestedRole && !role) throw new Error("El rol solicitado no es válido.");
    const options = { rolVendedor: role };
    if (role === "Edificios" && parameters.opcionesAuditoria === "supervisores") {
      const actor = getAuthSession(parameters.sessionToken);
      if (!actor || !["Gerencia", "Backoffice"].includes(normalizeUserRole_(actor.rol))) {
        return submitResponse(false, "Tu rol no puede seleccionar un supervisor en Auditoría.", "auth-forbidden");
      }
      options.supervisoresAuditoria = readSellers("Supervisor");
    }
    const formOptions = role === "Edificios" ? parameters.opcionesEdificioNuevo : "";
    if (formOptions === "supervisores" || formOptions === "todos") {
      options.supervisores = Array.from(new Set(readBuildingSupervisorNames_().values())).sort(function (a, b) {
        return a.localeCompare(b, "es");
      });
    }
    const sellers = formOptions === "supervisores" ? [] : readSellers(role);
    return submitResponse(true, "Vendedores cargados.", "edificio-sellers", sellers, options);
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudieron cargar los vendedores. Revisá los permisos de la planilla.", "edificio-sellers", []);
  }
}

function readSellerSupervisors_() {
  const supervisors = new Map();
  try {
    const sheet = SpreadsheetApp.openById(SELLERS_SPREADSHEET_ID).getSheets().find(function (candidate) {
      return candidate.getSheetId() === SELLERS_SHEET_ID;
    });
    if (!sheet || sheet.getLastRow() < 2) return supervisors;
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0]
      .map(function (header) { return header.trim().toLowerCase(); });
    const sellerColumn = headers.indexOf("vendedor");
    const supervisorColumn = headers.indexOf("supervisor");
    if (sellerColumn < 0 || supervisorColumn < 0) return supervisors;
    sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getDisplayValues().forEach(function (row) {
      const seller = row[sellerColumn].trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
      const supervisor = row[supervisorColumn].trim();
      if (seller && supervisor) supervisors.set(seller, supervisor);
    });
  } catch (error) {
    console.error("No se pudieron cargar los supervisores de vendedores.");
  }
  return supervisors;
}

function supervisorNameKey_(name) {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es")
    .replace(/[,.]/g, " ").trim().split(/\s+/).sort().join(" ");
}

function readBuildingSupervisorNames_() {
  const names = new Map([["edificios", "Edificios"]]);
  EXTERNAL_SUPERVISORS.forEach(function (fullName, shortName) {
    const aliases = BUILDING_SUPERVISOR_ALIASES.get(shortName) || [];
    [fullName, shortName, ...aliases].forEach(function (alias) {
      names.set(supervisorNameKey_(alias), fullName);
    });
  });
  readSellerSupervisors_().forEach(function (supervisor) {
    const key = supervisorNameKey_(supervisor);
    if (key && !names.has(key)) names.set(key, supervisor.trim().replace(/\s+/g, " "));
  });
  return names;
}

function findBuildingRow(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return -1;
  }

  const idColumn = HEADERS.indexOf("ID") + 1;
  return sheet.getRange(2, idColumn, lastRow - 1, 1).getDisplayValues()
    .map(function (row) { return row[0].trim(); })
    .indexOf(id);
}

function normalizeSearchDate(value, timeZone) {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime())
      ? Utilities.formatDate(value, timeZone, "yyyy-MM-dd") : "";
  }
  const text = String(value || "").trim();
  const localDate = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)?$/.exec(text);
  const isoDateTime = /^(\d{4}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d)?$/.exec(text);
  const isoDate = localDate
    ? localDate[3] + "-" + localDate[2].padStart(2, "0") + "-" + localDate[1].padStart(2, "0")
    : isoDateTime ? isoDateTime[1] : "";
  if (!isoDate) return "";
  const date = new Date(isoDate + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === isoDate
    ? isoDate : "";
}

function normalizeSheetTime_(value, timeZone) {
  if (value instanceof Date) return Utilities.formatDate(value, timeZone, "HH:mm");
  const match = /[T ]((?:[01]?\d|2[0-3]):[0-5]\d)(?::[0-5]\d)?$/.exec(String(value).trim());
  return match ? match[1].padStart(5, "0") : "";
}

function formatRecordDate_(value, timeZone) {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? Utilities.formatDate(value, timeZone, "dd/MM/yyyy HH:mm:ss") : "";
  }
  const text = String(value || "").trim();
  const match = /^(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})(?:[ T]((?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?))?$/.exec(text);
  const date = match && normalizeSearchDate(match[1]);
  if (!date) return text;
  const time = match[2] ? " " + match[2].split(":").map(function (part) { return part.padStart(2, "0"); }).join(":") : "";
  return date.split("-").reverse().join("/") + time;
}

function normalizeNextVisit_(value, timeZone) {
  const date = normalizeSearchDate(value, timeZone);
  if (!date) return "";
  const time = normalizeSheetTime_(value, timeZone);
  // Older date-only cells can be stored by Sheets as a Date at midnight.
  if (!time || (value instanceof Date && time === "00:00")) return date;
  return date + "T" + time;
}

function formatNextVisit_(value) {
  const [date, time] = normalizeNextVisit_(value).split("T");
  return date ? date.split("-").reverse().join("/") + (time ? " " + time : "") : value;
}

function getBuildingReadSheet_(spreadsheet) {
  const existing = ensureSheetSchema(spreadsheet, true);
  if (existing) return existing;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const sheet = ensureSheetSchema(spreadsheet);
    SpreadsheetApp.flush();
    return sheet;
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function searchBuildings(parameters) {
  const isListing = parameters.action === "listarEdificios";
  const responseType = isListing ? "edificio-list" : "consulta-search";
  const criterion = String(parameters.criterio || "").trim();
  const rawQuery = String(parameters.busqueda || "").trim();
  const query = rawQuery.toLowerCase();
  const isIdSearch = criterion === "id";
  const isVisitSearch = criterion === "fechaProximaVisita";
  const isLoadDateSearch = criterion === "fechaCarga";
  const isDateSearch = isVisitSearch || isLoadDateSearch;
  if (!isListing && isDateSearch && (!query || normalizeSearchDate(query) !== query)) {
    const message = isLoadDateSearch ? "Seleccioná una fecha de carga válida." : "Seleccioná una fecha válida para buscar próximas visitas.";
    return submitResponse(false, message, responseType, []);
  }
  if (!isListing && (!query || !["nombre", "direccion", "fechaProximaVisita", "fechaCarga", "id"].includes(criterion))) {
    return submitResponse(false, "Ingresá un criterio y un texto para buscar.", responseType, []);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = getBuildingReadSheet_(spreadsheet);
    const lastRow = sheet.getLastRow();
    const matchingIndex = isIdSearch ? findBuildingRow(sheet, rawQuery) : -1;
    const rows = isIdSearch
      ? (matchingIndex >= 0 ? sheet.getRange(matchingIndex + 2, 1, 1, HEADERS.length).getDisplayValues() : [])
      : lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getDisplayValues()
      : [];
    const nameColumn = HEADERS.indexOf("NOMBRE EDIFICIO");
    const streetColumn = HEADERS.indexOf("CALLE");
    const heightColumn = HEADERS.indexOf("ALTURA");
    const towersColumn = HEADERS.indexOf("TORRES");
    const floorsColumn = HEADERS.indexOf("PISOS");
    const lotsColumn = HEADERS.indexOf("DEPTOS");
    const idColumn = HEADERS.indexOf("ID");
    const visitColumn = HEADERS.indexOf("FECHA PROXIMA VISITA");
    const visitDates = (isVisitSearch || isListing) && rows.length
      ? sheet.getRange(2, visitColumn + 1, rows.length, 1).getValues() : [];
    const surveyDates = (isLoadDateSearch || isListing) && rows.length
      ? sheet.getRange(2, HEADERS.indexOf("FECHA") + 1, rows.length, 1).getValues() : [];
    const timeZone = isDateSearch || isListing ? spreadsheet.getSpreadsheetTimeZone() : "";
    const today = isListing ? Utilities.formatDate(new Date(), timeZone, "yyyy-MM-dd") : "";
    const sellerSupervisors = isListing && rows.length ? readSellerSupervisors_() : new Map();
    const includeVisitHistory = !isListing && parameters.incluirHistorialVisitas === "si";
    const matches = rows.reduce(function (results, row, rowIndex) {
      const nombre = row[nameColumn].trim();
      const direccion = [row[streetColumn].trim(), row[heightColumn].trim()]
        .filter(Boolean)
        .join(" ");
      const id = row[idColumn].trim();
      const value = criterion === "nombre" ? nombre : direccion;
      const matchesQuery = isListing || (isIdSearch ? id === rawQuery : isDateSearch
        ? normalizeSearchDate((isVisitSearch ? visitDates : surveyDates)[rowIndex][0], timeZone) === query
        : value.toLowerCase().includes(query));
      if (id && matchesQuery) {
        const result = {
          id: id,
          nombre: nombre,
          direccion: direccion,
          torres: row[towersColumn].trim(),
          pisos: row[floorsColumn].trim(),
          deptos: row[lotsColumn].trim(),
          lotes: row[lotsColumn].trim(),
          vendedor: row[HEADERS.indexOf("VENDEDOR")].trim(),
          fechaProximaVisita: formatNextVisit_(row[visitColumn].trim())
        };
        if (isListing) {
          const surveyDate = surveyDates[rowIndex][0];
          result.visitaHoy = normalizeSearchDate(visitDates[rowIndex][0], timeZone) === today;
          result.fechaRelevamiento = normalizeSearchDate(surveyDate, timeZone);
          result.horaRelevamiento = result.fechaRelevamiento ? normalizeSheetTime_(surveyDate, timeZone) : "";
          result.puntoBonificado = row[HEADERS.indexOf("PUNTO BONIFICADO?")].trim();
          result.cableado = row[HEADERS.indexOf("CABLEADO")].trim();
          result.supervisor = String(row[HEADERS.indexOf("SUPERVISOR")] || "").trim() ||
            sellerSupervisors.get(result.vendedor.replace(/\s+/g, " ").toLocaleLowerCase("es")) || "";
        }
        if (includeVisitHistory) {
          result.cantidadVisitas = row[HEADERS.indexOf(VISIT_COUNT_HEADER)].trim() || "0";
          result.historialVisitas = getVisitHistory_(
            row[HEADERS.indexOf(VISIT_HISTORY_HEADER)],
            row[HEADERS.indexOf(LAST_BUILDING_EDIT_HEADER)],
            row[HEADERS.indexOf(LAST_BUILDING_FOLLOW_UP_HEADER)]
          ).reverse();
        }
        const contactColumns = ["ADMINISTRADOR", "CARGO", "TELEFONO", "CORREO"].map(function (header) {
          return getContactValues(row[HEADERS.indexOf(header)]);
        });
        result.contactos = Array.from({ length: Math.max.apply(null, contactColumns.map(function (values) {
          return values.length;
        })) }, function (_, index) {
          return {
            nombre: contactColumns[0][index] || "",
            cargo: contactColumns[1][index] || "",
            telefono: contactColumns[2][index] || "",
            correo: contactColumns[3][index] || ""
          };
        }).filter(function (contact) {
          return contact.nombre || contact.cargo || contact.telefono || contact.correo;
        });
        FOLLOW_UP_FIELDS.forEach(function (field, index) {
          result[field.parameter] = row[HEADERS.indexOf(field.header)].trim();
          if (!isListing) result[field.parameter + "ModificadoPor"] = row[HEADERS.indexOf(FOLLOW_UP_AUTHOR_HEADERS[index])].trim();
        });
        results.push(result);
      }
      return results;
    }, []);
    const message = matches.length
      ? "Se encontraron " + matches.length + " coincidencias."
      : (isVisitSearch ? "Sin visitas programadas." : "No se encontraron edificios.");

    return submitResponse(true, message, responseType, matches, isListing ? {
      total: matches.length,
      visitasHoy: matches.filter(function (building) { return building.visitaHoy; }).length,
      fechaHoy: today
    } : undefined);
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudo buscar en la planilla.", responseType, []);
  }
}

function getBuildingForEdit(parameters) {
  const id = String(parameters.idEdificio || "").trim();
  if (!id) {
    return submitResponse(false, "Falta el ID del edificio.", "edificio-edit-load", [], null);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = getBuildingReadSheet_(spreadsheet);
    const matchingIndex = findBuildingRow(sheet, id);
    if (matchingIndex === -1) {
      return submitResponse(false, "No se encontró un edificio con ese ID.", "edificio-edit-load", [], null);
    }

    const rowNumber = matchingIndex + 2;
    const row = sheet.getRange(rowNumber, 1, 1, HEADERS.length).getDisplayValues()[0];
    function getValue(header) {
      return row[HEADERS.indexOf(header)].trim();
    }
    const nextVisitDate = sheet.getRange(rowNumber, HEADERS.indexOf("FECHA PROXIMA VISITA") + 1).getValue();
    const record = {
      id: id,
      nombreEdificio: getValue("NOMBRE EDIFICIO"),
      tipoProyecto: getValue("TIPO DE PROYECTO"),
      observacionesEdicion: getValue(EDIT_OBSERVATIONS_HEADER),
      cableado: getValue("CABLEADO"),
      puntoBonificado: getValue("PUNTO BONIFICADO?"),
      gestionRealizada: getValue(MANAGEMENT_HEADER),
      pisoCaja: getValue("PISO CAJA"),
      puertosLibres: getValue("PUERTOS LIBRES"),
      acronimo: getValue("ACRONIMO") || "Sin Verificar",
      acronimoTexto: getValue("TEXTO ACRONIMO"),
      fechaProximaVisita: normalizeNextVisit_(nextVisitDate, spreadsheet.getSpreadsheetTimeZone())
    };

    return submitResponse(true, "Edificio cargado.", "edificio-edit-load", [], record);
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudo cargar el edificio.", "edificio-edit-load", [], null);
  }
}

function getVisitHistory_(history, lastEdit, lastFollowUp) {
  if (history) return history.split("\n").filter(Boolean);

  // Older records only have the most recent edit and follow-up.
  function sortKey(entry) {
    const date = entry.slice(0, 10).split("/");
    return date.reverse().join("-") + entry.slice(10, 19);
  }
  return [lastEdit, lastFollowUp].filter(Boolean).sort(function (a, b) {
    return sortKey(a).localeCompare(sortKey(b));
  }).map(function (entry) { return entry.replace(" — ", " - "); });
}

function saveBuildingChange_(sheet, rowNumber, actor, timeZone, modificationHeader, writeChanges) {
  const username = String(actor.usuario || "").trim();
  if (!username) throw new Error("No se pudo identificar al usuario de la modificación.");

  const visitCountCell = sheet.getRange(rowNumber, HEADERS.indexOf(VISIT_COUNT_HEADER) + 1);
  const currentValue = visitCountCell.getValue();
  const currentVisitCount = currentValue === "" ? 0 : Number(currentValue);
  if (!Number.isSafeInteger(currentVisitCount) || currentVisitCount < 0 ||
      !Number.isSafeInteger(currentVisitCount + 1)) {
    throw new Error("El contador de visitas del edificio no es un entero no negativo válido.");
  }

  const historyCell = sheet.getRange(rowNumber, HEADERS.indexOf(VISIT_HISTORY_HEADER) + 1);
  const savedHistory = historyCell.getDisplayValue();
  const history = savedHistory ? getVisitHistory_(savedHistory) : getVisitHistory_(
    "",
    sheet.getRange(rowNumber, HEADERS.indexOf(LAST_BUILDING_EDIT_HEADER) + 1).getDisplayValue(),
    sheet.getRange(rowNumber, HEADERS.indexOf(LAST_BUILDING_FOLLOW_UP_HEADER) + 1).getDisplayValue()
  );
  const modifiedAt = new Date();
  const formattedDate = formatRecordDate_(modifiedAt, timeZone);
  const modification = formattedDate + " — " + username;
  const visitor = String(actor.nombre || "").replace(/\s+/g, " ").trim() || username;
  history.push(formattedDate + " - " + visitor);
  writeChanges(modifiedAt);
  historyCell.setValue(history.join("\n"));
  sheet.getRange(rowNumber, HEADERS.indexOf(modificationHeader) + 1).setValue(modification);
  visitCountCell.setValue(currentVisitCount + 1);
}

function getBuildingTechnicalSheet(parameters) {
  const id = String(parameters.idEdificio || "").trim();
  if (!id) {
    return submitResponse(false, "Falta el ID del edificio.", "edificio-technical-sheet", [], null);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = getBuildingReadSheet_(spreadsheet);
    const matchingIndex = findBuildingRow(sheet, id);
    if (matchingIndex === -1) {
      return submitResponse(false, "No se encontró un edificio con ese ID.", "edificio-technical-sheet", [], null);
    }

    const rowNumber = matchingIndex + 2;

    const row = sheet.getRange(rowNumber, 1, 1, HEADERS.length).getDisplayValues()[0];
    function getValue(header) {
      return row[HEADERS.indexOf(header)].trim();
    }
    const latitude = getValue("LATITUD");
    const longitude = getValue("LONGITUD");
    const record = {
      fecha: formatRecordDate_(sheet.getRange(rowNumber, HEADERS.indexOf("FECHA") + 1, 1, 1).getValues()[0][0], spreadsheet.getSpreadsheetTimeZone()),
      vendedor: getValue("VENDEDOR"),
      supervisor: getValue("SUPERVISOR"),
      nombreEdificio: getValue("NOMBRE EDIFICIO"),
      tipoProyecto: getValue("TIPO DE PROYECTO"),
      direccion: [getValue("CALLE"), getValue("ALTURA")].filter(Boolean).join(" "),
      coordenadas: latitude && longitude ? latitude + ", " + longitude : getPlusCodeFromMapUrl_(getValue("GOOGLE MAPS")),
      googleMaps: getValue("GOOGLE MAPS"),
      torres: getValue("TORRES"),
      pisos: getValue("PISOS"),
      lotes: getValue("DEPTOS"),
      cantidadVisitas: getValue(VISIT_COUNT_HEADER) || "0",
      administrador: getValue("ADMINISTRADOR"),
      cargo: getValue("CARGO"),
      telefono: getValue("TELEFONO"),
      correo: getValue("CORREO"),
      presenciaCompetencia: getValue("PRESENCIA DE COMPETENCIA"),
      empresa: getValue("EMPRESA"),
      promocionCompetencia: getValue("PROMOCION DE LA COMPETENCIA"),
      cableado: getValue("CABLEADO"),
      puntoBonificado: getValue("PUNTO BONIFICADO?"),
      gestionRealizada: getValue(MANAGEMENT_HEADER),
      pisoCaja: getValue("PISO CAJA"),
      puertosLibres: getValue("PUERTOS LIBRES"),
      observaciones: getValue("OBSERVACIONES"),
      ventaFueraZona: getValue("VENTA FUERA DE ZONA") || "No",
      acronimo: getValue("ACRONIMO") || "Sin Verificar",
      acronimoTexto: getValue("TEXTO ACRONIMO"),
      observacionesEdicion: getValue(EDIT_OBSERVATIONS_HEADER),
      ultimaEdicion: getValue(LAST_BUILDING_EDIT_HEADER),
      ultimoSeguimiento: getValue(LAST_BUILDING_FOLLOW_UP_HEADER)
    };
    const modificationDates = sheet.getRange(rowNumber, HEADERS.indexOf(FOLLOW_UP_DATE_HEADERS[0]) + 1,
      1, FOLLOW_UP_DATE_HEADERS.length).getValues()[0];
    FOLLOW_UP_FIELDS.forEach(function (field, index) {
      record[field.parameter] = getValue(field.header);
      record[field.parameter + "ModificadoPor"] = getValue(FOLLOW_UP_AUTHOR_HEADERS[index]);
      const modifiedAt = modificationDates[index];
      record[field.parameter + "Modificado"] = formatRecordDate_(modifiedAt, spreadsheet.getSpreadsheetTimeZone());
    });

    return submitResponse(true, "Ficha técnica cargada.", "edificio-technical-sheet", [], record);
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudo cargar la ficha técnica.", "edificio-technical-sheet", [], null);
  }
}

function getBuildingData(parameters) {
  const vendedor = String(parameters.vendedor || "").trim();
  const nombreEdificio = String(parameters.nombreEdificio || "").trim();
  const calle = String(parameters.calle || "").trim();
  const altura = String(parameters.altura || "").trim();
  const coordinates = parseCoordinatePair(parameters.coordenadas);
  const googleMaps = coordinates.plusCode
    ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(coordinates.plusCode)
    : String(parameters.googleMaps || "").trim();
  const latitud = coordinates.latitud;
  const longitud = coordinates.longitud;
  const torres = parseNonNegativeInteger(parameters.torres);
  const pisos = parseNonNegativeInteger(parameters.pisos);
  const deptos = parseNonNegativeInteger(parameters.deptos);
  const administrators = getContactValues(parameters.administrador);
  const cargos = getContactValues(parameters.cargo);
  const telephones = getContactValues(parameters.telefono);
  const emails = getContactValues(parameters.correo);
  const contactCount = Math.max(administrators.length, cargos.length, telephones.length, emails.length);
  [administrators, cargos, telephones, emails].forEach(function (values) {
    while (values.length < contactCount) {
      values.push("");
    }
  });
  const presenciaCompetencia = String(parameters.presenciaCompetencia || "").trim();
  const empresa = String(parameters.empresa || "").trim();
  const observaciones = String(parameters.observaciones || "").trim();

  return {
    vendedor: vendedor,
    nombreEdificio: nombreEdificio,
    tipoProyecto: String(parameters.tipoProyecto || "").trim(),
    calle: calle,
    calleTransversal: String(parameters.calleTransversal || "").trim(),
    altura: altura,
    googleMaps: googleMaps,
    latitud: latitud,
    longitud: longitud,
    torres: torres,
    pisos: pisos,
    deptos: deptos,
    administrador: administrators.join("\n"),
    cargo: cargos.join("\n"),
    telefono: telephones.join("\n"),
    correo: emails.join("\n"),
    cargos: cargos,
    telefonos: telephones,
    emails: emails,
    presenciaCompetencia: presenciaCompetencia,
    empresa: empresa,
    promocionCompetencia: presenciaCompetencia === "Si" && empresa
      ? String(parameters.promocionCompetencia || "").trim() : "",
    observaciones: observaciones,
    ventaFueraZona: String(parameters.ventaFueraZona || "No").trim()
  };
}

function validateBuildingData(building, sellerAssignedBySession) {
  try {
    if (!sellerAssignedBySession && !readSellers().includes(building.vendedor)) {
      return "Seleccioná un vendedor vigente de la planilla.";
    }
  } catch (error) {
    console.error(error);
    return "No se pudo validar el vendedor. Revisá los permisos de la planilla e intentá nuevamente.";
  }
  if (!building.nombreEdificio ||
      !["Si", "No"].includes(building.ventaFueraZona) ||
      !PROJECT_TYPES.includes(building.tipoProyecto) ||
      !building.calle ||
      !building.altura ||
      !["Si", "No"].includes(building.presenciaCompetencia) ||
      (building.presenciaCompetencia === "Si" && !["TIGO", "PERSONAL", "CLARO", "NEO", "COPACO", "Otros"].includes(building.empresa)) ||
      (building.presenciaCompetencia === "Si" && !COMPETITION_PROMOTIONS.includes(building.promocionCompetencia)) ||
      (building.presenciaCompetencia === "No" && building.empresa) ||
      building.torres === null ||
      building.pisos === null ||
      building.deptos === null ||
      building.cargos.some(function (value) {
        return value && !["Encargado", "Portero", "Dueño", "Administrador", "Mantenimiento"].includes(value);
      }) ||
      Number.isNaN(building.latitud) ||
      Number.isNaN(building.longitud) ||
      (building.latitud === null) !== (building.longitud === null) ||
      (building.googleMaps && !/^https:\/\/www\.google\.com\/maps\//.test(building.googleMaps))) {
    return "Revisá los campos obligatorios y los valores numéricos.";
  }

  const [primaryPhone, ...additionalPhones] = building.telefonos;
  if (!isContactPhone_(primaryPhone) || additionalPhones.some(function (phone) { return phone && !isContactPhone_(phone); })) {
    return "Ingresá un teléfono válido para el contacto principal y revisá los teléfonos adicionales.";
  }

  if (building.emails.some(function (value) {
    return value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  })) {
    return "El correo electrónico no tiene un formato válido.";
  }

  return "";
}

function getTrackingData(parameters) {
  const cableado = String(parameters.cableado || "").trim();
  const puntoBonificado = String(parameters.puntoBonificado || "").trim();
  const pisoCaja = String(parameters.pisoCaja || "").trim();
  const puertosLibresInput = String(parameters.puertosLibres || "").trim();

  return {
    cableado: cableado,
    puntoBonificado: puntoBonificado,
    gestionRealizada: Array.from(new Set(String(parameters.gestionRealizada || "").split(/\r?\n/)
      .map(function (value) { return value.trim(); }).filter(Boolean))).join("\n"),
    pisoCaja: pisoCaja,
    puertosLibresInput: puertosLibresInput,
    acronimo: cableado === "Si" ? String(parameters.acronimo || "Sin Verificar").trim() : "Sin Verificar",
    acronimoTexto: cableado === "Si" && parameters.acronimo === "Si"
      ? String(parameters.acronimoTexto || "").trim() : "",
    fechaProximaVisita: String(parameters.fechaProximaVisita || "").trim(),
    puertosLibres: cableado === "Si" ? parseNonNegativeInteger(puertosLibresInput) : null
  };
}

function validateTrackingData(tracking) {
  if (tracking.gestionRealizada.split("\n").some(function (value) {
    return value && !MANAGEMENT_OPTIONS.includes(value);
  })) {
    return "Revisá las opciones de gestión realizada.";
  }
  if (!["Sin Verificar", "Si"].includes(tracking.acronimo) ||
      (tracking.acronimo === "Si" && !tracking.acronimoTexto)) {
    return "Revisá el acrónimo de la caja.";
  }
  if (tracking.acronimoTexto.length > 15) {
    return "El acrónimo de la caja debe tener como máximo 15 caracteres.";
  }
  if (tracking.fechaProximaVisita && normalizeNextVisit_(tracking.fechaProximaVisita) !== tracking.fechaProximaVisita) {
    return "Revisá la fecha y hora de próxima visita.";
  }
  if (!["Si", "No"].includes(tracking.cableado) ||
      !["Si", "No"].includes(tracking.puntoBonificado) ||
      (tracking.cableado === "Si" && (!tracking.pisoCaja || tracking.puertosLibres === null)) ||
      (tracking.cableado === "No" && (tracking.pisoCaja || tracking.puertosLibresInput))) {
    return "Revisá los datos de seguimiento.";
  }

  return "";
}

function saveEdificioNuevo(parameters) {
  const building = getBuildingData(parameters);
  const actor = getAuthSession(parameters.sessionToken);
  const role = actor && normalizeUserRole_(actor.rol);
  if (role === "Edificios" || role === "Full") {
    building.vendedor = String(actor.nombre || actor.usuario || "").trim();
  }
  let supervisor = String(parameters.supervisor || "").trim();
  if (role === "Edificios") {
    supervisor = "Edificios";
  } else if (supervisor) {
    supervisor = readBuildingSupervisorNames_().get(supervisorNameKey_(supervisor));
    if (!supervisor) return submitResponse(false, "Seleccioná un supervisor disponible.");
  }
  const validationMessage = validateBuildingData(building, role === "Full" && Boolean(building.vendedor));
  if (validationMessage) {
    return submitResponse(false, validationMessage);
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureSheetSchema(spreadsheet);
    const id = createUniqueId(sheet);

    sheet.appendRow([
      new Date(),
      safeSheetText(building.vendedor),
      safeSheetText(building.nombreEdificio),
      building.tipoProyecto,
      safeSheetText(building.calle),
      safeSheetText(building.altura),
      safeSheetText(building.googleMaps),
      building.latitud === null ? "" : building.latitud,
      building.longitud === null ? "" : building.longitud,
      building.torres,
      building.pisos,
      building.deptos,
      safeSheetText(building.administrador),
      safeSheetText(building.cargo),
      userSheetText_(building.telefono),
      safeSheetText(building.correo),
      building.presenciaCompetencia,
      building.empresa,
      building.promocionCompetencia,
      safeSheetText(building.observaciones),
      "",
      "",
      "",
      "",
      "Sin Verificar",
      "",
      "",
      ...FOLLOW_UP_HEADERS.map(function () { return ""; }),
      ...FOLLOW_UP_DATE_HEADERS.map(function () { return ""; }),
      0,
      id,
      "",
      "",
      building.ventaFueraZona,
      safeSheetText(building.calleTransversal),
      safeSheetText(supervisor),
      "",
      "",
      ...FOLLOW_UP_AUTHOR_HEADERS.map(function () { return ""; }),
      ""
    ]);
    sheet.getRange(sheet.getLastRow(), HEADERS.indexOf("FECHA") + 1).setNumberFormat("dd/MM/yyyy HH:mm:ss");

    SpreadsheetApp.flush();
    return submitResponse(true, "Registro guardado. ID asignado: " + id);
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudo guardar el registro. Revisá los permisos y la configuración.");
  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}

function updateEdificio(parameters, actor) {
  const id = String(parameters.idEdificio || "").trim();
  const tracking = getTrackingData(parameters);
  const trackingValidationMessage = validateTrackingData(tracking);
  const observaciones = String(parameters.observacionesEdicion || "").trim();
  if (!id) {
    return submitResponse(false, "Falta el ID del edificio.");
  }
  if (trackingValidationMessage) {
    return submitResponse(false, trackingValidationMessage);
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureSheetSchema(spreadsheet);
    const matchingIndex = findBuildingRow(sheet, id);
    if (matchingIndex === -1) {
      return submitResponse(false, "No se encontró un edificio con ese ID.");
    }

    const rowNumber = matchingIndex + 2;
    const observationsColumn = HEADERS.indexOf(EDIT_OBSERVATIONS_HEADER) + 1;
    const trackingColumn = HEADERS.indexOf("CABLEADO") + 1;
    const currentObservations = sheet.getRange(rowNumber, observationsColumn).getDisplayValue().trim();
    const managementColumn = HEADERS.indexOf(MANAGEMENT_HEADER) + 1;
    const currentManagement = sheet.getRange(rowNumber, managementColumn).getDisplayValue().trim();
    const nextVisitRange = sheet.getRange(rowNumber, HEADERS.indexOf("FECHA PROXIMA VISITA") + 1);
    const timeZone = spreadsheet.getSpreadsheetTimeZone();
    const currentNextVisit = normalizeNextVisit_(nextVisitRange.getValue(), timeZone);
    const nextVisitChanged = tracking.fechaProximaVisita !== currentNextVisit;
    if (nextVisitChanged && tracking.fechaProximaVisita && !tracking.fechaProximaVisita.includes("T")) {
      return submitResponse(false, "Ingresá la hora de próxima visita.");
    }
    const currentTrackingValues = sheet.getRange(rowNumber, trackingColumn, 1, 6)
      .getDisplayValues()[0]
      .map(function (value) { return value.trim(); });
    const updatedTrackingValues = [
      tracking.cableado,
      tracking.puntoBonificado,
      tracking.pisoCaja,
      tracking.puertosLibres,
      tracking.acronimo,
      tracking.acronimoTexto
    ];
    const hasChanges = nextVisitChanged || currentObservations !== observaciones || currentManagement !== tracking.gestionRealizada ||
      currentTrackingValues.some(function (value, index) {
        return value !== String(updatedTrackingValues[index] === null ? "" : updatedTrackingValues[index]).trim();
      });

    if (hasChanges) {
      saveBuildingChange_(sheet, rowNumber, actor, timeZone, LAST_BUILDING_EDIT_HEADER, function () {
        sheet.getRange(rowNumber, observationsColumn).setValue(safeSheetText(observaciones));
        sheet.getRange(rowNumber, managementColumn).setValue(safeSheetText(tracking.gestionRealizada));
        if (nextVisitChanged) nextVisitRange.setNumberFormat("@").setValue(tracking.fechaProximaVisita);
        sheet.getRange(rowNumber, trackingColumn, 1, 6).setValues([[
          tracking.cableado,
          tracking.puntoBonificado,
          safeSheetText(tracking.pisoCaja),
          tracking.puertosLibres,
          tracking.acronimo,
          safeSheetText(tracking.acronimoTexto)
        ]]);
      });
    }

    SpreadsheetApp.flush();
    return submitResponse(true, "Edificio actualizado. ID: " + id);
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudo actualizar el edificio.");
  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}

function getContactValues(value) {
  return String(value === undefined || value === null ? "" : value)
    .split(/\r?\n/)
    .map(function (contactValue) { return contactValue.trim(); });
}

function saveConsulta(parameters, actor) {
  const id = String(parameters.idEdificio || "").trim();
  const followUpValues = FOLLOW_UP_FIELDS.map(function (field) {
    return String(parameters[field.parameter] || "").trim();
  });

  if (!id || !followUpValues[0] ||
      followUpValues.some(function (value, index) {
        return !["", "Si", "No"].includes(value) ||
          (value !== "" && index > 0 && followUpValues[index - 1] === "");
      })) {
    return submitResponse(false, "Respondé la primera etapa y completá las siguientes en orden, sin saltar etapas.", "consulta-submit");
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureSheetSchema(spreadsheet);
    const matchingIndex = findBuildingRow(sheet, id);
    if (matchingIndex === -1) {
      return submitResponse(false, "No se encontró un edificio con ese ID.", "consulta-submit");
    }

    const rowNumber = matchingIndex + 2;
    const firstFollowUpColumn = HEADERS.indexOf(FOLLOW_UP_HEADERS[0]) + 1;
    const currentFollowUpValues = sheet.getRange(rowNumber, firstFollowUpColumn, 1, followUpValues.length)
      .getDisplayValues()[0]
      .map(function (value) { return value.trim(); });
    const hasChanges = currentFollowUpValues.some(function (value, index) {
      return value !== followUpValues[index];
    });
    if (hasChanges) {
      saveBuildingChange_(sheet, rowNumber, actor, spreadsheet.getSpreadsheetTimeZone(), LAST_BUILDING_FOLLOW_UP_HEADER, function (modifiedAt) {
        const author = userSheetText_(String(actor.nombre || "").trim() || String(actor.usuario).trim());
        currentFollowUpValues.forEach(function (value, index) {
          if (value !== followUpValues[index]) {
            sheet.getRange(rowNumber, HEADERS.indexOf(FOLLOW_UP_DATE_HEADERS[index]) + 1)
              .setValue(modifiedAt)
              .setNumberFormat("dd/MM/yyyy HH:mm:ss");
            sheet.getRange(rowNumber, HEADERS.indexOf(FOLLOW_UP_AUTHOR_HEADERS[index]) + 1).setValue(author);
          }
        });
        sheet.getRange(rowNumber, firstFollowUpColumn, 1, followUpValues.length).setValues([followUpValues]);
      });
    }

    SpreadsheetApp.flush();
    return submitResponse(true, "Consulta guardada para el edificio " + id + ".", "consulta-submit");
  } catch (error) {
    console.error(error);
    return submitResponse(false, "No se pudo guardar la consulta. Revisá los permisos y la configuración.", "consulta-submit");
  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}

function ensureSheetSchema(spreadsheet, readOnly) {
  const sheet = spreadsheet.getSheets().find(function (candidate) {
    return candidate.getSheetId() === TARGET_SHEET_ID;
  });
  if (!sheet) {
    throw new Error("No se encontró la pestaña de destino gid=0.");
  }

  const needsRename = sheet.getName() !== SHEET_NAME;
  if (readOnly && needsRename) return null;
  if (needsRename) {
    const conflictingSheet = spreadsheet.getSheetByName(SHEET_NAME);
    if (conflictingSheet && conflictingSheet.getSheetId() !== TARGET_SHEET_ID) {
      conflictingSheet.setName(getArchiveSheetName(spreadsheet));
    }
    sheet.setName(SHEET_NAME);
  }

  const columnCount = sheet.getLastColumn();
  const currentHeaders = columnCount
    ? sheet.getRange(1, 1, 1, columnCount).getDisplayValues()[0]
      .map(function (header) { return header.trim().toUpperCase(); })
    : [];

  if (sameHeaders(currentHeaders, HEADERS)) {
    return sheet;
  }
  if (readOnly) return null;

  const firstModificationColumn = HEADERS_WITHOUT_MODIFICATION_DETAILS.length;
  if (currentHeaders.length >= firstModificationColumn && currentHeaders.length < HEADERS.length &&
      sameHeaders(currentHeaders, HEADERS.slice(0, currentHeaders.length))) {
    const extraColumns = HEADERS.length - sheet.getMaxColumns();
    if (extraColumns > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), extraColumns);
    const missingHeaders = HEADERS.slice(currentHeaders.length);
    sheet.getRange(1, currentHeaders.length + 1, 1, missingHeaders.length).setValues([missingHeaders]);
    return sheet;
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_SUPERVISOR)) {
    sheet.insertColumnAfter(currentHeaders.length);
    sheet.getRange(1, currentHeaders.length + 1).setValue("SUPERVISOR");
    return ensureSheetSchema(spreadsheet);
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_CROSS_STREET)) {
    sheet.insertColumnAfter(currentHeaders.length);
    sheet.getRange(1, currentHeaders.length + 1).setValue("CALLE TRANSVERSAL");
    return ensureSheetSchema(spreadsheet);
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_OUT_OF_ZONE)) {
    sheet.insertColumnAfter(currentHeaders.length);
    sheet.getRange(1, currentHeaders.length + 1).setValue("VENTA FUERA DE ZONA");
    return ensureSheetSchema(spreadsheet);
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_EDIT_OBSERVATIONS)) {
    sheet.insertColumnAfter(currentHeaders.length);
    sheet.getRange(1, currentHeaders.length + 1).setValue(EDIT_OBSERVATIONS_HEADER);
    return ensureSheetSchema(spreadsheet);
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_MANAGEMENT)) {
    sheet.insertColumnAfter(currentHeaders.length);
    sheet.getRange(1, currentHeaders.length + 1).setValue(MANAGEMENT_HEADER);
    return ensureSheetSchema(spreadsheet);
  }

  if (!currentHeaders.length && sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    return sheet;
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_FOLLOW_UP_DATES)) {
    let insertionColumn = currentHeaders.indexOf(VISIT_COUNT_HEADER);
    FOLLOW_UP_DATE_HEADERS.forEach(function (header) {
      sheet.insertColumnAfter(insertionColumn);
      insertionColumn += 1;
      sheet.getRange(1, insertionColumn).setValue(header);
    });
    return ensureSheetSchema(spreadsheet);
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_PROJECT_FIELDS)) {
    [
      { after: "NOMBRE EDIFICIO", header: "TIPO DE PROYECTO" },
      { after: "EMPRESA", header: "PROMOCION DE LA COMPETENCIA" }
    ].forEach(function (field) {
      const afterColumn = currentHeaders.indexOf(field.after) + 1;
      sheet.insertColumnAfter(afterColumn);
      sheet.getRange(1, afterColumn + 1).setValue(field.header);
      currentHeaders.splice(afterColumn, 0, field.header);
    });
    return ensureSheetSchema(spreadsheet);
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_EDIT_EXTRAS)) {
    let insertionColumn = currentHeaders.indexOf("PUERTOS LIBRES") + 1;
    EDIT_EXTRA_HEADERS.forEach(function (header) {
      sheet.insertColumnAfter(insertionColumn);
      insertionColumn += 1;
      sheet.getRange(1, insertionColumn).setValue(header);
    });
    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, HEADERS_WITHOUT_PROJECT_FIELDS.indexOf("ACRONIMO") + 1, sheet.getLastRow() - 1, 1)
        .setValue("Sin Verificar");
      sheet.getRange(2, HEADERS_WITHOUT_PROJECT_FIELDS.indexOf("FECHA PROXIMA VISITA") + 1, sheet.getLastRow() - 1, 1)
        .setNumberFormat("@");
    }
    return ensureSheetSchema(spreadsheet);
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_VISIT_COUNT)) {
    const idColumn = currentHeaders.indexOf("ID") + 1;
    sheet.insertColumnBefore(idColumn);
    sheet.getRange(1, idColumn).setValue(VISIT_COUNT_HEADER);
    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, idColumn, sheet.getLastRow() - 1, 1).setValue(0);
    }
    return ensureSheetSchema(spreadsheet);
  }

  if (sameHeaders(currentHeaders, PREVIOUS_HEADERS)) {
    const administratorColumn = currentHeaders.indexOf("ADMINISTRADOR") + 1;
    sheet.insertColumnAfter(administratorColumn);
    sheet.getRange(1, administratorColumn + 1).setValue("CARGO");
    currentHeaders.splice(administratorColumn, 0, "CARGO");
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_BONUS)) {
    const cableadoColumn = currentHeaders.indexOf("CABLEADO") + 1;
    sheet.insertColumnAfter(cableadoColumn);
    sheet.getRange(1, cableadoColumn + 1).setValue("PUNTO BONIFICADO?");
    currentHeaders.splice(cableadoColumn, 0, "PUNTO BONIFICADO?");
  }

  if (sameHeaders(currentHeaders, HEADERS_WITHOUT_FOLLOW_UP)) {
    let idColumn = currentHeaders.indexOf("ID");
    FOLLOW_UP_HEADERS.forEach(function (header) {
      sheet.insertColumnAfter(idColumn);
      sheet.getRange(1, idColumn + 1).setValue(header);
      currentHeaders.splice(idColumn, 0, header);
      idColumn += 1;
    });
    sheet.insertColumnAfter(idColumn);
    sheet.getRange(1, idColumn + 1).setValue(VISIT_COUNT_HEADER);
    return ensureSheetSchema(spreadsheet);
  }

  const isLegacySchema = LEGACY_SCHEMAS.some(function (legacyHeaders) {
    return sameHeaders(currentHeaders, legacyHeaders);
  });
  if (!isLegacySchema) {
    throw new Error("La estructura actual de Ficha no coincide con la estructura anterior esperada.");
  }

  const archive = sheet.copyTo(spreadsheet);
  archive.setName(getArchiveSheetName(spreadsheet));
  sheet.clearContents();
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  spreadsheet.setActiveSheet(sheet);
  return sheet;
}

function getArchiveSheetName(spreadsheet) {
  const baseName = "Ficha_Anterior";
  let name = baseName;
  let suffix = 2;
  while (spreadsheet.getSheetByName(name)) {
    name = baseName + "_" + suffix;
    suffix += 1;
  }
  return name;
}

function sameHeaders(actual, expected) {
  return actual.length === expected.length &&
    actual.every(function (header, index) {
      return header === expected[index];
    });
}

// Ejecutar desde el editor de Apps Script para reparar IDs duplicados existentes.
function repararIdsEdificios() {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const sheet = ensureSheetSchema(SpreadsheetApp.openById(SPREADSHEET_ID));
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    const idColumn = HEADERS.indexOf("ID") + 1;
    const ids = sheet.getRange(2, idColumn, lastRow - 1, 1).getDisplayValues()
      .map(function (row) { return row[0].trim(); });
    let nextId = createUniqueId(sheet);
    const seen = new Set();
    const changes = [];
    ids.forEach(function (id, index) {
      if (!id) return;
      if (!seen.has(id)) {
        seen.add(id);
        return;
      }
      if (!Number.isSafeInteger(nextId)) throw new Error("No se pudo asignar un ID numérico.");
      sheet.getRange(index + 2, idColumn).setValue(nextId);
      changes.push({ fila: index + 2, anterior: id, nuevo: nextId });
      seen.add(String(nextId));
      nextId += 1;
    });
    return changes;
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function createUniqueId(sheet) {
  const lastRow = sheet.getLastRow();
  const existingIds = lastRow >= 2
    ? sheet.getRange(2, HEADERS.indexOf("ID") + 1, lastRow - 1, 1).getDisplayValues()
      .map(function (row) { return row[0].trim(); })
    : [];
  const numericIds = existingIds
    .filter(function (value) { return /^\d+$/.test(value); })
    .map(function (value) { return Number(value); })
    .filter(function (value) { return Number.isSafeInteger(value); });
  const maxId = numericIds.reduce(function (currentMax, value) {
    return Math.max(currentMax, value);
  }, 0);
  const nextId = maxId + 1;

  if (!Number.isSafeInteger(nextId)) {
    throw new Error("No se pudo asignar el siguiente ID numérico.");
  }

  return nextId;
}

function parseNonNegativeInteger(value) {
  const text = String(value === undefined || value === null ? "" : value).trim();
  if (!/^\d+$/.test(text)) {
    return null;
  }

  const number = Number(text);
  return Number.isSafeInteger(number) ? number : null;
}

function parsePlusCode(value) {
  const match = String(value || "").trim().match(/^((?:[23456789CFGHJMPQRVWX]{2}){1,4})\+([23456789CFGHJMPQRVWX]{2,7})(?:\s+(.+))?$/i);
  if (!match) return "";
  const code = match[1].toUpperCase();
  const locality = String(match[3] || "").trim();
  if (code.length < 8 && !locality) return "";
  const alphabet = "23456789CFGHJMPQRVWX";
  if (code.length === 8 && (alphabet.indexOf(code[0]) > 8 || alphabet.indexOf(code[1]) > 17)) return "";
  return code + "+" + match[2].toUpperCase() + (locality ? " " + locality : "");
}

function getPlusCodeFromMapUrl_(value) {
  const match = String(value || "").match(/[?&](?:q|query)=([^&]*)/i);
  if (!match) return "";
  try { return parsePlusCode(decodeURIComponent(match[1].replace(/\+/g, " "))); }
  catch (_) { return ""; }
}

function parseCoordinatePair(value) {
  const text = String(value === undefined || value === null ? "" : value).trim();
  if (!text) {
    return { latitud: null, longitud: null };
  }
  const plusCode = parsePlusCode(text);
  if (plusCode) return { latitud: null, longitud: null, plusCode: plusCode };

  const matches = [
    text.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/),
    text.match(/@([+-]?\d+(?:\.\d+)?),([+-]?\d+(?:\.\d+)?)/),
    text.match(/!3d([+-]?\d+(?:\.\d+)?)!4d([+-]?\d+(?:\.\d+)?)/i),
    text.match(/[?&](?:q|query|ll)=([+-]?\d+(?:\.\d+)?)(?:,|%2c)([+-]?\d+(?:\.\d+)?)/i)
  ];
  const match = matches.find(function (result) { return result !== null; });
  if (!match) {
    return { latitud: NaN, longitud: NaN };
  }

  const latitud = Number(match[1]);
  const longitud = Number(match[2]);
  if (!Number.isFinite(latitud) ||
      !Number.isFinite(longitud) ||
      latitud < -90 ||
      latitud > 90 ||
      longitud < -180 ||
      longitud > 180) {
    return { latitud: NaN, longitud: NaN };
  }

  return { latitud: latitud, longitud: longitud };
}

function safeSheetText(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function submitResponse(success, message, responseType, results, record) {
  const response = JSON.stringify({
    type: responseType || "edificio-nuevo-submit",
    success: success,
    message: message,
    results: results,
    record: record
  }).replace(/</g, "\\u003c");
  // Notify the app even when it is embedded in Live Preview or another iframe.
  const html = "<!doctype html><html><body><script>(function(){var target=window.parent;while(target){target.postMessage(" +
    response +
    ", '*');if(target===target.parent)break;target=target.parent;}})();</script></body></html>";

  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
