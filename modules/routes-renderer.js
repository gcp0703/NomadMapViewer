"use strict";
// Minimal Routes module for viewer-only mode
// Contains only rendering functions needed to display routes from loaded maps

window.Routes = (function () {
  const lineGen = d3.line().curve(d3.curveBasis);

  const getPath = route => {
    if (!route.points || route.points.length < 2) return "";

    const points = route.points.map(point => {
      if (Array.isArray(point)) return point;
      return pack.cells.p[point];
    });

    return round(lineGen(points));
  };

  return {getPath};
})();
