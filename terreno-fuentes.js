function bindTerrainSources(prefix, onChange) {
  const surveys = document.getElementById(prefix + "-surveys");
  const commercial = document.getElementById(prefix + "-commercial");
  const status = document.getElementById(prefix + "-source-status");
  let commercialAvailable = false;

  surveys.addEventListener("change", onChange);
  commercial.addEventListener("change", onChange);
  window.addEventListener("terrain-load-state", function (event) {
    const state = event.detail;
    commercialAvailable = state.includesCommercial === true;
    surveys.disabled = state.pending || Boolean(state.error);
    commercial.disabled = !commercialAvailable;
    const missingCommercial = state.includesCommercial === false && !state.pending && !state.error;
    if (missingCommercial) commercial.checked = false;
    status.hidden = !missingCommercial;
    status.textContent = missingCommercial ? "Actualizá el servicio de datos para consultar Desembarco." : "";
  });

  return {
    get commercialAvailable() { return commercialAvailable; },
    get hasSelection() { return surveys.checked || commercial.checked; },
    includes(record) { return record.tipo === "desembarco" ? commercial.checked : surveys.checked; }
  };
}
