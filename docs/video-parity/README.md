# Video parity — BasicGameplay.mov

**24/35** checkpoints reach 90% in every metric.
Each pair contains the decoded video frame and a screenshot from Cocos Creator 2.4.15.
The mouse replay completed at 460 points. [Original video](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view) · [Replay result](completion.json) · [Scores CSV](scores.csv)

Pass counts by metric are ui 33/35, layout 35/35, position 29/35, transformation 24/35.

[Decoded texture sheets verified against the Web Mobile export](assets.json)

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
| [frame-01.png](side-by-side/frame-01.png) | 1 | 0.000s | 0.005s | 98.29% | Pass |
| [frame-02.png](side-by-side/frame-02.png) | 116 | 2.100s | 2.053s | 98.27% | Pass |
| [frame-03.png](side-by-side/frame-03.png) | 170 | 3.000s | 3.045s | 92.84% | Pass |
| [frame-04.png](side-by-side/frame-04.png) | 212 | 3.700s | 3.557s | 96.75% | Pass |
| [frame-05.png](side-by-side/frame-05.png) | 254 | 4.400s | 4.501s | 97.67% | Pass |
| [frame-06.png](side-by-side/frame-06.png) | 287 | 4.950s | 4.997s | 91.83% | Pass |
| [frame-07.png](side-by-side/frame-07.png) | 329 | 5.650s | 5.557s | 95.81% | Pass |
| [frame-08.png](side-by-side/frame-08.png) | 386 | 6.600s | 6.597s | 91.56% | Pass |
| [frame-09.png](side-by-side/frame-09.png) | 421 | 7.183s | 7.141s | 90.15% | Pass |
| [frame-10.png](side-by-side/frame-10.png) | 433 | 7.383s | 7.525s | 90.76% | Pass |
| [frame-11.png](side-by-side/frame-11.png) | 450 | 7.667s | 7.717s | 92.98% | Pass |
| [frame-12.png](side-by-side/frame-12.png) | 494 | 8.400s | 8.261s | 95.17% | Pass |
| [frame-13.png](side-by-side/frame-13.png) | 532 | 9.033s | 9.077s | 91.93% | Pass |
| [frame-14.png](side-by-side/frame-14.png) | 624 | 10.567s | 10.565s | 95.61% | Pass |
| [frame-15.png](side-by-side/frame-15.png) | 691 | 11.683s | 11.637s | 95.14% | Pass |
| [frame-16.png](side-by-side/frame-16.png) | 760 | 12.833s | 12.693s | 95.20% | Pass |
| [frame-17.png](side-by-side/frame-17.png) | 819 | 13.817s | 13.669s | 91.59% | Pass |
| [frame-18.png](side-by-side/frame-18.png) | 980 | 16.500s | 16.501s | 88.77% | Below 90% |
| [frame-19.png](side-by-side/frame-19.png) | 1025 | 17.250s | 17.109s | 87.58% | Below 90% |
| [frame-20.png](side-by-side/frame-20.png) | 1076 | 18.100s | 17.957s | 84.85% | Below 90% |
| [frame-21.png](side-by-side/frame-21.png) | 1091 | 18.350s | 18.453s | 82.92% | Below 90% |
| [frame-22.png](side-by-side/frame-22.png) | 1130 | 19.000s | 19.045s | 92.46% | Pass |
| [frame-23.png](side-by-side/frame-23.png) | 1168 | 19.633s | 19.685s | 78.19% | Below 90% |
| [frame-24.png](side-by-side/frame-24.png) | 1234 | 20.733s | 20.597s | 82.89% | Below 90% |
| [frame-25.png](side-by-side/frame-25.png) | 1358 | 22.800s | 22.661s | 69.83% | Below 90% |
| [frame-26.png](side-by-side/frame-26.png) | 1430 | 24.000s | 23.861s | 98.27% | Pass |
| [frame-27.png](side-by-side/frame-27.png) | 1556 | 26.100s | 26.245s | 92.51% | Pass |
| [frame-28.png](side-by-side/frame-28.png) | 1583 | 26.550s | 26.693s | 92.38% | Pass |
| [frame-29.png](side-by-side/frame-29.png) | 1610 | 27.000s | 26.949s | 89.22% | Below 90% |
| [frame-30.png](side-by-side/frame-30.png) | 1688 | 28.300s | 28.165s | 94.07% | Pass |
| [frame-31.png](side-by-side/frame-31.png) | 1871 | 31.350s | 31.205s | 94.78% | Pass |
| [frame-32.png](side-by-side/frame-32.png) | 1977 | 33.117s | 32.981s | 83.73% | Below 90% |
| [frame-33.png](side-by-side/frame-33.png) | 2096 | 35.100s | 35.061s | 88.53% | Below 90% |
| [frame-34.png](side-by-side/frame-34.png) | 2156 | 36.100s | 36.101s | 69.03% | Below 90% |
| [frame-35.png](side-by-side/frame-35.png) | 2216 | 37.100s | 37.157s | 98.22% | Pass |
