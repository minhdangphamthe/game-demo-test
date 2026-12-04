# Video parity — Challenge1.mov

**29/35** checkpoints reach 90% in every metric.
Each pair contains the decoded video frame and a screenshot from Cocos Creator 2.4.15.
The mouse replay completed at 380 points. [Original video](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view) · [Replay result](completion.json) · [Scores CSV](scores.csv)

Pass counts by metric are ui 35/35, layout 35/35, position 35/35, transformation 29/35.

[Verified texture sheets and audio files](assets.json)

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
| [frame-01.png](side-by-side/frame-01.png) | 1 | 0.000s | 0.004s | 95.19% | Pass |
| [frame-02.png](side-by-side/frame-02.png) | 68 | 1.300s | 1.300s | 95.25% | Pass |
| [frame-03.png](side-by-side/frame-03.png) | 121 | 2.183s | 2.036s | 95.34% | Pass |
| [frame-04.png](side-by-side/frame-04.png) | 170 | 3.000s | 2.852s | 94.88% | Pass |
| [frame-05.png](side-by-side/frame-05.png) | 263 | 4.550s | 4.404s | 95.03% | Pass |
| [frame-06.png](side-by-side/frame-06.png) | 304 | 5.233s | 5.092s | 95.15% | Pass |
| [frame-07.png](side-by-side/frame-07.png) | 342 | 5.867s | 5.732s | 94.88% | Pass |
| [frame-08.png](side-by-side/frame-08.png) | 371 | 6.350s | 6.356s | 95.30% | Pass |
| [frame-09.png](side-by-side/frame-09.png) | 391 | 6.683s | 6.548s | 94.96% | Pass |
| [frame-10.png](side-by-side/frame-10.png) | 419 | 7.150s | 7.012s | 94.96% | Pass |
| [frame-11.png](side-by-side/frame-11.png) | 445 | 7.583s | 7.444s | 93.77% | Pass |
| [frame-12.png](side-by-side/frame-12.png) | 463 | 7.883s | 7.748s | 92.64% | Pass |
| [frame-13.png](side-by-side/frame-13.png) | 490 | 8.333s | 8.244s | 96.24% | Pass |
| [frame-14.png](side-by-side/frame-14.png) | 510 | 8.667s | 8.532s | 96.19% | Pass |
| [frame-15.png](side-by-side/frame-15.png) | 537 | 9.117s | 9.172s | 95.57% | Pass |
| [frame-16.png](side-by-side/frame-16.png) | 555 | 9.417s | 9.412s | 94.61% | Pass |
| [frame-17.png](side-by-side/frame-17.png) | 567 | 9.617s | 9.716s | 92.95% | Pass |
| [frame-18.png](side-by-side/frame-18.png) | 576 | 9.767s | 9.716s | 93.20% | Pass |
| [frame-19.png](side-by-side/frame-19.png) | 592 | 10.033s | 10.084s | 93.90% | Pass |
| [frame-20.png](side-by-side/frame-20.png) | 611 | 10.350s | 10.260s | 92.77% | Pass |
| [frame-21.png](side-by-side/frame-21.png) | 689 | 11.650s | 11.508s | 95.23% | Pass |
| [frame-22.png](side-by-side/frame-22.png) | 718 | 12.133s | 12.132s | 96.12% | Pass |
| [frame-23.png](side-by-side/frame-23.png) | 748 | 12.633s | 12.724s | 96.36% | Pass |
| [frame-24.png](side-by-side/frame-24.png) | 772 | 13.033s | 12.980s | 94.99% | Pass |
| [frame-25.png](side-by-side/frame-25.png) | 805 | 13.583s | 13.540s | 95.29% | Pass |
| [frame-26.png](side-by-side/frame-26.png) | 850 | 14.333s | 14.196s | 93.62% | Pass |
| [frame-27.png](side-by-side/frame-27.png) | 886 | 14.933s | 14.788s | 88.56% | Below 90% |
| [frame-28.png](side-by-side/frame-28.png) | 908 | 15.300s | 15.156s | 88.41% | Below 90% |
| [frame-29.png](side-by-side/frame-29.png) | 929 | 15.650s | 15.556s | 93.79% | Pass |
| [frame-30.png](side-by-side/frame-30.png) | 951 | 16.017s | 16.020s | 94.59% | Pass |
| [frame-31.png](side-by-side/frame-31.png) | 966 | 16.267s | 16.228s | 89.33% | Below 90% |
| [frame-32.png](side-by-side/frame-32.png) | 989 | 16.650s | 16.644s | 98.51% | Pass |
| [frame-33.png](side-by-side/frame-33.png) | 1031 | 17.350s | 17.300s | 88.16% | Below 90% |
| [frame-34.png](side-by-side/frame-34.png) | 1088 | 18.300s | 18.164s | 89.49% | Below 90% |
| [frame-35.png](side-by-side/frame-35.png) | 1121 | 18.850s | 18.708s | 89.49% | Below 90% |
