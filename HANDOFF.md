# Connected Blocks handoff

COLORS (level 33), then COAST (level 34). Start at 340 points with RED in the tray. Clear BLUE, PINK, and BROWN and continue at 350. COAST adds two linked groups that thaw after different clears. Finish at 360.

Loading prepares the gameplay scene once and starts first-level skin prefetching independently. Input requests music on demand and game events fetch the effect they use. The presenter owns input, score and phases. The board and word matcher run without Cocos. The view consumes accepted moves, renders the themed HUD and board, and moves cleared letters into the tray. Level data is in `assets/resources/levels/<number>/level.json`.

## Evidence

- [Ordered ToDo verification](docs/todo-verification.md) records build and test results.
- The original [Challenge2.mov](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view) supplies the reference frames.
- [Decoded frame manifest](docs/screenshots/video/manifest.json) records source frame numbers, timestamps and hashes.
- [Video parity report](docs/video-parity/README.md) links each native-size comparison pair.
- [Build, tests and texture packer](README.txt) explains how to reproduce the run.
