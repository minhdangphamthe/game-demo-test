# Basic Gameplay handoff

NUMBER, FARM, and MUSIC (levels 4–6). Start at 420 points and finish at 450. The video reaches MUSIC after the second reward.

Loading preloads the gameplay scene. The presenter owns input, score and phases. The board and word matcher run without Cocos. The view consumes accepted moves, renders the themed HUD and board, and moves cleared letters into the tray. Level data is in `assets/puzzle/levels.js`.

## Evidence

- The original [BasicGameplay.mov](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view) supplies the reference frames.
- [Decoded frame manifest](docs/screenshots/video/manifest.json) records source frame numbers, timestamps and hashes.
- [Video parity report](docs/video-parity/README.md) links each native-size comparison pair.
- [Build, tests and texture packer](README.txt) explains how to reproduce the run.
