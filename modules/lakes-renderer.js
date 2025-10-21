"use strict";
// Minimal Lakes module for viewer-only mode
// Contains only utility functions needed for Features module

window.Lakes = (function () {
  const getHeight = feature => {
    const heights = feature.shoreline.map(cell => pack.cells.h[cell]);
    return d3.min(heights);
  };

  const getName = feature => {
    const id = feature.shoreline[0];
    return Names.getCulture(pack.cells.culture[id]);
  };

  return {getHeight, getName};
})();
