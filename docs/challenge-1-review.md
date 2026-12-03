# Challenge 1 verification

This branch extends the playable Basic levels with two original layouts. TREES is 3 rows by 4 columns and has a Freeze counter of 1. SPACE is 4 rows by 5 columns and starts with counters of 1 and 2. The scene and presenter are shared across the four levels.

## Source-frame comparison

The Challenge 1 source video yielded **1,150 frames** at its original 452 × 812 dimensions. The companion materials branch holds the unchanged MOV, all frames, an index with source PTS, and a checkpoint CSV in `test-materials/frames/challenge-1/`. [Challenge 1 video](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view)

| Source frame | What to compare | Check in this build |
| --- | --- | --- |
| 00001 · 0.000 s | A nonrectangular board with ice in an occupied cell | TREES renders the cutout and separate ice counter. |
| 00320 · 5.500 s | The first word remains unsolved and the ice is still present | A frozen tile cannot slide into a free neighbor. Blocked input leaves the counter unchanged. |
| 00560 · 9.500 s to 00605 · 10.250 s | Ice breaks as the first word clears, and I stays on the board | OAK triggers the only tick in TREES and its I becomes available at the same position. The demo shows thaw by restoring the tile face and removing the counter. |
| 00800 · 13.500 s | A previously frozen letter contributes to the next word | The same thawed I can be moved into PINE. |
| 01010 · 17.000 s | The level completes after the last word resolves | Challenge 1 follows the shared word-flight and completion sequence. |

SPACE also verifies two active counters ticking together. After SUN, the first O thaws and the second counter becomes 1. After SKY, the second O thaws. Both letters then contribute to MOON.

## Implementation boundaries

The model keeps a playable-cell mask alongside the flat tile array. One counter field belongs to each tile. The matcher treats empty cells, cutouts and frozen tiles as unavailable in word paths. The presenter refreshes the view during the existing word clear. The view draws the same grid with missing cells omitted and shows the current ice counters. Reset copies the initial tile state.

## Test results

ESLint and all 16 Node tests passed. The browser regression used the Cocos Creator 2.4.15 release Web Mobile export in Chromium. WebGL passed the complete four-level touch playthrough at 390 × 844 and 320 × 568, plus the desktop mouse and resize scenario. Browser assertions cover cutouts, the frozen drag attempt, counter badges, Reset restoring ice, both sequential decrements and the final score of 40. The browser also verifies the order of SFX events and actual Web Audio buffer starts.

[Irregular board with ice](screenshots/challenge-1/08-trees-frozen.png) · [Thawed I stays in place](screenshots/challenge-1/09-trees-thawed.png) · [Both SPACE counters](screenshots/challenge-1/10-space-frozen.png) · [One counter left](screenshots/challenge-1/11-space-one-turn-left.png) · [Both letters available](screenshots/challenge-1/12-space-thawed.png) · [Completion](screenshots/challenge-1/13-challenge-complete.png)
