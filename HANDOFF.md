# Basic Gameplay handoff

NUMBER, FARM, and MUSIC (levels 4–6), then FOOD (level 7). Start at 420 points and finish at 460. The video reaches MUSIC after the second reward. FOOD follows the video sequence and uses two four-letter words with only one empty cell.

Loading prepares the gameplay scene once and starts first-level skin prefetching independently. Input requests music on demand and game events fetch the effect they use. The presenter owns input, score and phases. The board and word matcher run without Cocos. The view consumes accepted moves, renders the themed HUD and board, and moves cleared letters into the tray. Level data is in `assets/resources/levels/<number>/level.json`.

## Evidence

- [Ordered ToDo verification](docs/todo-verification.md) records build and test results.
- The original [BasicGameplay.mov](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view) supplies the reference frames.
- [Decoded frame manifest](docs/screenshots/video/manifest.json) records source frame numbers, timestamps and hashes.
- [Video parity report](docs/video-parity/README.md) links each native-size comparison pair.
- [Build, tests and texture packer](README.txt) explains how to reproduce the run.
