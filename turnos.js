(function () {
  "use strict";
  const shifts = { morning: ["08:00", "13:00"], afternoon: ["14:00", "22:00"] };

  window.relevamientoEnTurno = function (time, shiftName) {
    const shift = shifts[shiftName];
    return !shift || (time >= shift[0] && time <= shift[1]);
  };
})();
