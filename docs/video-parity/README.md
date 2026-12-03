# Video parity — Challenge2.mov

**28/35** checkpoints reach 90% in every metric.
Each pair contains the decoded video frame and a screenshot from Cocos Creator 2.4.15.
The mouse replay completed at 350 points. [Original video](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view) · [Replay result](completion.json) · [Scores CSV](scores.csv)
[Texture sheets verified in the Web Mobile export](assets.json)

Pass counts by metric are ui 35/35, layout 35/35, position 32/35, transformation 28/35.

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
| [frame-01.png](side-by-side/frame-01.png) | 1 | 0.000s | 0.004s | 96.19% | Pass |
| [frame-02.png](side-by-side/frame-02.png) | 146 | 2.533s | 2.394s | 95.48% | Pass |
| [frame-03.png](side-by-side/frame-03.png) | 252 | 4.300s | 4.197s | 96.01% | Pass |
| [frame-04.png](side-by-side/frame-04.png) | 284 | 4.833s | 4.929s | 95.83% | Pass |
| [frame-05.png](side-by-side/frame-05.png) | 306 | 5.200s | 5.304s | 95.88% | Pass |
| [frame-06.png](side-by-side/frame-06.png) | 340 | 5.767s | 5.851s | 96.11% | Pass |
| [frame-07.png](side-by-side/frame-07.png) | 378 | 6.400s | 6.399s | 97.05% | Pass |
| [frame-08.png](side-by-side/frame-08.png) | 420 | 7.100s | 7.127s | 96.36% | Pass |
| [frame-09.png](side-by-side/frame-09.png) | 463 | 7.817s | 7.881s | 96.86% | Pass |
| [frame-10.png](side-by-side/frame-10.png) | 487 | 8.217s | 8.084s | 88.36% | Below 90% |
| [frame-11.png](side-by-side/frame-11.png) | 509 | 8.583s | 8.663s | 88.92% | Below 90% |
| [frame-12.png](side-by-side/frame-12.png) | 561 | 9.450s | 9.461s | 94.49% | Pass |
| [frame-13.png](side-by-side/frame-13.png) | 635 | 10.683s | 10.534s | 94.69% | Pass |
| [frame-14.png](side-by-side/frame-14.png) | 661 | 11.117s | 11.186s | 95.78% | Pass |
| [frame-15.png](side-by-side/frame-15.png) | 705 | 11.850s | 11.825s | 95.49% | Pass |
| [frame-16.png](side-by-side/frame-16.png) | 740 | 12.433s | 12.541s | 91.53% | Pass |
| [frame-17.png](side-by-side/frame-17.png) | 777 | 13.050s | 13.048s | 92.42% | Pass |
| [frame-18.png](side-by-side/frame-18.png) | 796 | 13.367s | 13.415s | 94.55% | Pass |
| [frame-19.png](side-by-side/frame-19.png) | 818 | 13.733s | 13.609s | 85.89% | Below 90% |
| [frame-20.png](side-by-side/frame-20.png) | 845 | 14.183s | 14.289s | 85.49% | Below 90% |
| [frame-21.png](side-by-side/frame-21.png) | 867 | 14.550s | 14.615s | 87.63% | Below 90% |
| [frame-22.png](side-by-side/frame-22.png) | 908 | 15.233s | 15.088s | 93.34% | Pass |
| [frame-23.png](side-by-side/frame-23.png) | 957 | 16.050s | 16.105s | 92.56% | Pass |
| [frame-24.png](side-by-side/frame-24.png) | 1010 | 16.933s | 16.786s | 93.60% | Pass |
| [frame-25.png](side-by-side/frame-25.png) | 1051 | 17.617s | 17.484s | 92.63% | Pass |
| [frame-26.png](side-by-side/frame-26.png) | 1154 | 19.333s | 19.294s | 93.66% | Pass |
| [frame-27.png](side-by-side/frame-27.png) | 1215 | 20.350s | 20.481s | 92.78% | Pass |
| [frame-28.png](side-by-side/frame-28.png) | 1295 | 21.683s | 21.644s | 93.93% | Pass |
| [frame-29.png](side-by-side/frame-29.png) | 1352 | 22.633s | 22.594s | 94.03% | Pass |
| [frame-30.png](side-by-side/frame-30.png) | 1419 | 23.750s | 23.700s | 93.64% | Pass |
| [frame-31.png](side-by-side/frame-31.png) | 1502 | 25.133s | 25.191s | 95.32% | Pass |
| [frame-32.png](side-by-side/frame-32.png) | 1579 | 26.417s | 26.275s | 95.10% | Pass |
| [frame-33.png](side-by-side/frame-33.png) | 1725 | 28.850s | 28.716s | 95.71% | Pass |
| [frame-34.png](side-by-side/frame-34.png) | 1826 | 30.533s | 30.387s | 85.07% | Below 90% |
| [frame-35.png](side-by-side/frame-35.png) | 1932 | 32.300s | 32.333s | 88.05% | Below 90% |
