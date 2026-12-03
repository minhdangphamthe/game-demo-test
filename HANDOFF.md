# Demo handoff

This branch ships PETS and SKY in Cocos Creator 2.4.15 with JavaScript.
A full playthrough awards 20 points. Use [README.txt](README.txt) for build, tests and solve routes.

## Runtime

- Loading preloads the gameplay scene. The presenter owns input, phases and points.
- The board and word matcher run in Node. The views render sprites, bitmap labels and tweens.
- Edit levels in `assets/puzzle/levels.js`. Keep asset and scene `.meta` files with their sources.
- Audio warms after startup. The view loads challenge skins before entry when possible.
- Layout and color settings live in `puzzle-config.js`. Preserve the frame checkpoints when editing them.

## Mechanics

- The board accepts orthogonal drags, uses fixed numbered pins, and keeps the last valid cell. Cancel restores the starting footprint.

## Reference frames

The source clips and extracted frame indexes were recorded in the separate
`reference/athena-materials` bundle at `a53dd8b`. The checked-in gameplay
baseline is `docs/screenshots/`. Use source PTS for video checkpoints.

- Basic reference frames 00001, 00422, 00450, 00494, 01172, 01358 and 01430 cover the board, preview, flight, tray, particles, reward and score carry. [Basic source clip](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view)

[Basic](docs/basic-gameplay-review.md) · [Current comparison](docs/visual-regression.md)
