ATHENA STUDIO MOBILE GAME PROGRAMMER TEST
Word Puzzle Game Prototype

Environment
===========
Cocos Creator 2.4.15, JavaScript, Web Mobile with WebGL.

Project folders in the submission ZIP
=====================================
01-basic-gameplay   NUMBER, FARM, MUSIC, FOOD (levels 4-7)
02-dynamic-freeze   PLANT, SPACE (levels 8-9)
03-connected-blocks COLORS, COAST (levels 33-34)

Each folder is a self-contained Creator project. Open projects individually.
See the README.txt inside each project for its controls, test commands and
scenario-specific assumptions. SOURCE-REVISIONS.txt identifies the commits
used to produce this archive.

Build and run
=============
1. Extract the ZIP to a local folder. Import the chosen project in Creator.
2. For Preview, open assets/scenes/loading.fire and press Play.
3. For an export, choose Web Mobile and select Loading as the start scene.
   Include Loading and Basic Gameplay. Build to build/web-mobile.
4. From that project folder, serve the export with:
     python -m http.server 7456 --directory build/web-mobile
   Open http://127.0.0.1:7456/ in a WebGL-capable browser.

Play and test
=============
Drag letters between available orthogonal cells. Start a word at its colored
pin and follow adjacent letters. Reset restores the board. Continue advances
after a win. For a quick check, clear ONE and TWO in Basic, PEA and LILY in
Freeze, and BLUE, PINK and BROWN in Connected Blocks.

For automated tests, install Node 20.19 or later and run from a project root:
  npm ci
  npm run lint
  npm test
  npx playwright install chromium
  npm run test:readiness -- http://127.0.0.1:7456/
  npm run test:browser -- http://127.0.0.1:7456/

The last two commands require the running Web Mobile export from step 4.
Set CHROMIUM_PATH to use an existing Chromium-based browser executable.

Design assumptions
==================
- A word may turn at right angles. Its path starts at the pinned first
  letter and visits each occupied cell at most once. A release commits the
  move. A canceled drag rolls it back.
- Each clear ticks the remaining Freeze counters once. At zero the ice is
  removed and the letter stays in its cell, consistent with I in the Freeze
  sample. The tile leaves the board when it later matches a word.
- A linked group translates as one shape. To clear it, the matched path
  includes all of its members. A group may carry a Freeze counter.
- Continue credits the reward once. The final level credits it automatically.
  Settings toggles sound. The demos include authored follow-up levels.

Review material
===============
See SUBMISSION.md for requirement coverage, the playable build links and
verification boundaries. The project docs contain the recorded video parity
reports and source manifests.
