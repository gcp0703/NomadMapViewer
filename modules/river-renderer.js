"use strict";
// Minimal Rivers module for viewer-only mode
// Contains only rendering functions needed to display rivers from loaded maps

window.Rivers = (function () {
  const FLUX_FACTOR = 500;
  const MAX_FLUX_WIDTH = 1;
  const LENGTH_STEP_WIDTH = 0.4;
  const LENGTH_PROGRESSION = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2, 2.2, 2.4];

  // Get border point for rivers ending at edge
  const getBorderPoint = i => {
    const [x, y] = pack.cells.p[i];
    const min = Math.min(y, graphHeight - y, x, graphWidth - x);
    if (min === y) return [x, 0];
    else if (min === graphHeight - y) return [x, graphHeight];
    else if (min === x) return [0, y];
    return [graphWidth, y];
  };

  // Get river points from cells
  const getRiverPoints = (riverCells, riverPoints) => {
    if (riverPoints) return riverPoints;

    const {p} = pack.cells;
    return riverCells.map((cell, i) => {
      if (cell === -1) return getBorderPoint(riverCells[i - 1]);
      return p[cell];
    });
  };

  // Calculate width offset for river rendering
  const getOffset = ({flux, pointIndex, widthFactor, startingWidth}) => {
    if (pointIndex === 0) return startingWidth;

    const fluxWidth = Math.min(flux ** 0.7 / FLUX_FACTOR, MAX_FLUX_WIDTH);
    const lengthWidth = pointIndex * LENGTH_STEP_WIDTH + (LENGTH_PROGRESSION[pointIndex] || LENGTH_PROGRESSION.at(-1));
    return widthFactor * (lengthWidth + fluxWidth) + startingWidth;
  };

  // Add meandering to river points
  const addMeandering = function (riverCells, riverPoints = null, meandering = 0.5) {
    const {fl, h} = pack.cells;
    const meandered = [];
    const lastStep = riverCells.length - 1;
    const points = getRiverPoints(riverCells, riverPoints);
    let step = h[riverCells[0]] < 20 ? 1 : 10;

    for (let i = 0; i <= lastStep; i++, step++) {
      const cell = riverCells[i];
      const isLastCell = i === lastStep;

      const [x1, y1] = points[i];

      meandered.push([x1, y1, fl[cell]]);
      if (isLastCell) break;

      const nextCell = riverCells[i + 1];
      const [x2, y2] = points[i + 1];

      if (nextCell === -1) {
        meandered.push([x2, y2, fl[cell]]);
        break;
      }

      const dist2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
      if (dist2 <= 25 && riverCells.length >= 6) continue;

      const meander = meandering + 1 / step + Math.max(meandering - step / 100, 0);
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const sinMeander = Math.sin(angle) * meander;
      const cosMeander = Math.cos(angle) * meander;

      const xm = (x1 + x2) / 2 + cosMeander;
      const ym = (y1 + y2) / 2 - sinMeander;

      meandered.push([xm, ym, fl[cell]]);
    }

    return meandered;
  };

  // Generate SVG path for river
  const getRiverPath = (points, widthFactor, startingWidth) => {
    const lineGen = d3.line().curve(d3.curveCatmullRom.alpha(0.1));
    const riverPointsLeft = [];
    const riverPointsRight = [];
    let flux = 0;

    for (let pointIndex = 0; pointIndex < points.length; pointIndex++) {
      const [x0, y0] = points[pointIndex - 1] || points[pointIndex];
      const [x1, y1, pointFlux] = points[pointIndex];
      const [x2, y2] = points[pointIndex + 1] || points[pointIndex];
      if (pointFlux > flux) flux = pointFlux;

      const offset = getOffset({flux, pointIndex, widthFactor, startingWidth});
      const angle = Math.atan2(y0 - y2, x0 - x2);
      const sinOffset = Math.sin(angle) * offset;
      const cosOffset = Math.cos(angle) * offset;

      riverPointsLeft.push([x1 - sinOffset, y1 + cosOffset]);
      riverPointsRight.push([x1 + sinOffset, y1 - cosOffset]);
    }

    const right = lineGen(riverPointsRight.reverse());
    let left = lineGen(riverPointsLeft);
    left = left.substring(left.indexOf("C"));

    return round(right + left, 1);
  };

  return {addMeandering, getRiverPath};
})();
