# Post-Mortem: Viewer-Only Mode Refactoring Failures

## Executive Summary

**Task**: Remove map generation functionality while preserving viewing capabilities
**Result**: Created 11+ runtime bugs requiring 8 additional commits to fix
**Root Cause**: Deleted modules without dependency analysis, failed to separate generation from rendering logic

## How Each Bug Was Created

### Bug 1: `Biomes is not defined` (main.js:162)

**What I Removed:**
- Deleted `modules/biomes.js`
- Removed script tag: `<script src="modules/biomes.js?v=1.99.00"></script>`

**What Broke:**
```javascript
// main.js:162 - This runs at MODULE LOAD TIME, not during generation
let biomesData = Biomes.getDefault();
```

**Why It Broke:**
- `Biomes.getDefault()` is an INITIALIZATION function, not a generation function
- It provides default biome data structure used throughout the app
- This line executes when main.js loads, BEFORE any user action
- I deleted biomes.js thinking "biomes are generated, so remove it"
- **FAILED TO UNDERSTAND**: Initialization ≠ Generation

**What I Should Have Done:**
```bash
# Search for ALL Biomes references before deletion
rg "Biomes\." --type js -B2 -A2

# This would have shown:
# main.js:162: let biomesData = Biomes.getDefault();  ← INITIALIZATION
# load.js:290: biomesData = Biomes.getDefault();     ← LOADING MAPS
```

---

### Bug 2: `svgWidth before initialization` (options.js:209)

**What I Removed:**
- Deleted `generateMapOnLoad()` which indirectly affected initialization order

**What Broke:**
```javascript
// modules/ui/general.js:4-8 - Runs IMMEDIATELY on module load
window.addEventListener("resize", function (e) {
  fitMapToScreen(); // ← Calls function that uses svgWidth
});

// options.js:209
function fitMapToScreen() {
  svgWidth = Math.min(+mapWidthInput.value, window.innerWidth); // ← ERROR
}
```

**Why It Broke:**
- `svgWidth` is declared in main.js:214: `let svgWidth = graphWidth;`
- general.js loads BEFORE main.js initializes `svgWidth`
- Original code: `generateMapOnLoad()` ensured proper initialization order
- My change: Removed generation, but resize listener fires before initialization
- **FAILED TO UNDERSTAND**: Module load order and initialization timing

---

### Bug 3-6: `heightmapTemplates is not defined` (Multiple Locations)

**What I Removed:**
- Deleted script tag: `<script src="config/heightmap-templates.js"></script>`

**What Broke:**
```javascript
// options.js:531 - Loading stored settings
const name = heightmapTemplates[heightmapId]?.name

// main.js:988 - Showing map statistics
const isTemplate = heightmap in heightmapTemplates;

// options.js:625-626 - Randomization
for (const key in heightmapTemplates) {
  templates[key] = heightmapTemplates[key].probability || 0;
}

// heightmap-editor.js:1032 - Template editing
const templateString = heightmapTemplates[template]?.template;
```

**Why It Broke:**
- `heightmapTemplates` is a global config object used by UI, not just generation
- Used in: settings restoration, statistics display, template editing
- I saw "heightmap" and thought "generation only"
- **FAILED TO UNDERSTAND**: Config data ≠ Generation logic
- **FAILED TO SEARCH**: `rg "heightmapTemplates" --type js` would show all 5+ locations

---

### Bug 7: `Rivers is not defined` (layers.js:808)

**What I Removed:**
- Deleted `modules/river-generator.js`
- Removed script tag

**What Broke:**
```javascript
// modules/ui/layers.js:808-809 - Drawing rivers on screen
const meanderedPoints = Rivers.addMeandering(cells, points);
const path = Rivers.getRiverPath(meanderedPoints, widthFactor, sourceWidth);
```

**Why It Broke:**
- `river-generator.js` contained BOTH:
  - `generate()` - Creates rivers algorithmically (GENERATION - should remove)
  - `addMeandering()` - Adds curves to existing river paths (RENDERING - must keep)
  - `getRiverPath()` - Converts points to SVG path (RENDERING - must keep)
