# Basic Gameplay review

The review used the original [BasicGameplay.mov](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view). The video contains 2,505 decoded frames. Frame numbers below are one-based and the times use the source presentation timestamps.

## Frame comparison

| Source frame | Observation | Demo verification |
| --- | --- | --- |
| 00001 · 0.000 s | The topic tray sits above the centered board. Each pinned tile has a color and a length badge. | [Starting board and anchors](screenshots/01-board.png) |
| 00422 · 7.200 s | All three tiles share the pinned letter's color when they form the target word. | [Match preview while dragging](screenshots/02-word-preview.png) |
| 00450 · 7.667 s | The first letter has left its cell while the other two are still on the board. | [Staggered flight from the matched cells](screenshots/03-letter-flight.png) |
| 00494 · 8.400 s and 01130 · 19.000 s | The newest solved word occupies the lower row of the tray. An earlier word moves up when the next word arrives. | [First solved word in the lower row](screenshots/04-solved-word.png) and a browser test for both row positions. The first solved row is at 21.3% of viewport height in the demo and 21.5% in the reference frame. |
| 01142 · 19.200 s, 01172 · 19.700 s, and 01235 · 20.750 s | The completion title appears first, then the particles, then the reward and Continue. | [Completion entrance](screenshots/05-completion-sparks.png) and [reward card](screenshots/06-reward.png) |
| 01358 · 22.800 s and 01430 · 24.000 s | The preview shows +10 while the score is still 420. The next board opens at 430. | [Reward before Continue](screenshots/06-reward.png) and [the next board with the carried score](screenshots/07-next-level.png). |

The demo uses its own artwork and the two authored levels PETS and SKY. The source shows a settings button and a further level after its second reward. The demo exposes Reset and Continue, then ends at its second reward. Its last reward is credited when the card appears because there is no subsequent Continue action. The source MOV has no audio stream. SFX checks cover when the selected demo sounds play.

## Code review and fixes

- **Board movement.** Touch input during an immediate turn reproduced a diagonal rendering segment. The vertical segment started at x ≈ 17.5 while the destination column was at x = 0. The board now returns the accepted segment and the view aligns that segment to its row or column before animating. Cancellation restores the original cell directly. The same browser test covers the turn and cancellation.
- **Tray and reward.** The previous layout put the first solved word directly in the upper row and credited the reward while the card was open. The newest word now lands in the lower row, older words move up, and Continue credits the reward once before it opens the next board. The completion sequence follows the observed title, particles, and reward order.
- **MVP separation.** The board and backtracking matcher are plain JavaScript and have no scene or audio dependencies. The presenter owns the active pointer, phases, rewards, and level progression. The board view consumes accepted movements. The scene component binds input and viewport changes. The existing level data, timing, and audio cues stay in configuration.
- **Level data limits.** Basic ships with two 3×3 layouts. The board derives dimensions from rectangular data and assumes valid anchors in that data. An irregular board, Freeze, and connected blocks still need their own implementation and tests.

## Verification

In the original Basic review, ESLint and 12 Node tests passed. The browser suite used the release Web Mobile export built by Cocos Creator 2.4.15. The WebGL build passed two complete touch playthroughs at 390 × 844 and 320 × 568, plus desktop mouse and viewport resize at 1000 × 700. The suite covers blocked and pinned tiles, fast turns, cancelled drags, a second finger, Reset, staggered flight, tray reflow, reward timing, score carry and actual Web Audio buffer starts. On Chromium the engine logs one diagnostic when it tries to cancel a native non-cancelable touchcancel event. The test still verifies rollback and silence.

The Web Mobile export was built with Creator 2.4.15. Physical mobile devices remain unverified.

## PDF completion score

The PDF gives no scoring weights. The audit uses equal weight for each required group below. Challenge 2 is optional.

| Required group | Result | Points |
| --- | --- | ---: |
| Cocos Creator 2.4.15 and JavaScript | Runtime and project structure checked | 1 |
| Topic and hidden words per level | Both levels play through | 1 |
| Orthogonal movement within the board, without overlaps | Model checks and real browser regression passed | 1 |
| Detecting and clearing target words | Both levels and alternative PETS solve order passed | 1 |
| Word colors, fixed starting letters and length badges | Checked against screenshots and input tests | 1 |
| Challenge 1 boards of different sizes and shapes | No playable Challenge 1 build | 0 |
| Challenge 1 Freeze counters | No implementation | 0 |
| README with build, run, test and documented assumptions | Included in the Basic branch | 1 |
| Submission ZIP for the complete required project via cloud link | Required gameplay and final submission are pending | 0 |

**Basic gameplay coverage is 5/5. Full required PDF coverage is 6/9, or 6.7/10 on this audit scale.** The two optional Challenge 2 groups covering connected blocks and their Freeze attributes are at 0/2.
