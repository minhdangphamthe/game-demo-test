Word Puzzle - Dynamic Grid & Freeze
Cocos Creator 3.8.8 / TypeScript

Build and run
Open this project in Creator and preview assets/scenes/loading.scene.
For Web Mobile, include both scenes, start at Loading, and build to
build/web-mobile. Serve the build with the command below and open
http://localhost:7456/ in a WebGL browser.

  python -m http.server 7456 --directory build/web-mobile

Test
With Node 20.19 or later, run npm ci, then npm test.
In PLANT, clear PEA to thaw I, then use I to clear LILY. Tap Continue
for SPACE. Use Reset to restore the current board.

Design assumptions
- Words start at a pin, may turn 90 degrees, and never reuse a cell.
- Releasing commits a drag. Canceling restores the starting position.
- Each cleared word reduces every Freeze counter by one. At zero, the
  letter becomes movable in the same cell, as in the reference video.
- SPACE is an added level with two independent Freeze counters.
- Settings toggles audio. Continue awards points and advances the level.
  The final level awards points automatically.

Browser verification
	Install Chromium with npx playwright install chromium.
	With the Web Mobile build served locally, run npm run test:browser.

Migration
	This branch was converted from its corresponding Creator 2.4.15 demo.
	Use Cocos Creator 3.8.8 to import the project and build Web Mobile.
	The migrate:* scripts use the shared cocos_creator_3x_tools checkout.
	To build through the CLI with Creator in a different location, run:
	npm run migrate:build -- --creator <Creator install folder>
