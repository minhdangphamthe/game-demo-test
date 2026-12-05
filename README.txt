Word Puzzle - Connected Blocks
Cocos Creator 2.4.15 / JavaScript

Build and run
Open this project in Creator and preview assets/scenes/loading.fire.
For Web Mobile, include both scenes, start at Loading, and build to
build/web-mobile. Serve the build with the command below and open
http://localhost:7456/ in a WebGL browser.

  python -m http.server 7456 --directory build/web-mobile

Test
With Node 20.19 or later, run npm ci, then npm test.
In COLORS, drag a linked group and clear BLUE, PINK, and BROWN. Tap
Continue for COAST to test frozen groups. Use Reset to restore the board.

Design assumptions
- Words start at a pin, may turn 90 degrees, and never reuse a cell.
- Releasing commits a drag. Canceling restores the starting position.
- Dragging any letter moves its entire group without changing its shape.
  Every destination cell must be valid, and a match must use the whole group.
- Frozen groups thaw together and stay on the board until matched.
- COLORS starts with RED already solved, as in the reference. COAST is an
  added level with group Freeze counters of one and two.
- Settings toggles audio. Continue awards points and advances the level.
  The final level awards points automatically.
