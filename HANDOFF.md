# Demo handoff

This branch ships PETS, SKY, TREES, SPACE and COAST in Cocos Creator 2.4.15 with JavaScript.
A full playthrough awards 50 points. Use [README.txt](README.txt) for build, tests and solve routes.

## Runtime

- Loading preloads the gameplay scene. The presenter owns input, phases and points.
- The board and word matcher run in Node. The views render sprites, bitmap labels and tweens.
- Edit levels in `assets/puzzle/levels.js`. Keep asset and scene `.meta` files with their sources.
- Audio warms after startup. The view loads challenge skins before entry when possible.
- Layout and color settings live in `puzzle-config.js`. Preserve the frame checkpoints when editing them.

## Mechanics

- The board accepts orthogonal drags, uses fixed numbered pins, and keeps the last valid cell. Cancel restores the starting footprint.
- Cutouts block paths and movement. Each clear ticks all Freeze counters once. A thawed tile keeps its cell and can enter a later word.
- Any member can move a rigid group. Freeze applies to the group. A match consumes the whole group. Letters fly to the tray individually.

## Reference frames

The source clips and extracted frame indexes were recorded in the separate
`reference/athena-materials` bundle at `a53dd8b`. The checked-in gameplay
baseline is `docs/screenshots/`. Use source PTS for video checkpoints.

- Basic reference frames 00001, 00422, 00450, 00494, 01172, 01358 and 01430 cover the board, preview, flight, tray, particles, reward and score carry. [Basic source clip](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view)
- Challenge 1 frames 00001, 00560–00605, 00800 and 01010 cover cutouts, thaw, reuse and completion. [Challenge 1 source clip](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view)
- Challenge 2 frames 00001, 00744–00864, 00954, 01224, 01719, 01824 and 01914 cover the shapes, group movement, match and completion. [Challenge 2 source clip](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view)

[Basic](docs/basic-gameplay-review.md) · [Challenge 1](docs/challenge-1-review.md) · [Challenge 2](docs/challenge-2-review.md) · [Current comparison](docs/visual-regression.md)
