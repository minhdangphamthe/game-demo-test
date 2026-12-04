# Dynamic Grid and Freeze handoff

PLANT (level 8), then SPACE (level 9). Start at 360 points. PEA releases the frozen I in its original cell. Clear LILY and continue at 370. SPACE adds a larger irregular grid and two Freeze counters. Finish at 380.

Loading prepares the gameplay scene once and starts first-level skin prefetching independently. Input requests music on demand and game events fetch the effect they use. The presenter owns input, score and phases. The board and word matcher run without Cocos. The view consumes accepted moves, renders the themed HUD and board, and moves cleared letters into the tray. Level data is in `assets/resources/levels/<number>/level.json`.

## Evidence

- [Ordered ToDo verification](docs/todo-verification.md) records build and test results.
- The original [Challenge1.mov](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view) supplies the reference frames.
- [Decoded frame manifest](docs/screenshots/video/manifest.json) records source frame numbers, timestamps and hashes.
- [Video parity report](docs/video-parity/README.md) links each native-size comparison pair.
- [Build, tests and texture packer](README.txt) explains how to reproduce the run.
