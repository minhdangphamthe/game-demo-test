# Gameplay feedback review

The presenter sends cues through the callback injected by `PuzzleGame`. The
callback routes the cue to `PuzzleView.showFeedback` and `PuzzleAudio.play`.
The board and matcher never load assets, render effects or access device APIs.
The animation-completion callback continues to control the existing match
and reward sequence.

| Event | Cue | Feedback |
| --- | --- | --- |
| Accepted contact on a movable tile | `touch` | Sprite pulse and tile lift |
| Pinned tile, frozen tile or blocked release | `blocked` | Coral sprite pulse |
| Committed move | `snap` | Grid-aligned settle tween and sprite pulse |
| Committed move without a match | `place` | Placement sound and combo reset |
| First confirmed match | `word` | Sprite burst, letter flight and word sound |
| Consecutive confirmed match | `combo` | Sprite burst, letter flight, combo label and its own sound |
| Last word resolved | `complete` | Completion sound, title tween and sprite sparks |
| Accepted Reset or Continue | `button` | Confirmation sprite and one click sound |
| Reward credited | `reward` | Score badge pulse on Continue or on the final reward |

The effect layer uses existing sprite frames and a bitmap font. The new
sound comes from Kenney Interface Sounds under CC0. Configure an additional
cue's clip in `puzzle-config.js` and add a sprite animation to
`PuzzleEffects` or the relevant view. The composition callback in
`puzzle-game.js` is also the extension point for screen shake, haptics or
device vibration. A platform adapter can observe the same cue and test its
own device support. This version adds rewarding visuals and audio feedback.

The review found a starter-letter validation gap in the earlier Basic and
Challenge 1 models. A custom CAT target could match a row containing XAT
at the configured starter. The matcher now verifies the first letter.
The shipped levels already contained valid starting letters.

The original videos establish the gameplay checkpoints. The touch,
rejection, match burst and combo treatments are requested project polish.
The PDF specifies no level failure mechanic. The blocked cue represents an
input failure and preserves the existing board state and score.

## Verification

The Web Mobile release was built with Cocos Creator 2.4.15. ESLint and
18 Node tests passed. Chromium ran the full playthrough on two emulated
touch viewports and tested mouse input and resizing. The tests cover rejected
touch, snap, match particles, combo audio, win particles, and the reward pulse.
The original 25.6-second background loop starts at first interaction. The
loop volume is 0.12 and effect gains are between 0.32 and 0.46. Browser tests
verify that switching levels preserves a single loop.

[Feedback screenshots](screenshots/feedback.jpg)

Reset and Continue tint on hover and press, leave the pressed state on release
or cancellation, and use the same confirmation sprite tween on accepted clicks.
The confirmation remains visible when Continue opens the next level.
Reset is disabled during word flight. Continue enables after the reward.

[Button state captures](screenshots/button-feedback.jpg)
