# Athena Studio test submission

Start with the root `README.txt`, then open the source branch for the scenario you want to review. Each branch is a standalone Cocos Creator 2.4.15 project with its own instructions. [Build, run and test instructions](../README.txt)

## Submission checklist

- [x] The three project sources are present and the optional Connected Blocks challenge is included.
- [x] `README.txt` documents how to build, run and test the solution and explains the design assumptions.
- [ ] Package the complete projects and `README.txt` as a ZIP.
- [ ] Upload that ZIP to cloud storage and verify that the reviewer can download it.

## Review the prototype

- **Basic Gameplay** covers numbered pins, orthogonal movement, word matching, letter flights and rewards. Start with NUMBER. [Source branch](https://github.com/minhdangphamthe/game-demo-test/tree/demo/01-basic-gameplay) · [Playable build](https://6b1266fd4db59e8d1e5c9d19--effulgent-tapioca-04a078.netlify.app/basic/)
- **Dynamic Grid and Freeze** covers cutouts, varying board sizes, and counters that tick on a word clear. Clear PEA to watch I thaw in place. [Source branch](https://github.com/minhdangphamthe/game-demo-test/tree/demo/02-dynamic-grid-freeze) · [Playable build](https://6b1266fd4db59e8d1e5c9d19--effulgent-tapioca-04a078.netlify.app/freeze/) · [Thaw review](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/freeze-thaw.md)
- **Connected Blocks** covers the optional rigid two- and three-letter groups, including configurable Freeze. COLORS starts with RED in the tray. The COAST follow-up exercises multiple counters. [Source branch](https://github.com/minhdangphamthe/game-demo-test/tree/demo/03-connected-blocks) · [Playable build](https://6b1266fd4db59e8d1e5c9d19--effulgent-tapioca-04a078.netlify.app/blocks/)

## Implementation and verification

The board model and word matcher run in plain JavaScript. The presenter coordinates input and progression. Views bind to prefab instances and use sprites and bitmap fonts. Numbered JSON folders define the levels, and a typed asset loader prepares prefab overrides and loads effect and audio assets when needed. [Level pack guide](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/level-packs.md)

The project READMEs cover build, run, and unit tests. Each demo has startup and browser replay scripts in its tests folder. The repo records the measurements from the visual reviews, including remaining differences in individual particles and flight frames. Startup measurements cited in the repo used a local server. [Letter-flight review](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/matching-flight-polish.md) · [Challenge win review](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/challenge-win.md) · [Startup evidence](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/readiness/README.md) · [Art sources](https://github.com/minhdangphamthe/game-demo-test/blob/main/docs/win-vfx-art.md)

The official submission calls for the cloud download link to the source ZIP. The playable links let reviewers try the mechanics in a browser.