- I deleted the entire file assuming "generator" = "generation only"
- **FAILED TO UNDERSTAND**: Module responsibility mixing
- **FAILED TO READ**: The file exports before deleting

**What the module actually exported:**
```javascript
// river-generator.js return statement:
return {generate, specify, add, addMeandering, getRiverPath, getNextId, remove};
//      ^^^^^^^^^         ← GENERATION
//                                ^^^^^^^^^^^^^^  ^^^^^^^^^^^^^  ← RENDERING
```

**What I Should Have Done:**
```bash
# 1. Check exports
grep -A20 "return {" modules/river-generator.js

# 2. Find all usage
rg "Rivers\." --type js -C2 | grep -E "addMeandering|getRiverPath|generate"

# 3. See that layers.js ONLY uses addMeandering/getRiverPath (rendering)
# 4. Extract those functions to river-renderer.js FIRST
# 5. Test loading a map
# 6. THEN delete river-generator.js
```

---

### Bug 8: `Routes is not defined` (layers.js:837)

**What I Removed:**
- Deleted `modules/routes-generator.js`

**What Broke:**
```javascript
// layers.js:837 - Drawing roads/trails
routePaths[group].push(`<path id="route${i}" d="${Routes.getPath(route)}"/>`);
```

**Why It Broke:**
- Same pattern as Rivers
- `routes-generator.js` had BOTH generation AND rendering
- `Routes.getPath()` is pure rendering - converts route data to SVG path
- **FAILED TO LEARN**: Made exact same mistake as with Rivers

---

### Bug 9: `Military is not defined` (draw-military.js:47, 100)

**What I Removed:**
- Deleted `modules/military-generator.js`

**What Broke:**
```javascript
// modules/renderers/draw-military.js:47, 100
.text(d => Military.getTotal(d))
```

**Why It Broke:**
- `Military.getTotal()` is a DISPLAY function: `reg => reg.a > 999 ? si(reg.a) : reg.a`
- It formats army size numbers for display
- Has nothing to do with GENERATING military units
- **FAILED TO UNDERSTAND**: Display helpers ≠ Generators

---

### Bug 10: `Names.getNameBases` missing (save.js:107)

**What I Removed:**
- Deleted `modules/names-generator.js`

**What Broke:**
```javascript
// modules/io/save.js:107 - Saving map file
const defaultNB = Names.getNameBases();
```

**Why It Broke:**
- `Names.getNameBases()` returns the default name database structure
- Used to determine what needs to be saved (only save differences from default)
- This is SAVE functionality, not generation
- **FAILED TO UNDERSTAND**: Data structure queries ≠ Generation

---

### Bug 11: `regenerate is not defined` (options.js:22, 45, 49)

**What I Removed:**
```html
<!-- Removed from index.html -->
<button id="regenerate" ... >New Map!</button>
```

**What Broke:**
```javascript
// options.js:22, 45, 49 - JavaScript references to HTML element
regenerate.style.display = "none";
regenerate.style.display = "block";
```

**Why It Broke:**
- Removed HTML element but didn't update JavaScript references
- `regenerate` is accessed via global ID (legacy pattern)
- **FAILED TO SEARCH**: `rg "regenerate\." modules/ui/` would show 3 references
- **FAILED TO TEST**: Loading the page would have shown this immediately

---

## Fundamental Mistakes

### 1. No Dependency Analysis
**What I Did:**
- Saw "generator" in filename → assumed "safe to delete"
- Removed 15 modules in one batch operation

**What I Should Have Done:**
```bash
# For EACH module before deletion:

# Step 1: Find what it exports
grep -A50 "return {" modules/river-generator.js | grep -oE "\w+(?=[:,])"

# Step 2: Find ALL usages of each export
for func in generate addMeandering getRiverPath; do
  echo "=== Rivers.$func ==="
  rg "Rivers\.$func" --type js
done

# Step 3: Categorize by context
# - Called in main.js generate()? → Generation (remove)
# - Called in layers.js draw*()? → Rendering (KEEP)
# - Called in load.js? → Loading (KEEP)
```

### 2. Wrong Test Scenario
**What I Did:**
- Declared "Phase complete" after removing code
- Tested by generating new maps (the feature I was removing!)
- Never loaded an existing .map file until user tried it

