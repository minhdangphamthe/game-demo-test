# Word Puzzle

Three Cocos Creator 2.4.15 demos share the same word-puzzle flow.
Each branch has a complete Creator project and build instructions.

| Demo | Levels |
| --- | --- |
| [Basic Gameplay](https://github.com/minhdangphamthe/game-demo-test/tree/demo/01-basic-gameplay) | PETS and SKY |
| [Dynamic Grid and Freeze](https://github.com/minhdangphamthe/game-demo-test/tree/demo/02-dynamic-grid-freeze) | PETS, SKY, TREES and SPACE |
| [Connected Blocks](https://github.com/minhdangphamthe/game-demo-test/tree/demo/03-connected-blocks) | PETS, SKY, TREES, SPACE and COAST |


## Verification

| Demo | Baselines | Set mean | Lowest matching state |
| --- | ---: | ---: | ---: |
| [Basic Gameplay](https://github.com/minhdangphamthe/game-demo-test/blob/demo/01-basic-gameplay/docs/visual-regression.md) | 9 | 98.51% | 96.04% |
| [Dynamic Grid and Freeze](https://github.com/minhdangphamthe/game-demo-test/blob/demo/02-dynamic-grid-freeze/docs/visual-regression.md) | 16 | 98.35% | 96.04% |
| [Connected Blocks](https://github.com/minhdangphamthe/game-demo-test/blob/demo/03-connected-blocks/docs/visual-regression.md) | 21 | 97.92% | 96.04% |

The Connected Blocks branch continues past SPACE into COAST. Its inherited final SPACE frame is listed with the branch-specific difference in the report.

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
