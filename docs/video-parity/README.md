# Video parity — Challenge2.mov

**35/35** checkpoints reach 90% in every metric.
Each pair contains the decoded video frame and a screenshot from Cocos Creator 2.4.15.
The mouse replay completed at 360 points. [Original video](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view) · [Replay result](completion.json) · [Scores CSV](scores.csv)

Pass counts by metric are ui 35/35, layout 35/35, position 35/35, transformation 35/35.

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
| [frame-01.png](side-by-side/frame-01.png) | 1 | 0.000s | 0.002s | 96.25% | Pass |
| [frame-02.png](side-by-side/frame-02.png) | 146 | 2.533s | 2.386s | 95.54% | Pass |
| [frame-03.png](side-by-side/frame-03.png) | 252 | 4.300s | 4.210s | 96.05% | Pass |
| [frame-04.png](side-by-side/frame-04.png) | 284 | 4.833s | 4.690s | 94.73% | Pass |
| [frame-05.png](side-by-side/frame-05.png) | 306 | 5.200s | 5.250s | 95.93% | Pass |
| [frame-06.png](side-by-side/frame-06.png) | 340 | 5.767s | 5.666s | 96.16% | Pass |
| [frame-07.png](side-by-side/frame-07.png) | 378 | 6.400s | 6.306s | 97.10% | Pass |
| [frame-08.png](side-by-side/frame-08.png) | 420 | 7.100s | 7.154s | 96.42% | Pass |
| [frame-09.png](side-by-side/frame-09.png) | 463 | 7.817s | 7.682s | 95.52% | Pass |
| [frame-10.png](side-by-side/frame-10.png) | 487 | 8.217s | 8.082s | 94.14% | Pass |
| [frame-11.png](side-by-side/frame-11.png) | 509 | 8.583s | 8.434s | 94.73% | Pass |
| [frame-12.png](side-by-side/frame-12.png) | 561 | 9.450s | 9.410s | 94.56% | Pass |
| [frame-13.png](side-by-side/frame-13.png) | 635 | 10.683s | 10.786s | 94.88% | Pass |
| [frame-14.png](side-by-side/frame-14.png) | 661 | 11.117s | 11.074s | 96.03% | Pass |
| [frame-15.png](side-by-side/frame-15.png) | 705 | 11.850s | 11.714s | 95.54% | Pass |
| [frame-16.png](side-by-side/frame-16.png) | 740 | 12.433s | 12.434s | 93.10% | Pass |
| [frame-17.png](side-by-side/frame-17.png) | 777 | 13.050s | 12.962s | 92.58% | Pass |
| [frame-18.png](side-by-side/frame-18.png) | 796 | 13.367s | 13.218s | 91.83% | Pass |
| [frame-19.png](side-by-side/frame-19.png) | 818 | 13.733s | 13.586s | 93.99% | Pass |
| [frame-20.png](side-by-side/frame-20.png) | 845 | 14.183s | 14.274s | 93.20% | Pass |
| [frame-21.png](side-by-side/frame-21.png) | 867 | 14.550s | 14.546s | 90.57% | Pass |
| [frame-22.png](side-by-side/frame-22.png) | 908 | 15.233s | 15.090s | 93.40% | Pass |
| [frame-23.png](side-by-side/frame-23.png) | 957 | 16.050s | 16.050s | 93.09% | Pass |
| [frame-24.png](side-by-side/frame-24.png) | 1010 | 16.933s | 16.786s | 93.90% | Pass |
| [frame-25.png](side-by-side/frame-25.png) | 1051 | 17.617s | 17.474s | 92.61% | Pass |
| [frame-26.png](side-by-side/frame-26.png) | 1154 | 19.333s | 19.234s | 93.93% | Pass |
| [frame-27.png](side-by-side/frame-27.png) | 1215 | 20.350s | 20.306s | 92.73% | Pass |
| [frame-28.png](side-by-side/frame-28.png) | 1295 | 21.683s | 21.634s | 93.82% | Pass |
| [frame-29.png](side-by-side/frame-29.png) | 1352 | 22.633s | 22.498s | 94.03% | Pass |
| [frame-30.png](side-by-side/frame-30.png) | 1419 | 23.750s | 23.698s | 93.60% | Pass |
| [frame-31.png](side-by-side/frame-31.png) | 1502 | 25.133s | 25.090s | 95.46% | Pass |
| [frame-32.png](side-by-side/frame-32.png) | 1579 | 26.417s | 26.274s | 95.20% | Pass |
| [frame-33.png](side-by-side/frame-33.png) | 1725 | 28.850s | 28.706s | 95.46% | Pass |
| [frame-34.png](side-by-side/frame-34.png) | 1826 | 30.533s | 30.674s | 92.89% | Pass |
| [frame-35.png](side-by-side/frame-35.png) | 1932 | 32.300s | 32.354s | 92.17% | Pass |
