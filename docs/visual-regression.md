# Visual regression — Dynamic Grid and Freeze

> Earlier prototype verification. This report records the previous theme and authored layouts. See the [video parity report](video-parity/README.md) for the current demo.

All **16** repository baselines passed the **90%** threshold in each metric.
The mean match was **98.49%**, the lowest match was **96.07%**
and the lowest individual metric was **93.59%**.

Captures came from a native Cocos Creator 2.4.15 Web Mobile export at 390 × 844.
The scoring baselines are the authored demo captures in `docs/screenshots/`.
The source MOVs use different words, artwork and UI. The [handoff](../HANDOFF.md)
links their timeline checkpoints for reviewing movement and game state.

| Baseline | Updated frame | Foreground color | Position | Structure | Full-frame color | Match |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [01-board](screenshots/01-board.png) | [Capture](captures/01-board.png) | 98.94% | 99.97% | 97.44% | 99.64% | 98.78% |
| [02-word-preview](screenshots/02-word-preview.png) | [Capture](captures/02-word-preview.png) | 98.92% | 99.97% | 97.07% | 99.63% | 98.65% |
| [03-letter-flight](screenshots/03-letter-flight.png) | [Capture](captures/03-letter-flight.png) | 98.69% | 99.37% | 96.72% | 99.55% | 98.26% |
| [04-solved-word](screenshots/04-solved-word.png) | [Capture](captures/04-solved-word.png) | 99.34% | 99.38% | 97.54% | 99.78% | 98.76% |
| [05-completion-sparks](screenshots/05-completion-sparks.png) | [Capture](captures/05-completion-sparks.png) | 99.94% | 100.00% | 99.61% | 100.00% | 99.85% |
| [06-reward](screenshots/06-reward.png) | [Capture](captures/06-reward.png) | 100.00% | 100.00% | 99.87% | 100.00% | 99.96% |
| [07-next-level](screenshots/07-next-level.png) | [Capture](captures/07-next-level.png) | 98.93% | 99.97% | 97.44% | 99.64% | 98.78% |
| [08-trees-frozen](screenshots/challenge-1/08-trees-frozen.png) | [Capture](captures/08-trees-frozen.png) | 98.66% | 99.95% | 97.11% | 99.55% | 98.57% |
| [09-trees-thawed](screenshots/challenge-1/09-trees-thawed.png) | [Capture](captures/09-trees-thawed.png) | 99.16% | 99.36% | 97.20% | 99.72% | 98.57% |
| [09b-trees-letter-reuse](screenshots/challenge-1/09b-trees-letter-reuse.png) | [Capture](captures/09b-trees-letter-reuse.png) | 99.17% | 99.95% | 97.28% | 99.72% | 98.80% |
| [10-space-frozen](screenshots/challenge-1/10-space-frozen.png) | [Capture](captures/10-space-frozen.png) | 98.23% | 99.98% | 97.02% | 99.33% | 98.41% |
| [11-space-one-turn-left](screenshots/challenge-1/11-space-one-turn-left.png) | [Capture](captures/11-space-one-turn-left.png) | 98.34% | 99.98% | 97.12% | 99.37% | 98.48% |
| [12-space-thawed](screenshots/challenge-1/12-space-thawed.png) | [Capture](captures/12-space-thawed.png) | 98.50% | 99.14% | 95.67% | 99.43% | 97.77% |
| [13-challenge-complete](screenshots/challenge-1/13-challenge-complete.png) | [Capture](captures/13-challenge-complete.png) | 98.52% | 100.00% | 95.65% | 99.67% | 98.06% |
| [feedback](screenshots/feedback.jpg) | [Lift](captures/juicy-tap.png), [blocked](captures/juicy-blocked.png), [flight](captures/feedback-letter-flight.png), [combo](captures/juicy-combo.png), [sparks](captures/feedback-win-sparks.png), [reward](captures/06-reward.png) | 97.62% | 99.80% | 96.76% | 99.37% | 98.06% |
| [button-feedback](screenshots/button-feedback.jpg) | [Reset](captures/01-board.png), [pressed](captures/button-reset-pressed.png), [Continue](captures/06-reward.png), [pressed](captures/button-continue-pressed.png) | 93.59% | 100.00% | 94.62% | 97.94% | 96.07% |

## Measurement

- Foreground color counts pixels within 24 RGB levels in each channel.
- Position measures symmetric foreground overlap with a two-pixel tolerance.
- Structure measures local luminance SSIM over text, tiles and animated sprites.
- Full-frame color applies the same RGB tolerance to the whole image, including the backdrop.
- Match averages foreground color, position and structure. Each of the four metrics
  must meet 90% on every baseline. JPEG contact sheets average their panels.
- For flight and sparks, the browser records short sequences of native rendered frames.
  Phase selection uses the closest frame from each sequence for its matching checkpoint.

Verify the checked-in captures with Python, Pillow, NumPy and SciPy.

```sh
python docs/compare-screenshots.py
```

To score a fresh browser run, set `GAME_SCREENSHOTS` to a new directory,
run the browser suite against the export and use the same directory below.

```sh
python docs/compare-screenshots.py --select-phases --captures <capture-directory>
```

## ToDo verification

1. First playable frames took **266–798 ms**, with a 282 ms median. The profile used
   Windows Chrome with SwiftShader on loopback and five fresh browser contexts
   at 390 × 844. The first number below is the first navigation after Chrome launch.
   Samples in ms are 798, 292, 282, 281, 266.
2. The [loading wordmark and progress bar](captures/loading.png) were visible
   while the main atlas request was held. Releasing it opened the board.
3. Loading preloads the gameplay scene. The current and upcoming level request
   their skins when they need them.
4. The core art and shared UI use a 30,394-byte PNG sheet.
5. The optimized core sheet uses four supplied PNGs totaling 1,225,564 bytes.
   Removing unused engine modules reduced startup engine JavaScript from
   2,044,743 to 900,140 bytes and eliminated the separate 203,074-byte physics script.
6. The first-board download trace has audio requests after the playable frame.
   Challenge sheets are fetched on demand (ice 5,741 bytes).
7. Chrome passed complete touch runs at 390 × 844 and 320 × 568, plus desktop
   mouse input, button feedback and a viewport resize.
8. Continue credited the reward and entered the next level with the fade transition.
9. The browser verified title, sparks, reward, and Continue availability in sequence.
10. The shipped progression is PETS, SKY, TREES and SPACE. The browser reached 40 points.
11. The level definitions are in [levels.js](../assets/puzzle/levels.js).
12. A mocked HTTPS response in Chrome applied a newer catalog to upcoming levels
    while preserving the active board and score. Node tests cover invalid and old catalogs.

ESLint and **21 Node tests** passed. The two mobile profiles used browser emulation.
