"use strict";
// Minimal Names module for viewer-only mode
// Contains stub functions for compatibility

window.Names = (function () {
  const getNameBases = () => {
    // Return empty object - nameBases loaded from .map file
    return nameBases || {};
  };

  const getCulture = (culture, length = null, type = null, name = null) => {
    if (!culture) return "";
    const base = nameBases[pack.cultures[culture]?.base || 0];
    if (!base) return "";
    return Names.getBase(base.b, length, base, type, name);
  };

  const getBase = (language, length = null, base = null, type = null, name = null) => {
    if (!language) return "";
    const wordLength = length || Math.floor(Math.random() * 2 + 2);
    let result = "";
    for (let i = 0; i < wordLength; i++) {
      const l = language.length;
      const index = Math.floor(Math.random() * l);
      result += language[index];
    }
    return result.charAt(0).toUpperCase() + result.slice(1);
  };

  return {getNameBases, getCulture, getBase};
})();
