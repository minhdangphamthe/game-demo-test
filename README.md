# Word Puzzle

[Submission checklist and review guide](docs/submission.md) · [Build, run, and test instructions](README.txt)

Three standalone Cocos Creator 2.4.15 projects use the provided Athena art.
Each branch includes its source-frame manifest, browser replay and video parity report.

| Demo | Video scenario | Reference frames |
| --- | --- | ---: |
| [Basic Gameplay](https://github.com/minhdangphamthe/game-demo-test/tree/demo/01-basic-gameplay) | NUMBER, FARM, and MUSIC | 35 |
| [Dynamic Grid and Freeze](https://github.com/minhdangphamthe/game-demo-test/tree/demo/02-dynamic-grid-freeze) | PLANT | 35 |
| [Connected Blocks](https://github.com/minhdangphamthe/game-demo-test/tree/demo/03-connected-blocks) | COLORS | 35 |

## Shared gameplay

[shared/puzzle](shared/puzzle) is the source of truth for the three demos. It owns the board model, word matcher, game loop, input, letter flights, common UI, loading, level updates, and sound routing. Level data enables cutouts, frozen tiles, and linked groups. Each demo provides its own level layouts, board skin, completion art, and animation settings.

Run `node tools/sync-core.cjs` from main to copy the shared modules to the three existing demo worktrees (`.worktrees/basic`, `.worktrees/freeze`, and `.worktrees/blocks`). Freeze and Connected Blocks share the Challenge completion view and its art packer from [shared/challenge](shared/challenge). Run `node tools/sync-core.cjs --check` to detect divergence. Each demo branch can build independently in Cocos Creator. [Shared-module and replay verification](docs/shared-core.json)

## Level packs and prefabs

The gameplay screen discovers levels under `assets/resources/levels` and instantiates the board and pieces from Cocos prefabs. An artist can edit the shared prefab templates or add a level-specific board, cell, tile or blocker prefab. [Level pack authoring](docs/level-packs.md)

## Sprite-based rendering

Web Mobile starts in WebGL. The playable board frame is assembled from baked edge and corner sprites, and the tray uses an image stencil. Game text and the bold Loading captions use bitmap fonts. The outline and loading font are generated offline with `docs/make-board-rim.py` and `docs/make-bitmap-font.py`. [Rendering audit](docs/rendering.json).

## Video verification

The videos from the technical test PDF are the reference source. Frame PNGs
retain the original size and presentation timestamps. Each branch reports
UI, layout, position, and transformation against the corresponding
native Web Mobile replay. The geometry target is 90% in each metric for every frame.
The evidence images retain the original colors.

The original Web Mobile parity run had 92 of 105 checkpoints at 90% or higher
in all four geometry metrics. Each report contains 35 native-resolution pairs.

- [Basic Gameplay checkpoints](https://github.com/minhdangphamthe/game-demo-test/blob/demo/01-basic-gameplay/docs/video-parity/report.md) passed 27 of 35. The replay finished four levels at 460 points.
- [Dynamic Grid and Freeze checkpoints](https://github.com/minhdangphamthe/game-demo-test/blob/demo/02-dynamic-grid-freeze/docs/video-parity/report.md) passed 30 of 35. The replay finished two levels at 380 points.
- [Connected Blocks checkpoints](https://github.com/minhdangphamthe/game-demo-test/blob/demo/03-connected-blocks/docs/video-parity/report.md) passed all 35. The replay finished two levels at 360 points.

The later Basic completion-screen pass reached 28 of 35 checkpoints and kept the four-level replay at 460 points. [Basic win-screen review](docs/basic-win.md)

The Challenge win-screen review compares all 226 visible win frames and records the remaining particle-position differences. [Challenge win-screen review](docs/challenge-win.md)

The completion sheets use CC0 source masks for the rounded stars and the Basic halo. [Win VFX art sources](docs/win-vfx-art.md)

All three demos passed the 320 × 568 assisted-touch check and an actual
Continue tap with a star drawn over the button. The [responsive evidence](docs/responsive)
records 182 checks across portrait and landscape viewports, with zero flagged layouts.
The completion replays verified the display fonts and spark ordering on all
eight levels. Freeze and Connected Blocks also verified the curved title.

[Open the three demos on Netlify](https://effulgent-tapioca-04a078.netlify.app/)

`docs/extract-video-frames.py` regenerates the reference PNGs from the MOVs.
Each branch's `README.txt` explains how to build, run, and test its demo.

The VFX replay checks the first level of each Web Mobile build with touch input.
The stills compare individual effects at their visible phases. [Interaction audio and frame-by-frame review](docs/interactions/README.md). [HUD placement and letter-flight review](docs/flight-review/README.md).

- [Basic reward](docs/vfx/basic-card.png) and [replay log](docs/vfx/basic-audit.json)
- [Freeze shards](docs/vfx/freeze-shards.png) and [replay log](docs/vfx/freeze-audit.json)
- [Connected Blocks completion sparks](docs/vfx/blocks-sparks.png) and [replay log](docs/vfx/blocks-audit.json)

## To do

Checked items are implemented. See the ordered verification reports for [Basic Gameplay](https://github.com/minhdangphamthe/game-demo-test/blob/demo/01-basic-gameplay/docs/todo-verification.md), [Dynamic Grid and Freeze](https://github.com/minhdangphamthe/game-demo-test/blob/demo/02-dynamic-grid-freeze/docs/todo-verification.md), and [Connected Blocks](https://github.com/minhdangphamthe/game-demo-test/blob/demo/03-connected-blocks/docs/todo-verification.md).

- [x] Reach a playable board in under two seconds. All 15 Windows Chrome visits at 390 × 844 over loopback took 388–876 ms. The visible Loading scene took 131–176 ms. [Startup and sprite progress evidence](docs/readiness/README.md)
- [x] Show a loading logo and progress bar.
- [x] Preload the gameplay scene and upcoming level skins.
- [x] Pack UI sprites into shared sheets.
- [x] Compress texture downloads.
- [x] Defer audio and challenge textures until needed.
- [x] Fit the HUD, tray and board to mobile and desktop viewports.
- [x] Animate the transition to the next level.
- [x] Play the completion title, sparks and reward sequence.
- [x] Use a difficulty curve for the shipped levels.
- [x] Keep level data in its own file.
- [x] Support versioned hot updates for level data.

## Backlog

- [ ] Booster objects
- [ ] Breakable objects
- [ ] Bonus objects
- [ ] Blocker objects
- [ ] Obstacle objects
