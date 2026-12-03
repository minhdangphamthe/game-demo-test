WORD PUZZLE — BASIC GAMEPLAY

Open and run
============
1. Install Cocos Creator 2.4.15 and import this folder in Cocos Dashboard.
2. Open assets/scenes/loading.fire and click Preview. Loading preloads the
   gameplay scene. Open basic-gameplay.fire to preview the board directly.
3. For Web Mobile, set Loading as the start scene and include both scenes.
   Click Build and serve the output over HTTP. Creator needs no npm packages.

Controls and verification
=========================
Drag a letter through free cells in its row or column. Turn by passing through
an empty corner cell. Release to commit the last valid cell. Word paths start
at their numbered pin and can turn between adjacent cells. Each cell counts
once. Reset restores the active board. Continue advances from PETS to SKY.

PETS
- Drag A up one cell to clear CAT.
- Drag the bottom-right O left one cell, then drag G down one cell to clear DOG.

SKY
- Drag U two cells up, then move N one cell left to clear SUN along a bend.
- In one gesture drag O left one cell, then two cells down to clear FOG.

The score starts at zero. Continue claims the ten-point reward and advances.
The final board applies its ten points when the reward card appears and ends
the demo. No progress is saved across reloads.
Reset and Continue tint on hover and press. An accepted click shows a
confirmation sprite and plays one click sound.
Cancel rolls the entire gesture back, including on focus loss or resize.
An invalid direction, blocked cell, or boundary leaves the last valid position.

Code checks
===========
Run npm ci, npm run lint, and npm test with Node 20.19+.
For the browser checks, install Playwright Chromium with
  npx playwright install chromium
then start a Cocos web preview or serve the Web Mobile build and run
  npm run test:browser -- http://localhost:7456/
Set CHROMIUM_PATH to use an existing Chromium and GAME_SCREENSHOTS to save images.
Omit the URL to run against a local preview on port 3000.

Project layout
==============
assets/puzzle   Board and word matcher, presenter, Cocos component and views.
                levels.js holds level data. puzzle-config.js holds UI and audio settings.
assets/scenes   Loading scene and gameplay scene.
tests           Model and presenter tests, plus browser flow checks.

Technical notes
===============
The project uses Model–View–Presenter. The board and word matcher are plain
JavaScript. The presenter owns input and game flow and the Cocos view owns
layout, rendering, and animation.

The visual hierarchy and gameplay timing follow the Basic Gameplay video.
The two level layouts, tile colors and score icon come from this project.
The skin uses textures adapted from the Athena Studio test asset pack.
The reference displays a Settings icon, while this demo exposes Reset and
Continue. Different reference levels and optional Challenge 1 and 2 mechanics
are outside this branch.

Audio uses the Kenney Interface Sounds pack (CC0), converted to MP3.
The combo sound uses confirmation_003.ogg from the same pack.
The original background loop starts after the first touch or click.
Its volume is set to 0.12 and effects range from 0.32 to 0.46.
https://kenney.nl/assets/interface-sounds
See docs/kenney-interface-sounds-license.txt.

Gameplay uses atlas sprites and a bitmap font. Web Mobile uses WebGL.

See docs/feedback-review.md for cue routing and extension points.


Level catalog
=============
The shipped catalog is assets/puzzle/levels.js. Edit play order there.
Set Level Update Url on the Puzzle Game component to an HTTPS endpoint
serving {"version": 2, "levels": [...]}. Allow CORS for Web Mobile and
revalidate the JSON in the CDN cache. Publish the full, ordered catalog
with the same level shape as levels.js. The request starts after the board
is available. A valid update affects upcoming levels in the current session.
The current board and score stay intact. A missing, old or invalid response
leaves the bundled levels available. Playtest each new layout before release.

Art and visual verification
===========================
The core sheet uses recolored Athena background, tile, well and button art.
Challenge branches add cutout, ice and connected-block artwork as needed.
The source palette is adapted to the demo HUD and target color cues.
https://drive.google.com/drive/folders/1QsUFRmBE_KTvF7jbRT0zwmatp7Z0QsnW
With the Drive Textures folder downloaded, use Pillow to repack the art.

  python docs/pack-athena-textures.py <Textures-folder>

See docs/visual-regression.md for frame comparisons and how to score a
fresh browser run.
