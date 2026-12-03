# Word Puzzle

Three Cocos Creator 2.4.15 demos share the same word-puzzle flow.
Each branch has a complete Creator project and build instructions.

| Demo | Levels |
| --- | --- |
| [Basic Gameplay](https://github.com/minhdangphamthe/game-demo-test/tree/demo/01-basic-gameplay) | PETS and SKY |
| [Dynamic Grid and Freeze](https://github.com/minhdangphamthe/game-demo-test/tree/demo/02-dynamic-grid-freeze) | PETS, SKY, TREES and SPACE |
| [Connected Blocks](https://github.com/minhdangphamthe/game-demo-test/tree/demo/03-connected-blocks) | PETS, SKY, TREES, SPACE and COAST |


## Verification

| Demo | Baselines | Set mean | Lowest match |
| --- | ---: | ---: | ---: |
| [Basic Gameplay](https://github.com/minhdangphamthe/game-demo-test/blob/demo/01-basic-gameplay/docs/visual-regression.md) | 9 | 98.30% | 95.65% |
| [Dynamic Grid and Freeze](https://github.com/minhdangphamthe/game-demo-test/blob/demo/02-dynamic-grid-freeze/docs/visual-regression.md) | 16 | 98.49% | 96.07% |
| [Connected Blocks](https://github.com/minhdangphamthe/game-demo-test/blob/demo/03-connected-blocks/docs/visual-regression.md) | 21 | 98.26% | 95.84% |

All 46 checked-in baselines passed 90% in foreground color, position,
structure and full-frame color. The Connected Blocks report includes the
SPACE reward before Continue and the transition into COAST.

## To do

- [x] Reach a playable board in under one second on the target startup profile.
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