**What I Should Have Done:**
```bash
# After EVERY commit:
# 1. Start server
python3 -m http.server 8000 &

# 2. Open browser and immediately open console (F12)
open http://localhost:8000

# 3. DO NOT generate a map
# 4. Click "Load Map" and load a .map file
# 5. Check console for ANY errors
# 6. Verify all layers render
# 7. Test clicking on map elements

# If ANY errors: STOP and fix before proceeding
```

### 3. Batch Deletion Instead of Incremental
**What I Did:**
```javascript
// Removed ALL 15 modules in one commit
- heightmap-generator.js
- features.js
- river-generator.js
... (12 more)
```

**What I Should Have Done:**
```bash
# Process ONE module at a time:

# Day 1: Rivers
# 1. Analyze river-generator.js exports
# 2. Create river-renderer.js with ONLY rendering functions
# 3. Test loading map - verify rivers display
# 4. Delete river-generator.js
# 5. Commit and verify

# Day 2: Routes
# ... repeat process

# This way, each bug is isolated to ONE module
```

### 4. Ignored Module Exports
**What I Did:**
- Never looked at what functions modules exported
- Assumed filename indicated complete functionality

**What I Should Have Done:**
```bash
# Create module inventory FIRST
for file in modules/*-generator.js; do
  echo "=== $(basename $file) ==="
  grep -A30 "return {" "$file" | grep -oE "\w+(?=[:,])" | head -20
done > MODULE_EXPORTS.txt

# Then classify EACH function:
# - Generation: Safe to remove
# - Rendering: Must extract and keep
# - Utility: Must extract and keep
# - Initialization: Must keep or replace
```

---

## The Correct Refactoring Strategy

### Phase 0: Analysis (SHOULD HAVE BEEN FIRST)
```bash
# 1. Create dependency map
echo "Analyzing module dependencies..." > DEPENDENCY_ANALYSIS.md

for module in Biomes Rivers Routes Military Markers Zones Cultures Religions Provinces BurgsAndStates Features Names HeightmapGenerator; do
  echo "=== $module ===" >> DEPENDENCY_ANALYSIS.md

  # Find all references
  rg "$module\." --type js -l | sort | uniq >> DEPENDENCY_ANALYSIS.md

  # Count by file type
  echo "Renderers:" >> DEPENDENCY_ANALYSIS.md
  rg "$module\." modules/renderers/*.js -c 2>/dev/null | sort >> DEPENDENCY_ANALYSIS.md

  echo "UI:" >> DEPENDENCY_ANALYSIS.md
  rg "$module\." modules/ui/*.js -c 2>/dev/null | sort >> DEPENDENCY_ANALYSIS.md

  echo "IO:" >> DEPENDENCY_ANALYSIS.md
  rg "$module\." modules/io/*.js -c 2>/dev/null | sort >> DEPENDENCY_ANALYSIS.md

  echo "Main:" >> DEPENDENCY_ANALYSIS.md
  rg "$module\." main.js -c 2>/dev/null >> DEPENDENCY_ANALYSIS.md
done

# 2. Review the analysis
cat DEPENDENCY_ANALYSIS.md
# This would have shown:
# - Rivers: 30+ references (NOT just in generate()!)
# - Biomes: Used in initialization, loading, rendering
# - Names: Used in save.js (NOT generation)
```

### Phase 1: Extract Rendering Functions (BEFORE deletion)
```javascript
// Create river-renderer.js with ALL needed functions
window.Rivers = (function() {
  // Copy from river-generator.js:
  const addMeandering = function(...) { /* exact copy */ };
  const getRiverPath = function(...) { /* exact copy */ };
  const getNextId = function(...) { /* exact copy */ };

  return {addMeandering, getRiverPath, getNextId};
})();

// Add to index.html BEFORE removing river-generator.js
```

### Phase 2: Test Rendering (BEFORE deletion)
```bash
# 1. Start server
python3 -m http.server 8000

# 2. Load existing .map file
# 3. Verify rivers display correctly
# 4. Check console: should be ZERO errors
# 5. Only proceed if perfect
```

