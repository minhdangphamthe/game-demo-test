# Word Puzzle — Connected Blocks

Cocos Creator 2.4.15 and JavaScript. This branch ships PETS, SKY, TREES, SPACE and COAST.

[Build and play](README.txt) · [Handoff](HANDOFF.md) · [Frame comparison](docs/visual-regression.md)

## Level progression

| Level | Skill |
| --- | --- |
| PETS | Introduce pins and one-cell slides. Two targets. |
| SKY | Introduce turns and multi-cell moves. Two targets. |
| TREES | Introduce cutouts and a one-clear Freeze counter. Two targets. |
| SPACE | Require clear ordering with two Freeze counters. Three targets. |
| COAST | Introduce rigid pair and trio movement and Freeze on a group. Three targets. |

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
