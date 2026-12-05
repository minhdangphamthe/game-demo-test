# Video parity — BasicGameplay.mov

**27/35** checkpoints reach 90% in every metric.
Each pair contains the decoded video frame and a screenshot from Cocos Creator 2.4.15.
The mouse replay completed at 460 points. [Original video](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view) · [Replay result](completion.json) · [Scores CSV](scores.csv)

Pass counts by metric are ui 35/35, layout 35/35, position 31/35, transformation 27/35.

[Verified sprite sheets, bitmap font, and audio files](assets.json)

## Method

- The acceptance gate scores geometry. The side-by-side images retain their original colors.
- UI measures symmetric outline overlap inside the HUD, tray, or reward panels with a four-pixel tolerance.
- Layout compares normalized horizontal and vertical edge distributions across those UI regions and the board or effects region.
- Position measures symmetric outline overlap in the board, flight, or effects region with a four-pixel tolerance.
- Transformation additionally requires matching outline directions in that gameplay region.
- The frame selection window is 150 ms around each source timestamp. The selected replay frame maximizes the lowest of its four metrics.

## Side-by-side evidence

MOV is on the left and the game is on the right. Both images retain the original resolution.

| Pair | Source frame | MOV time | Replay time | Lowest score | Gate |
| --- | ---: | ---: | ---: | ---: | --- |
| [frame-01.png](side-by-side/frame-01.png) | 1 | 0.000s | 0.012s | 98.29% | Pass |
| [frame-02.png](side-by-side/frame-02.png) | 116 | 2.100s | 2.060s | 98.27% | Pass |
| [frame-03.png](side-by-side/frame-03.png) | 170 | 3.000s | 3.052s | 92.84% | Pass |
| [frame-04.png](side-by-side/frame-04.png) | 212 | 3.700s | 3.564s | 96.75% | Pass |
| [frame-05.png](side-by-side/frame-05.png) | 254 | 4.400s | 4.492s | 97.67% | Pass |
| [frame-06.png](side-by-side/frame-06.png) | 287 | 4.950s | 5.004s | 91.83% | Pass |
| [frame-07.png](side-by-side/frame-07.png) | 329 | 5.650s | 5.564s | 95.81% | Pass |
| [frame-08.png](side-by-side/frame-08.png) | 386 | 6.600s | 6.604s | 91.56% | Pass |
| [frame-09.png](side-by-side/frame-09.png) | 421 | 7.183s | 7.132s | 90.15% | Pass |
| [frame-10.png](side-by-side/frame-10.png) | 433 | 7.383s | 7.532s | 90.76% | Pass |
| [frame-11.png](side-by-side/frame-11.png) | 450 | 7.667s | 7.724s | 96.13% | Pass |
| [frame-12.png](side-by-side/frame-12.png) | 494 | 8.400s | 8.252s | 98.17% | Pass |
| [frame-13.png](side-by-side/frame-13.png) | 532 | 9.033s | 9.084s | 96.07% | Pass |
| [frame-14.png](side-by-side/frame-14.png) | 624 | 10.567s | 10.572s | 98.20% | Pass |
| [frame-15.png](side-by-side/frame-15.png) | 691 | 11.683s | 11.644s | 98.18% | Pass |
| [frame-16.png](side-by-side/frame-16.png) | 760 | 12.833s | 12.684s | 98.19% | Pass |
| [frame-17.png](side-by-side/frame-17.png) | 819 | 13.817s | 13.676s | 95.66% | Pass |
| [frame-18.png](side-by-side/frame-18.png) | 980 | 16.500s | 16.508s | 92.91% | Pass |
| [frame-19.png](side-by-side/frame-19.png) | 1025 | 17.250s | 17.100s | 91.76% | Pass |
| [frame-20.png](side-by-side/frame-20.png) | 1076 | 18.100s | 17.964s | 84.84% | Below 90% |
| [frame-21.png](side-by-side/frame-21.png) | 1091 | 18.350s | 18.492s | 83.52% | Below 90% |
| [frame-22.png](side-by-side/frame-22.png) | 1130 | 19.000s | 18.956s | 97.55% | Pass |
| [frame-23.png](side-by-side/frame-23.png) | 1168 | 19.633s | 19.676s | 78.19% | Below 90% |
| [frame-24.png](side-by-side/frame-24.png) | 1234 | 20.733s | 20.636s | 83.14% | Below 90% |
| [frame-25.png](side-by-side/frame-25.png) | 1358 | 22.800s | 22.652s | 89.43% | Below 90% |
| [frame-26.png](side-by-side/frame-26.png) | 1430 | 24.000s | 23.852s | 98.27% | Pass |
| [frame-27.png](side-by-side/frame-27.png) | 1556 | 26.100s | 26.204s | 92.14% | Pass |
| [frame-28.png](side-by-side/frame-28.png) | 1583 | 26.550s | 26.412s | 92.28% | Pass |
| [frame-29.png](side-by-side/frame-29.png) | 1610 | 27.000s | 26.956s | 92.61% | Pass |
| [frame-30.png](side-by-side/frame-30.png) | 1688 | 28.300s | 28.156s | 98.19% | Pass |
| [frame-31.png](side-by-side/frame-31.png) | 1871 | 31.350s | 31.212s | 98.18% | Pass |
| [frame-32.png](side-by-side/frame-32.png) | 1977 | 33.117s | 32.972s | 83.73% | Below 90% |
| [frame-33.png](side-by-side/frame-33.png) | 2096 | 35.100s | 35.052s | 88.53% | Below 90% |
| [frame-34.png](side-by-side/frame-34.png) | 2156 | 36.100s | 36.156s | 87.95% | Below 90% |
| [frame-35.png](side-by-side/frame-35.png) | 2216 | 37.100s | 37.148s | 98.22% | Pass |
