WORD PUZZLE — BASIC GAMEPLAY

Open and run
============
1. Install Cocos Creator 2.4.15. In Cocos Dashboard, import this repository root.
2. Open assets/scenes/basic-gameplay.fire and click Preview.
3. For a Web Mobile export, open Project > Build, choose Web Mobile, set the
   start scene to Basic Gameplay, and click Build. Use Run or serve the output
   directory over HTTP. The project scene and assets do not require npm.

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
                puzzle-config.js declares levels, colors, audio and timings.
assets/scenes   One Cocos entry scene.
tests           Model and presenter tests, plus browser flow checks.

Technical notes
===============
The project uses Model–View–Presenter. The board and word matcher are plain
JavaScript. The presenter owns input and game flow and the Cocos view owns
layout, rendering, and animation.

The visual hierarchy and gameplay timing follow the Basic Gameplay video.
The artwork, two level layouts, tile colors, and score icon are original.
The reference displays a Settings icon, while this demo exposes Reset and
Continue. Different reference levels and optional Challenge 1 and 2 mechanics
are outside this branch.

Audio uses the Kenney Interface Sounds pack (CC0), converted to MP3.
The combo sound uses confirmation_003.ogg from the same pack.
The original background loop starts after the first touch or click.
Its volume is set to 0.12 and effects range from 0.32 to 0.46.
https://kenney.nl/assets/interface-sounds
See docs/kenney-interface-sounds-license.txt.

Rendering uses PNG sprites and a bitmap font. Web Mobile runs with WebGL.

See docs/feedback-review.md for cue routing and extension points.
