# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Fantasy Map Viewer** (v2.0.0) is a viewer-only version of the Fantasy Map Generator. It is a client-side JavaScript web application that loads and displays fantasy map files (.map format) with full visualization and editing capabilities. **This version does NOT generate new maps** - it only views and edits existing map files. The entire application runs in the browser with no backend or build process.

## Critical Development Rules

### No Build Process
- This is a **static web application** - NO npm install, compilation, or bundling needed
- All JavaScript is loaded directly in the browser via script tags
- Edit files directly; changes take effect immediately on browser refresh

### Running the Application
- **REQUIRED**: Use HTTP server (cannot use file:// protocol)
- Start server: `python3 -m http.server 8000` (takes 2-3 seconds to start)
- Access at: `http://localhost:8000`
- **NEVER CANCEL** the server startup - wait for full initialization

### Validation After Changes
Every code change MUST be validated by:
1. Starting the HTTP server and waiting for full startup
2. Opening `http://localhost:8000` in browser
3. Opening browser developer console to check for errors
4. **CRITICAL**: Load an existing .map file (either have one ready or use drag-and-drop)
5. **CRITICAL**: Verify map displays correctly with all features visible
6. Test UI: click "►" button to open menu, then "Layers" button, verify layer controls work
7. Test visualization: switch between layer presets (Political, Cultural, Biomes, etc.)
8. Test export: verify map can be exported to PNG/SVG

**Known non-critical errors**: Google Analytics and external font loading failures are normal (blocked external resources)

### Version Management
- **ALWAYS update version in `versioning.js`** for any code change
- **ALWAYS update file hashes** in `index.html` for changed files (format: `file.js?v=1.108.12`)
- Use Semantic Versioning (major.minor.patch) - see `versioning.js` for guidelines:
  - MAJOR: Breaking changes to .map file format
  - MINOR: Backward-compatible additions/changes
  - PATCH: Bug fixes that don't affect .map format

## Architecture

### Core Architecture Pattern
The application uses a **module-based architecture** with global namespace objects:
- Modules expose functionality via `window.ModuleName = (function() { ... })()`
- Main data structures (`grid`, `pack`) are global variables
- D3.js handles SVG rendering and DOM manipulation
- No module bundler or transpilation

### Data Model
Two primary data structures hold all map data:
- **`grid`**: Voronoi mesh of cells representing the terrain grid
  - `grid.cells.h` - heightmap (Uint8Array)
  - `grid.cells.temp` - temperature data
  - `grid.cells.prec` - precipitation data
  - `grid.points` - cell center coordinates
- **`pack`**: Higher-level gameplay data derived from grid
  - `pack.cells` - processed cell data (culture, state, population, etc.)
  - `pack.burgs` - cities/towns data
  - `pack.states` - countries/nations
  - `pack.cultures` - cultural regions
  - `pack.religions` - religious data
  - `pack.provinces` - administrative subdivisions
  - `pack.rivers` - river network

### Viewer-Only Mode (v2.0.0)
**IMPORTANT**: This version has NO map generation capability. All generation functions and modules have been removed:
- `generate()` function - REMOVED
- `generateMapOnLoad()` - REMOVED
- `generatePrecipitation()` - REMOVED
- `regenerateMap()` - REMOVED
- All generator modules (heightmap, cultures, states, rivers, etc.) - REMOVED

The application now:
1. Shows a "Load Map" dialog on startup
2. Loads existing .map files via file picker or drag-and-drop
3. Displays loaded maps with all visualization layers
4. Allows editing and adding elements to loaded maps
5. Exports maps to various formats

### Directory Structure

#### Core Files
- `index.html` - Application entry point, loads all modules
- `main.js` - Core application logic, map generation pipeline, global data structures
- `versioning.js` - Version management and update notifications
- `sw.js` - Service worker for PWA support

#### `/modules/` - Core Functionality
Generator modules (create map data):
- `heightmap-generator.js` - Terrain generation using templates and algorithms
- `cultures-generator.js` - Cultural region generation
- `burgs-and-states.js` - Cities and countries generation
- `river-generator.js` - River network generation
- `routes-generator.js` - Road/trail network generation
- `religions-generator.js` - Religious system generation
- `provinces-generator.js` - Administrative subdivisions
- `military-generator.js` - Military units and armies
- `markers-generator.js` - Map markers and points of interest
- `zones-generator.js` - Special zones (restricted areas, etc.)
- `coa-generator.js` - Coat of arms generation
- `names-generator.js` - Name generation for places and cultures
- `biomes.js` - Biome classification
- `features.js` - Geographic features (islands, lakes)
- `lakes.js` - Lake generation
- `voronoi.js` - Voronoi diagram utilities

#### `/modules/ui/` - UI Components
Editors (43+ files) - Modal dialogs for editing map elements:
- `editors.js` - Core editor functionality
- `*-editor.js` - Specific editors (burg, state, culture, religion, etc.)
- `*-overview.js` - Data tables and overview tools
- `tools.js` - Drawing and editing tools
- `style.js` - Visual style management
- `options.js` - Map generation options

Key UI files:
- `general.js` - General UI utilities and controls
- `hotkeys.js` - Keyboard shortcut handling
- `3d.js` - 3D map view

#### `/modules/renderers/` - SVG Rendering
- `draw-*.js` - Render specific map layers (borders, labels, emblems, heightmap, etc.)
- Each renderer updates corresponding SVG layer in `main.js` (e.g., `borders`, `labels`, `rivers`)

#### `/modules/io/` - Data Import/Export
- `save.js` - Save map to .map file
- `load.js` - Load map from .map file
- `export.js` - Export to various formats (PNG, SVG, PDF, etc.)
- `cloud.js` - Cloud save integration

#### `/modules/dynamic/` - Runtime Features
- `auto-update.js` - Automatic map updating for older versions
- `export-json.js` - JSON export functionality
- `heightmap-selection.js` - Heightmap template selection UI
- `installation.js` - PWA installation handling
- `supporters.js` - Patreon supporters list

#### `/utils/` - Utility Libraries
Pure utility functions (no state):
- `graphUtils.js` - Graph algorithms (pathfinding, distance, etc.)
- `arrayUtils.js` - Array manipulation
- `stringUtils.js` - String operations
- `pathUtils.js` - SVG path generation and manipulation
- `probabilityUtils.js` - Random number generation and distributions
- `colorUtils.js` - Color conversion and manipulation
- `commonUtils.js` - General utilities
- `languageUtils.js` - Language/phonetics utilities
- `polyfills.js` - Browser compatibility shims
- `debugUtils.js` - Debugging helpers
- `numberUtils.js` - Number formatting
- `unitUtils.js` - Unit conversion (distance, area)

#### Other Key Directories
- `/styles/` - Visual style presets (JSON files: default.json, ancient.json, atlas.json, etc.)
- `/libs/` - Third-party libraries (D3.js, TinyMCE, jQuery, etc.)
- `/images/` - Backgrounds, UI elements, textures
- `/charges/` - Heraldic symbols (340+ SVG files for coat of arms)
- `/config/` - Heightmap templates and configurations
- `/heightmaps/` - Terrain generation data files

### SVG Layer Structure
Map rendering uses SVG groups defined in `main.js:41-94`:
- Layers are created in specific order for proper z-index
- Major layers: `ocean`, `lakes`, `landmass`, `texture`, `biomes`, `rivers`, `regions`, `borders`, `routes`, `labels`, `icons`, `markers`
- Access layers via global variables (e.g., `rivers`, `borders`, `labels`)
- Renderers in `/modules/renderers/` update these layers

## Common Development Tasks

### Making Code Changes
1. Edit JavaScript files directly (no compilation)
2. Update version in `versioning.js`
3. Update file hash in `index.html` for changed file(s)
4. Refresh browser to see changes
5. **ALWAYS run full validation** (see "Validation After Changes" above)

### Debugging Map Generation
- Open browser developer console
- Look for timing logs: "TOTAL: ~0.76s"
- Generation logs show each step with timing
- Error stack traces indicate specific failures
- Use `DEBUG` object in localStorage for verbose logging

### Testing Map Features
- "New Map!" button - Quick regeneration
- "Layers" menu - Change visualization (Political, Cultural, Religions, Biomes, etc.)
- "Tools" menu - Drawing and editing tools
- "Options" menu - Generation parameters
- "Style" menu - Visual appearance

### Adding New Generator Features
1. Create module in `/modules/` using IIFE pattern:
   ```javascript
   "use strict";
   window.ModuleName = (function() {
     let privateData;

     const publicMethod = function() {
       // Implementation
     };

     return { publicMethod };
   })();
   ```
2. Add script tag to `index.html` with version hash
3. Call from `generate()` function in `main.js` at appropriate pipeline stage
4. Update `versioning.js`

### Adding UI Editors
1. Create editor in `/modules/ui/` following existing patterns
2. HTML structure typically in `index.html` as hidden dialog
3. Use jQuery UI dialogs for modal windows
4. Hook up to menu/button in UI
5. Update corresponding renderer if visual changes needed

## Key Coding Patterns

### Data Access
- Grid data: `grid.cells.h[i]`, `grid.cells.temp[i]`, etc.
- Pack data: `pack.cells.culture[i]`, `pack.burgs[id]`, `pack.states[id]`
- Cell iteration: `cells.i.filter(i => condition)` or direct array access

### Module Structure
```javascript
window.ModuleName = (function() {
  // Private variables
  let cells;

  // Public methods
  const methodName = function() {
    cells = pack.cells; // Access global data
    // Implementation
  };

  return { methodName };
})();
```

### Rendering Pattern
```javascript
// In renderer modules
function drawElement() {
  const selection = layerGroup.selectAll("path").data(dataArray);
  selection.exit().remove();
  selection.enter().append("path")
    .merge(selection)
    .attr("d", d => generatePath(d))
    .attr("fill", d => getColor(d));
}
```

### Random Number Generation
- Use `Math.random()` for seeded randomness (initialized in `setSeed()`)
- Use `rand()` helper for integer ranges
- Use `P()` for probability checks

## Resources

- [Data Model Wiki](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Data-model) - Detailed data structure documentation
- [Changelog](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Changelog) - Version history
- [Discord](https://discordapp.com/invite/X7E84HU) - Community support (#fmg-bugs for bug reports)
- [Reddit](https://www.reddit.com/r/FantasyMapGenerator) - Community discussions
- [Trello](https://trello.com/b/7x832DG4/fantasy-map-generator) - Development roadmap

## Important Notes

- The codebase is acknowledged as "messy and requires re-design" (per README)
- Start with minor changes before major refactoring
- Pull requests are highly welcomed
- Check Data Model wiki before making structural changes
- Performance is critical - map generation should complete in ~1 second
- This is a pure client-side application - no server-side code exists

## Critical Refactoring Guidelines (Added After Viewer-Only Mode Failure)

### NEVER Delete Modules Without Dependency Analysis
The FMG codebase has **mixed-responsibility modules** where generation and rendering functions are intertwined. Module names are misleading - "*-generator.js" files contain critical rendering functions.

### Required Pre-Deletion Analysis
Before removing ANY module, you MUST:

1. **Identify ALL module exports:**
   ```bash
   grep -A50 "return {" modules/module-name.js | grep -E "^\s+\w+:"
   ```

2. **Find ALL usage points:**
   ```bash
   rg "ModuleName\." --type js -B2 -A2 | tee module-usage.txt
   # Check for: initialization calls, UI dependencies, renderer dependencies
   ```

3. **Test with loaded map FIRST:**
   - Start server: `python3 -m http.server 8000`
   - Load an existing .map file (NOT generate new)
   - Verify ALL view modes work
   - Check browser console for errors
   - Test editing tools

### Module Architecture Issues
**Known Problems:**
- Modules violate Single Responsibility Principle
- Generation and rendering functions are mixed in same files
- Examples:
  - `river-generator.js`: Contains `generate()` AND `getRiverPath()` (rendering)
  - `military-generator.js`: Contains `generate()` AND `getTotal()` (display)
  - `biomes.js`: Contains `define()` AND `getDefault()` (initialization)

### Safe Refactoring Pattern
```javascript
// STEP 1: Create renderer module with ONLY needed functions
window.ModuleRenderer = (function() {
  // Extract ONLY rendering/viewing functions
  return {renderFunc1, renderFunc2};
})();

// STEP 2: Update original to delegate
window.OriginalModule = (function() {
  const generate = function() { /* generation code */ };
  // Delegate to renderer
  const renderFunc1 = ModuleRenderer.renderFunc1;
  return {generate, renderFunc1};
})();

// STEP 3: Test extensively
// STEP 4: Only then remove generation code
```

### Functions Needed for Viewing (DO NOT REMOVE)
Critical functions that MUST be preserved for viewer-only mode:
- `Biomes.getDefault()` - Initialization, not generation
- `Rivers.addMeandering()`, `Rivers.getRiverPath()` - Rendering
- `Routes.getPath()` - Rendering
- `Military.getTotal()` - Display calculations
- `Names.getNameBases()` - Data structure initialization

### Testing Protocol for Refactoring
After EACH change:
1. Clear browser cache
2. Start HTTP server and wait for full startup
3. Load a .map file (do NOT generate new map)
4. Open browser console - must have ZERO errors
5. Test all view modes: Political, Cultural, Biomes, Heightmap
6. Click on UI elements: burgs, states, rivers
7. Test Tools menu functions
8. Only proceed if ALL tests pass

### Commit Strategy
- One logical change per commit
- Test after EVERY commit
- Use descriptive messages: "Extract river rendering functions from generator"
- Never commit with console errors present
- this is only a viewer and not for map generation.