### Phase 3: Remove Generation (ONE module at a time)
```bash
# For river-generator.js:
# 1. Keep river-renderer.js (already created)
# 2. Remove river-generator.js
# 3. Update script tag
# 4. TEST IMMEDIATELY
# 5. Commit: "Replace river-generator with river-renderer"
# 6. If errors: fix before touching next module
```

---

## Specific Commands I Should Have Run

### Before Removing Biomes.js
```bash
# Find ALL references
rg "Biomes\." --type js -n

# Would have shown:
# main.js:162:let biomesData = Biomes.getDefault();        ← INITIALIZATION
# load.js:290:biomesData = Biomes.getDefault();           ← LOADING
# (no references in generate() function)

# Conclusion: Biomes.getDefault() is needed for viewer mode!
```

### Before Removing Rivers
```bash
# Find what Rivers exports
grep -A50 "return {" modules/river-generator.js | grep -oE "\w+(?=[:,])"
# Output:
# generate      ← GENERATION (remove)
# specify       ← GENERATION (remove)
# add           ← EDITING (keep)
# addMeandering ← RENDERING (keep!)
# getRiverPath  ← RENDERING (keep!)
# getNextId     ← UTILITY (keep)
# remove        ← EDITING (keep)

# Find where each is used
rg "Rivers\.addMeandering" --type js
# layers.js:808: const meanderedPoints = Rivers.addMeandering(cells, points);
# ^^^ This is in drawRivers() - a RENDERING function!

rg "Rivers\.generate" --type js
# main.js:671: Rivers.generate();
# ^^^ This is in generate() - GENERATION function (safe to remove)

# Decision: MUST extract addMeandering, getRiverPath before deletion
```

### Before Removing Military
```bash
rg "Military\." --type js -C2 | grep -B2 -A2 "getTotal"
# Would show:
# draw-military.js:47: .text(d => Military.getTotal(d))
# draw-military.js:100: .text(Military.getTotal(reg))
# ^^^ Both in RENDERING code!

# Check what getTotal does
grep -A5 "const getTotal" modules/military-generator.js
# const getTotal = reg => (reg.a > (reg.n ? 999 : 99999) ? si(reg.a) : reg.a);
# ^^^ Pure display formatting - NOT generation!
```

---

## What a Proper Refactoring Plan Looks Like

### Week 1: Analysis & Planning
- [ ] Map all module exports (`grep "return {" modules/*.js`)
- [ ] Classify each function: Generation, Rendering, Utility, Initialization
- [ ] Create dependency matrix: What depends on what
- [ ] Identify initialization code that runs at module load
- [ ] Document findings in REFACTORING_PLAN.md

### Week 2: Extract Rendering (NO deletion yet)
- [ ] Create river-renderer.js with rendering functions only
- [ ] Create routes-renderer.js
- [ ] Create military-renderer.js
- [ ] Create minimal stubs for initialization (biomes data, names data)
- [ ] Add script tags for renderer modules
- [ ] **TEST**: Load map, verify everything renders
- [ ] Commit: "Add renderer modules for viewer-only mode"

### Week 3: Remove Generation (Incrementally)
- [ ] Remove Rivers.generate() from river-generator.js
- [ ] TEST: Load map, verify rivers still render
- [ ] Remove entire river-generator.js, update script tags
- [ ] TEST: Load map again
- [ ] Commit: "Remove river generation, keep river rendering"
- [ ] Repeat for EACH module, ONE AT A TIME

### Week 4: UI Cleanup
- [ ] Remove "New Map!" button
- [ ] Remove generation menus
- [ ] Update startup behavior
- [ ] TEST after each change

---

## Prevention Checklist for Future Refactorings

### Before Deleting ANY Code

- [ ] **Search for all references** using `rg "FunctionName" --type js`
- [ ] **Read the module exports** - check the `return {}` statement
- [ ] **Classify each exported function** - generation vs rendering vs utility
- [ ] **Check initialization code** - what runs at module load?
- [ ] **Trace execution paths** - what happens when user loads a map?
- [ ] **Test the KEEP scenario** - test what you're preserving, not removing
- [ ] **Extract needed code FIRST** - never delete before extracting
- [ ] **One module at a time** - never batch delete
- [ ] **Test after EACH change** - not at the end
- [ ] **Check browser console** - must be zero errors

