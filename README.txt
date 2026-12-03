WORD PUZZLE — BASIC GAMEPLAY AND BOTH CHALLENGES

Build and run
=============
1. Install Cocos Creator 2.4.15. In Cocos Dashboard, import this project folder.
2. Open assets/scenes/basic-gameplay.fire and click Preview. The scene starts
   with Basic Gameplay and advances to both Challenges through Continue.
3. For Web Mobile, open Project > Build, select Web Mobile and use Basic
   Gameplay as the start scene. Click Build and serve the result over HTTP.
   Opening and building the Cocos project does not require npm.

Controls and verification
=========================
Drag a letter through free cells in the same row or column. To turn, drag
through the intermediate cell. Releasing over an invalid position keeps the
last valid cell. Cancelling a touch restores the starting cell.

Words start at their numbered, fixed letter. Their letters must occupy
orthogonally adjacent cells. A word path can turn and visit each cell once.
The matched word moves to the tray and its cells become free.

Challenge 1 uses level-defined rectangular row arrays with cutouts. Cutouts
block movement and word paths. Blue ice tiles display their remaining clears.
A frozen tile stays fixed and cannot be used in a match. Every cleared word
decrements all active counters once. At zero, the ice disappears and the
letter stays where it is. This follows the I tile shown thawed on the board
in the Challenge 1 video. A thawed letter may join a match immediately. Reset
restores the board and all initial counters for the current level.

PETS — Basic
- Drag A up to clear CAT.
- Drag the bottom-right O left, then drag G down to clear DOG.

SKY — Basic
- Drag U two cells up, then drag N left to clear SUN.
- Drag O left one cell, then down two cells to clear FOG.

TREES — Challenge 1, 3 rows by 4 columns
- Try moving the frozen I right into the empty cell. The tile stays fixed.
- Drag A up to clear OAK. I loses the ice and remains in its cell.
- Drag I up. Drag the bottom-right N left one cell, then up one cell to
  clear PINE.

SPACE — Challenge 1, 4 rows by 5 columns
- Drag U right one cell, then up one cell to clear SUN.
- The upper O thaws. The lower O changes from 2 to 1.
- Drag Y left two cells, then down one cell to clear SKY. The lower O thaws.
- Drag the upper O down and the right-hand N down to clear MOON.

COAST — Challenge 2, connected blocks
- Try moving the frozen AV by dragging V left. The pair stays fixed.
- Drag E up to clear SEA and unlock AV.
- Drag V left two cells. A travels with it. Drag the right-edge E left two
  cells, then down one to clear WAVE.
- Drag the bottom-left O right one cell and up one. Drag R left two cells
  to move the L-shaped group and clear CORAL.

A pair or trio translates without rotating. Any member can start the drag.
A move stops as soon as any member is blocked. A match clears a group when
its path includes all members. The video shows rigid translation and
full-group matches. COAST demonstrates group Freeze from the PDF. At zero,
all members become movable together.

Continue applies the ten-point reward and advances. The last board applies
its reward when the card appears. A full playthrough ends at 50 points.
Progress resets on reload. The levels and visual assets are original. The
project covers Basic Gameplay, Challenge 1 and optional Challenge 2.

Gameplay feedback
=================
Pressing a movable tile shows a pulse. Drag and snap use tweens. A pinned
or frozen tile, or a blocked release, shows a rejection pulse. Cancellation
restores the starting cell. A matched word triggers a sprite burst and
then flies into the tray. The next consecutive match shows COMBO x2 and
uses a dedicated sound. A legal reposition without a match resets the
streak. Combo never changes the reward. Winning shows the title, sparks
and the reward card in that order. The score pulses when points are credited.
Reset and Continue tint on hover and press. An accepted click shows a
confirmation sprite and plays one click sound. The game has no level-loss
state. Rejected input uses the blocked cue.

Code and browser checks
=======================
Use Node 20.19 or later. Run npm ci, npm run lint, and npm test. For browser
checks, install Chromium with npx playwright install chromium, start a Cocos
web preview or serve the Web Mobile export and run:

  npm run test:browser -- http://localhost:7456/

Optional environment variables are CHROMIUM_PATH for an installed Chromium
and GAME_SCREENSHOTS for the browser screenshots directory.

Project layout
==============
assets/puzzle   MVP gameplay files, Cocos view and declarative level data
assets/scenes   One entry scene
assets/ui       PNG sprites and bitmap font
tests           Model, presenter and browser checks
docs            Frame comparisons and audio attribution

Audio uses Kenney Interface Sounds (CC0), converted to MP3.
The combo sound uses confirmation_003.ogg from the same pack.
The original background loop starts after the first touch or click.
Its volume is set to 0.12 and effects range from 0.32 to 0.46.
https://kenney.nl/assets/interface-sounds
See docs/kenney-interface-sounds-license.txt and docs/puzzle-sans-license.txt.

Rendering uses PNG sprites and a bitmap font. Web Mobile runs with WebGL.

See docs/feedback-review.md for cue routing and extension points.
