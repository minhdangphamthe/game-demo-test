# Athena Studio test submission

The submission ZIP contains three standalone Cocos Creator 2.4.15 projects, a root `README.txt`, and a source revision manifest. Start with the root README, then open the folder for the scenario you want to review. [Download the source ZIP](https://github.com/minhdangphamthe/game-demo-test/releases/download/athena-test-submission/athena-word-puzzle-submission.zip)

## Review the prototype

- **Basic Gameplay** covers numbered pins, orthogonal movement, word matching, letter flights and rewards. Start with NUMBER. [Source branch](https://github.com/minhdangphamthe/game-demo-test/tree/demo/01-basic-gameplay) · [Playable build](https://6b1266fd4db59e8d1e5c9d19--effulgent-tapioca-04a078.netlify.app/basic/)
- **Dynamic Grid and Freeze** covers cutouts, varying board sizes, and counters that tick on a word clear. Clear PEA to watch I thaw in place. [Source branch](https://github.com/minhdangphamthe/game-demo-test/tree/demo/02-dynamic-grid-freeze) · [Playable build](https://6b1266fd4db59e8d1e5c9d19--effulgent-tapioca-04a078.netlify.app/freeze/) · [Thaw review](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/freeze-thaw.md)
- **Connected Blocks** covers the optional rigid two- and three-letter groups, including configurable Freeze. COLORS starts with RED in the tray. The COAST follow-up exercises multiple counters. [Source branch](https://github.com/minhdangphamthe/game-demo-test/tree/demo/03-connected-blocks) · [Playable build](https://6b1266fd4db59e8d1e5c9d19--effulgent-tapioca-04a078.netlify.app/blocks/)

## Implementation and verification

The board model and word matcher run in plain JavaScript. The presenter coordinates input and progression. Views bind to prefab instances and use sprites and bitmap fonts. Numbered JSON folders define the levels, and a typed asset loader prepares prefab overrides and loads effect and audio assets when needed. [Level pack guide](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/level-packs.md)

The project READMEs provide commands for unit tests, startup checks and a complete browser replay. The repo records the measurements from the visual reviews, including remaining differences in individual particles and flight frames. Startup measurements cited in the repo used a local server. [Letter-flight review](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/matching-flight-polish.md) · [Challenge win review](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/challenge-win.md) · [Startup evidence](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/readiness/README.md) · [Art sources](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/win-vfx-art.md)

Submit the public ZIP link with the application. The playable links are useful for reviewing the mechanics in a browser.
