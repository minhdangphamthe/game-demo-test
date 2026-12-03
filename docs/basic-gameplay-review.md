# Basic Gameplay review

I sampled [BasicGameplay.mov](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view) at **1.2-second** intervals. The 35 frames run from **00:00.0 to 00:40.8**. The table groups adjacent frames where they show the same interaction.

| Frames | Time | Reference observation and implementation |
| --- | --- | --- |
| 01–02 | 00:00.0–00:01.2 | The topic tray sits above a centered square board. Two colored pins show their word lengths. The demo keeps that hierarchy and ships an original theme, board, and artwork. |
| 03–06 | 00:02.4–00:06.0 | A movable letter changes cells and can be repositioned during a drag. The demo allows movement through empty cells in rows and columns, highlights matching prefixes, and resolves on release. |
| 07–08 | 00:07.2–00:08.4 | The first solved word travels to the tray, leaving empty cells. Separate letter tweens preserve their order and word color. |
| 09–15 | 00:09.6–00:16.8 | The next word is rearranged through open cells. An existing word remains visible while the player works on another one. |
| 16–17 | 00:18.0–00:19.2 | The final word flies to the tray before the completion view opens. Completion particles start as the title enters. |
| 18–20 | 00:20.4–00:22.8 | The reward card and Continue appear. The demo awards 10 points once and enables Continue after its entrance. |
| 21–23 | 00:24.0–00:26.4 | The next level shows a fresh board, a new topic, and the previous score. The first match in this reference level runs vertically. |
| 24–28 | 00:27.6–00:32.4 | A partial word takes its pin's color. The final match demonstrates a turn. The original SKY level has a similarly bent solution, and the matcher also searches branching paths through repeated letters. |
| 29–32 | 00:33.6–00:37.2 | The second reward repeats the same sequence and carries its score forward. The two-level demo ends at its second reward. |
| 33–35 | 00:38.4–00:40.8 | The reference settles on its next board. The earlier PETS-to-SKY transition covers this behavior in the demo. |

## Sound checks

| Event | Cue | Playback rule |
| --- | --- | --- |
| Valid placement with no match | Pluck | Once on release |
| Word found | Confirmation | Once when the word starts to fly |
| Last word reaches the tray | Completion confirmation | Once when the reward view opens |
| Reset or Continue | Button click | Once per accepted action |
| Pin, blocked drag, cancelled drag, or preview movement | Silence | No playback |

The browser regression checks both levels consecutively, including multi-touch rejection, cancel and rollback, a reset after solving a word, tile flight, reward timing, score carry, and the exact cue order. It also checks desktop mouse input.

The first screenshot pass showed the HUD too low on tall phones. The viewport now keeps the HUD near the top, the board centered, and solved tiles aligned to the tray when resizing.

Following the next frame comparison, letters now start their staggered flight from the final valid cells even when the player releases quickly. The title, reward card, and Continue are positioned relative to the portrait viewport.

## Verification environment

- Cocos 2.4.15 web runtime from the official editor archive, with the serialized game scene.
- Chromium WebGL and Canvas runs at 390 × 844 and 320 × 568 touch viewports, plus desktop mouse drag and resize at 1000 × 700.
- Browser tests verify both accepted cue IDs and actual Web Audio buffer starts. The test filters one known Cocos console diagnostic on native, non-cancelable touchcancel events. It still asserts that the touch rolls back and plays no cue.
- The Creator desktop editor's Web Mobile export remains unverified in this Linux environment.

## Captured checkpoints

1. [Starting board and anchors](screenshots/01-board.png)
2. [Colored match preview during a drag](screenshots/02-word-preview.png)
3. [Staggered letter flight](screenshots/03-letter-flight.png)
4. [Solved word in the tray](screenshots/04-solved-word.png)
5. [Completion entrance](screenshots/05-completion-sparks.png)
6. [Reward and Continue](screenshots/06-reward.png)
7. [Fresh board with carried score](screenshots/07-next-level.png)
