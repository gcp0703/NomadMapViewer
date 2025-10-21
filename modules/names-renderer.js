"use strict";
// Minimal Names module for viewer-only mode
// Contains stub functions for compatibility

window.Names = (function () {
  const getNameBases = () => {
    // Return empty object - nameBases loaded from .map file
    return nameBases || {};
  };

  return {getNameBases};
})();