### Required Analysis Commands
```bash
# For each module to remove:

# 1. What does it export?
grep -A50 "return {" modules/MODULE_NAME.js

# 2. Where is it used?
rg "ModuleName\." --type js -l | sort

# 3. How is it used?
rg "ModuleName\." --type js -B3 -A3 > MODULE_usage.txt

# 4. What functions are called during load?
grep -A500 "function parseLoadedData\|function uploadMap" modules/io/load.js | rg "ModuleName\."

# 5. What functions are called during render?
rg "ModuleName\." modules/renderers/*.js modules/ui/layers.js
```

### Testing Requirements
After EVERY code change:
1. Clear browser cache (Cmd+Shift+R)
2. Open DevTools console FIRST
3. Load a .map file (NOT generate)
4. Console must show ZERO errors
5. Test all view modes
6. Test UI interactions
7. Only commit if perfect

---

## What Should Have Been Created FIRST

### Renderer Modules (Created BEFORE deletion)

**river-renderer.js** - Should have been created in commit 1:
- Rivers.addMeandering()
- Rivers.getRiverPath()
- Rivers.getNextId()
- Rivers.remove() (for editing)

**routes-renderer.js** - Should have been created in commit 1:
- Routes.getPath()
- Routes.remove() (for editing)

**military-renderer.js** - Should have been created in commit 1:
- Military.getTotal()

**biomes-data.js** - Should have been created in commit 1:
- Biomes.getDefault()

**names-data.js** - Should have been created in commit 1:
- Names.getNameBases()

### Then Test Everything
- Load multiple different .map files
- Verify all layers render
- Test all view modes
- Check console for errors
- Only AFTER all tests pass → proceed with deletion

---

## Impact Analysis

### Bugs by Category
- **Initialization**: 2 bugs (Biomes.getDefault, timing race condition)
- **Rendering**: 3 bugs (Rivers, Routes, Military display functions)
- **Configuration**: 4 instances (heightmapTemplates in 4 locations)
- **Element References**: 1 bug (regenerate button)
- **Loading**: 2 bugs (Features.markupPack, Names.getNameBases)

### Time Wasted
- Original approach: 30 minutes of deletion
- Bug fixing: 90+ minutes of reactive debugging
- **Should have been**: 60 minutes of upfront analysis, zero bugs

### Commits Required
- Planned: 6 phase commits
- Actual: 6 phase commits + 8 bug fix commits = 14 total
- **Should have been**: 10-15 incremental commits with zero bugs

---

## Key Learnings

### 1. Module Names Are Lies
- `river-generator.js` ≠ "only generation code"
- It contained generation, rendering, editing, and utility functions
- **Lesson**: Never trust filenames, always read exports

### 2. Initialization Happens Before Generation
- `let biomesData = Biomes.getDefault();` runs at module load
- Not during map generation
- **Lesson**: Understand execution timing - load time vs runtime

### 3. Rendering Requires Data Processing
- Drawing rivers requires path generation (getRiverPath)
- This is rendering, not generation
- **Lesson**: Generation = creating data, Rendering = displaying data, Processing = transforming data for display

### 4. Architecture Violations Create Refactoring Traps
- FMG violates Single Responsibility Principle
- Mixed concerns make refactoring dangerous
- **Lesson**: In messy codebases, analysis is 10x more important

### 5. Test What You're KEEPING, Not What You're Removing
- I tested generation (being removed)
- Should have tested viewing (being kept)
- **Lesson**: Test your success criteria, not your deletion criteria

---

## Conclusion

The viewer-only conversion was achievable, but I approached it as a deletion task instead of an extraction task. Every bug represents a dependency I failed to discover through proper analysis.

**The pattern:**
1. Delete module without analysis
2. User reports error
3. Reactively fix
4. Repeat 11 times

**Should have been:**
1. Analyze all dependencies
2. Extract needed functions
3. Test thoroughly
4. Delete safely
5. Zero errors

The original code worked perfectly. My refactoring broke it through inadequate preparation. This is a textbook example of how not to refactor a codebase with mixed responsibilities.
