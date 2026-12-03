# Visual regression — Connected Blocks

Scored 21 baseline images from `docs/screenshots/` against captures
from the Cocos WebGL preview at 390 × 844. The mean across the full set is
**97.92%**. The lowest score for a matching gameplay state is
**96.04%**.

The SPACE reward baseline is byte-for-byte the final frame from
[Dynamic Grid and Freeze](https://github.com/minhdangphamthe/game-demo-test/blob/demo/02-dynamic-grid-freeze/docs/screenshots/challenge-1/13-challenge-complete.png).
That branch ends at 40 points. In this branch, SPACE shows Continue with
30 points and credits the reward on entry to COAST. The raw comparison is
shown in the table. The equivalent final SPACE comparison in the four-level
branch scores 97.50%.
This branch's final reward is checkpoint 19.

| Baseline | Updated frame | Color | Position | Structure | Match |
| --- | --- | ---: | ---: | ---: | ---: |
| [01-board](screenshots/01-board.png) | [Capture](captures/01-board.png) | 98.86% | 99.58% | 97.94% | 98.80% |
| [02-word-preview](screenshots/02-word-preview.png) | [Capture](captures/02-word-preview.png) | 98.80% | 99.58% | 97.53% | 98.64% |
| [03-letter-flight](screenshots/03-letter-flight.png) | [Capture](captures/03-letter-flight.png) | 98.66% | 98.98% | 97.33% | 98.32% |
| [04-solved-word](screenshots/04-solved-word.png) | [Capture](captures/04-solved-word.png) | 99.28% | 98.99% | 98.07% | 98.78% |
| [05-completion-sparks](screenshots/05-completion-sparks.png) | [Capture](captures/05-completion-sparks.png) | 100.00% | 100.00% | 99.97% | 99.99% |
| [06-reward](screenshots/06-reward.png) | [Capture](captures/06-reward.png) | 99.11% | 100.00% | 96.90% | 98.67% |
| [07-next-level](screenshots/07-next-level.png) | [Capture](captures/07-next-level.png) | 98.86% | 99.58% | 97.93% | 98.79% |
| [08-trees-frozen](screenshots/challenge-1/08-trees-frozen.png) | [Capture](captures/08-trees-frozen.png) | 98.35% | 99.56% | 97.59% | 98.50% |
| [09-trees-thawed](screenshots/challenge-1/09-trees-thawed.png) | [Capture](captures/09-trees-thawed.png) | 99.09% | 98.95% | 97.64% | 98.56% |
| [10-space-frozen](screenshots/challenge-1/10-space-frozen.png) | [Capture](captures/10-space-frozen.png) | 97.80% | 99.73% | 97.33% | 98.29% |
| [11-space-one-turn-left](screenshots/challenge-1/11-space-one-turn-left.png) | [Capture](captures/11-space-one-turn-left.png) | 98.23% | 99.73% | 97.42% | 98.46% |
| [12-space-thawed](screenshots/challenge-1/12-space-thawed.png) | [Capture](captures/12-space-thawed.png) | 98.44% | 98.91% | 95.93% | 97.76% |
| [13-challenge-complete](screenshots/challenge-1/13-challenge-complete.png) | [Capture](captures/13-challenge-complete.png) | 87.37% | 92.70% | 86.76% | 88.94% |
| [14-coast-start](screenshots/challenge-2/14-coast-start.png) | [Capture](captures/14-coast-start.png) | 98.29% | 99.74% | 96.54% | 98.19% |
| [15-coast-thawed](screenshots/challenge-2/15-coast-thawed.png) | [Capture](captures/15-coast-thawed.png) | 98.55% | 99.27% | 96.70% | 98.17% |
| [16-coast-pair-moved](screenshots/challenge-2/16-coast-pair-moved.png) | [Capture](captures/16-coast-pair-moved.png) | 98.53% | 99.74% | 96.72% | 98.33% |
| [17-coast-trio-moved](screenshots/challenge-2/17-coast-trio-moved.png) | [Capture](captures/17-coast-trio-moved.png) | 98.59% | 99.74% | 96.70% | 98.34% |
| [18-coast-trio-flight](screenshots/challenge-2/18-coast-trio-flight.png) | [Capture](captures/18-coast-trio-flight.png) | 98.84% | 99.27% | 97.09% | 98.40% |
| [19-all-levels-complete](screenshots/challenge-2/19-all-levels-complete.png) | [Capture](captures/19-all-levels-complete.png) | 98.52% | 100.00% | 95.72% | 98.08% |
| [feedback](screenshots/feedback.jpg) | [Lift](captures/juicy-tap.png), [blocked](captures/juicy-blocked.png), [flight](captures/feedback-letter-flight.png), [combo](captures/juicy-combo.png), [sparks](captures/feedback-win-sparks.png), [reward](captures/06-reward.png) | 97.46% | 99.93% | 97.62% | 98.34% |
| [button-feedback](screenshots/button-feedback.jpg) | [Reset](captures/01-board.png), [pressed](captures/button-reset-pressed.png), [Continue](captures/06-reward.png), [pressed](captures/button-continue-pressed.png) | 93.45% | 100.00% | 94.68% | 96.04% |

## Measurement

- **Color** is the share of comparable pixels within 24 RGB levels per channel.
- **Position** is symmetric foreground overlap with a two-pixel tolerance.
- **Structure** is local luminance SSIM over the foreground area, including
  text, tile edges and transformed sprites. The match is the mean of the
  three columns.
- The foreground mask excludes the dark backdrop from the score. The JPEG
  sheets use the game and button crops, with equal weight per panel.
- Flight and win particles use the nearest rendered phase from short
  Playwright traces. The browser suite independently checks action order,
  flight, particles, reward gating and input.

Use the checked-in captures to reproduce the table with Pillow, NumPy and SciPy.

```sh
python3 docs/compare-screenshots.py
```

## Runtime checks

- ESLint and 28 Node tests passed.
- Chromium finished all levels with touch at 390 × 844 and 320 × 568.
  Mouse input, button feedback, Web Audio and viewport resize also passed.
- Five cold loads on loopback reached the first playable frame in
  472–544 ms (median 497 ms). Timing starts at navigation and includes scene load and
  the first playable render. Network and device speed affect the result.
- The core UI sheet is 13,497 bytes. Audio starts loading after startup.
  Challenge sheets are requested only when an active or upcoming level needs them.
- Linux QA used the Cocos engine source tagged [2.4.15](https://github.com/cocos/cocos-engine/tree/2.4.15)
  with the project scene data. Creator Editor export and physical devices
  remain unverified.
