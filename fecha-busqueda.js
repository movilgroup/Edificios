function bindSearchDate(query, calendar, picker, isDateSearch) {
  function readDate() {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(query.value.trim());
    if (!match) return "";
    const isoDate = match[3] + "-" + match[2] + "-" + match[1];
    const date = new Date(isoDate + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === isoDate ? isoDate : "";
  }

  query.addEventListener("input", function () {
    if (isDateSearch()) {
      const cursorDigits = query.value.slice(0, query.selectionStart).replace(/\D/g, "").length;
      const digits = query.value.replace(/\D/g, "").slice(0, 8);
      query.value = digits.slice(0, 2) + (digits.length > 2 ? "/" + digits.slice(2, 4) : "") +
        (digits.length > 4 ? "/" + digits.slice(4) : "");
      const cursor = Math.min(query.value.length, cursorDigits + (cursorDigits > 2 ? 1 : 0) + (cursorDigits > 4 ? 1 : 0));
      query.setSelectionRange(cursor, cursor);
    }
    query.setCustomValidity("");
  });
  calendar.addEventListener("click", function () {
    picker.value = readDate();
    if (typeof picker.showPicker === "function") {
      picker.showPicker();
    } else {
      picker.focus();
      picker.click();
    }
  });
  picker.addEventListener("change", function () {
    if (!picker.value) return;
    query.value = picker.value.split("-").reverse().join("/");
    query.dispatchEvent(new Event("input"));
    query.focus();
  });
  return readDate;
}
