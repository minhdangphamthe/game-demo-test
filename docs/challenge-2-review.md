# Challenge 2 review

COAST adds a vertical two-letter block and an L-shaped three-letter block. They share the drag, match, tray, completion and audio flow with the other levels.

## Video checkpoints

The companion materials contain the unchanged source MOV, **1,954 decoded frames** at 452 × 812, the full index with source PTS, a 33-frame sample at one-second intervals, and an annotated checkpoint CSV. The video contains only a video stream. [Challenge 2 reference video](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view)

| Reference frame | Observed behavior | Screenshot from the Web Mobile build |
| --- | --- | --- |
| 00001 at 0.000 s | Vertical OW and L-shaped INK are visible. | [Initial grid with AV and RAL](screenshots/challenge-2/14-coast-start.png) |
| 00744 at 12.500 s | INK moves toward P as a unit. | [RAL shifts two columns together](screenshots/challenge-2/17-coast-trio-moved.png) |
| 00819 at 13.750 s and 00864 at 14.500 s | PINK highlights, then the letters fly to the tray. | [Flight begins after CORAL is committed](screenshots/challenge-2/18-coast-trio-flight.png) |
| 00954 at 16.000 s, 01224 at 20.500 s and 01719 at 28.750 s | OW stays vertical across several moves. | [AV after translation by dragging V](screenshots/challenge-2/16-coast-pair-moved.png) |
| 01824 at 30.500 s | Both OW members appear in the completed BROWN path. | WAVE consumes both AV members after thaw. |
| 01914 at 32.000 s | Completion banner and sparks follow the last word. | [Final reward and 50-point total](screenshots/challenge-2/19-all-levels-complete.png) |

Both versions place the HUD above the tray and board and transfer solved letters to the tray. The two versions have different artwork, board shapes, words and reward styling. The source starts with a word already solved. COAST begins with an empty tray and demonstrates the group Freeze specified by the PDF. [AV thawed in place after SEA](screenshots/challenge-2/15-coast-thawed.png)

## Code review

- `PuzzleBoard` checks every member at each step before applying a shared offset. It clears source cells before filling the new footprint and restores the whole starting footprint on cancel.
- `WordMatcher` backtracks when a candidate path includes only part of a block. It also verifies the pinned letter against the word's first character. The board and matcher have no Cocos dependencies.
- `PuzzlePresenter` sends group movements to the existing `BoardView` methods and emits one placement sound for an accepted drop that clears no word. The view uses PNG sprite links and a bitmap font. The links disappear when solved letters fly individually to the tray.
- The README records two assumptions. Groups translate without rotating, and a match uses all members of a group.

## Verification

ESLint and **22 Node tests** passed. Chromium ran the Cocos Creator 2.4.15 Web Mobile release at 390 × 844 and 320 × 568 using touch through all five levels. The 1000 × 700 desktop scenario verifies mouse drag and resize. Checks cover blocked movement, simultaneous thaw, whole-group matching, tile flight, scoring, and the order of SFX and Web Audio buffer starts. The Node suite also checks rollback, row wrap, cutouts and partial-group paths. Mobile viewports used browser emulation.

## Checklist against the PDF

The PDF gives requirements without a numerical grading rubric.

| Scope | Checked requirement | Result |
| --- | --- | --- |
| Basic | Cocos Creator 2.4.15 and JavaScript | Pass |
| Basic | Topic and hidden target words for each level | Pass |
| Basic | Orthogonal drag, board bounds and no overlap | Pass |
| Basic | Matched target words clear | Pass |
| Basic | Distinct colors, fixed starters and length hints | Pass |
| Challenge 1 | Different grid sizes and shapes | Pass |
| Challenge 1 | Configurable counters tick per cleared word and unlock at zero | Pass |
| Delivery | `README.txt` documents build, run, test and assumptions | Pass |
| Delivery | Complete project ZIP through the GitHub download | Pass |
| Challenge 2 | Groups of two and three move as units | Pass |
| Challenge 2 | Configurable Freeze applies to the whole group | Pass |

**Mandatory 9/9. Optional Challenge 2 2/2.**
