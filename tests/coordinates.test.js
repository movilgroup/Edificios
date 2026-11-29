function runCoordinateTests(serverSource, html) {
  const passed = [];
  function check(value, label) {
    if (!value) throw new Error(label);
    passed.push(label);
  }
  const server = new Function(serverSource + ";return {parsePlusCode,parseCoordinatePair,getBuildingData,getPlusCodeFromMapUrl_};")();
  const start = html.indexOf("    function parsePlusCode(value)");
  const end = html.indexOf("    function updateMapUrl()", start);
  const input = { value: "" };
  const browser = new Function("coordinatesInput", "document", html.slice(start, end) +
    ";return {parsePlusCode,parseCoordinates,getMapUrl};")(input, {getElementById: () => ({value:""})});
  const example = "6W6Q+XW4 Curuzú Cuatiá, Corrientes";
  for (const value of [example, "6w6q+xw4 Curuzú Cuatiá, Corrientes", "8FVC9G8F+6W", "6C8F+GG Praia, Cabo Verde"]) {
    check(Boolean(server.parsePlusCode(value)) && server.parsePlusCode(value) === browser.parsePlusCode(value), "Plus Code accepted by browser and server: " + value);
  }
  for (const value of ["6W6Q+XW4", "6W6A+XW4 Curuzú", "6W6+XW4 Curuzú", "6W6Q+X Curuzú", "WWVC9G8F+6W", "texto", "91, 181"]) {
    check(!server.parsePlusCode(value) && !browser.parsePlusCode(value), "Invalid or ambiguous Plus Code rejected: " + value);
    check(Number.isNaN(server.parseCoordinatePair(value).latitud), "Invalid coordinates cannot be saved: " + value);
  }
  input.value = example;
  const url = browser.getMapUrl();
  check(url.includes("6W6Q%2BXW4") && decodeURIComponent(url.split("query=")[1]) === example, "Maps URL preserves plus sign, accents and locality");
  const building = server.getBuildingData({coordenadas:example,googleMaps:"https://www.google.com/maps/wrong"});
  check(building.googleMaps === url && building.latitud === null && building.longitud === null, "Backend saves Plus Code in Maps link without inventing numeric coordinates");
  check(server.getPlusCodeFromMapUrl_(building.googleMaps) === example, "Technical sheet recovers saved Plus Code");
  check(server.getPlusCodeFromMapUrl_("https://www.google.com/maps/?query=%ZZ") === "", "Malformed stored link is handled safely");
  for (const value of ["-34.6037, -58.3816", "https://www.google.com/maps/@-34.6037,-58.3816,16z", "https://www.google.com/maps/?q=-34.6037,-58.3816"]) {
    const pair = server.parseCoordinatePair(value);
    const coordinates = browser.parseCoordinates(value);
    check(pair.latitud === -34.6037 && pair.longitud === -58.3816 && coordinates.latitude === pair.latitud && coordinates.longitude === pair.longitud, "Numeric coordinates and Maps links still work: " + value);
  }
  check(server.parseCoordinatePair("").latitud === null, "Coordinates remain optional");
  return passed;
}

if (typeof require === "function" && typeof module !== "undefined" && require.main === module) {
  const fs = require("node:fs");
  const path = require("node:path");
  const root = path.join(__dirname, "..");
  const results = runCoordinateTests(fs.readFileSync(path.join(root, "Code.gs"), "utf8"), fs.readFileSync(path.join(root, "EdificioNuevo.html"), "utf8"));
  console.log(results.length + " checks passed.");
}
