document.addEventListener("input", function (event) {
  const field = event.target;
  if (!field.matches?.('input[type="tel"][data-phone-input]')) return;

  const value = field.value;
  const invalidCharacters = /[^0-9+() .-]/g;
  const cleaned = value.replace(invalidCharacters, "");
  if (cleaned === value) return;

  const start = value.slice(0, field.selectionStart).replace(invalidCharacters, "").length;
  const end = value.slice(0, field.selectionEnd).replace(invalidCharacters, "").length;
  const direction = field.selectionDirection;
  field.value = cleaned;
  field.setSelectionRange(start, end, direction);
}, true);
