"use strict";
// Minimal Military module for viewer-only mode
// Contains only rendering functions needed to display military from loaded maps

window.Military = (function () {
  const getTotal = reg => (reg.a > (reg.n ? 999 : 99999) ? si(reg.a) : reg.a);

  return {getTotal};
})();
