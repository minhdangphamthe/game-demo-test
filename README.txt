WORD PUZZLE â€” DEMO
COLORS (level 33), then COAST (level 34).
Start at 340 points with RED in the tray. Clear BLUE, PINK, and BROWN and continue at 350. COAST adds two linked groups that thaw after different clears. Finish at 360.

Build and run
=============
1. Import this folder in Cocos Creator 2.4.15.
2. Preview assets/scenes/loading.fire or build for Web Mobile with Loading
   as the start scene. Include both scenes and serve the export over HTTP.
   The checked-in build-templates/web-mobile files boot directly into Loading.
   The sprite progress bar hands off to gameplay on its full frame.
3. Drag a movable piece along vacant horizontal or vertical cells. A match
   starts at a numbered pin. A word can turn and can only visit each cell once.
   Any letter in a linked group can move the entire shape. To clear a
   group, the matching path must include all its letters.
   Matching letters fly into the tray. Reset restores the same level.

Shared gameplay
===============
The shared modules are synchronized from shared/puzzle on main. This branch
contains the copies needed for a standalone Creator build. Edit the shared
source on main and run node tools/sync-core.cjs there to update all demos.

Tests and video proof
=====================
Use Node 20.19 or later. Run npm ci, npm run lint, and npm test. Install
Chromium with npx playwright install chromium if you do not use an existing
Chrome executable. Run the browser gameplay test against a running export.

From the project root, serve the export in a second terminal:

  python -m http.server 7456 --directory build/web-mobile

Then run the following from the project root:

  npm run test:readiness -- http://localhost:7456/
  npm run test:browser -- http://localhost:7456/

The readiness test measures the first interactive, fully skinned board under
Windows Chrome with SwiftShader at 390 by 844 over loopback. This script also
checks the loader, audio deferral and versioned update.

Set CHROMIUM_PATH to use an existing browser. Set GAME_TOUCH=1 to run at
320 Ã— 568 with touch input. Set GAME_SCREENSHOTS to an empty directory to
record native-size frames around each reference timestamp.

The source frames and their exact timestamps are under docs/screenshots/video.
See docs/video-parity/README.md for the captures, side-by-side images and scores.
To rerun visual scoring with Pillow, NumPy and SciPy, pass the capture folder.

  python docs/compare-video-replay.py blocks docs/screenshots/video <captures> <report>

Art and level data
==================
The texture sheets under assets/ui and assets/resources/skins use the provided
Athena art. With the Drive Textures folder downloaded, run the packer with Pillow.

  python docs/pack-athena-textures.py <Textures-folder>

The map, words, and optional ice or groups live in assets/resources/levels/<number>/level.json.
You can set Level Update Url on Puzzle Game to an HTTPS URL that returns a
versioned full catalog with CORS enabled. A newer valid response updates
upcoming levels while preserving the active board and score. An older response
cannot replace an already-applied catalog.

Audio cues use Kenney Interface Sounds (CC0). The wordmark, score and puzzle
letters use the bitmap font documented in docs/puzzle-sans-license.txt.

Design assumptions
==================
- Dragging any segment translates its linked group as a rigid shape.
  Every destination must be valid and the match must consume the entire group.
- A frozen group thaws as a unit. Its segments stay on the board until matched.
- COLORS starts with RED in its tray as shown in the sample. COAST is an
  authored follow-up with two separately configured group counters.
- The videos provide the visual reference. Authored sound cues are provided
  separately. The prototype uses bitmap fonts and sprite-based WebGL effects.
- Continue credits the reward and opens the next level. On the last shipped
  level, the reward is credited automatically. Reset restores the active board.
