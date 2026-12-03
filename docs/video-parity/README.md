# Video parity — Challenge1.mov

**17/35** checkpoints reach 90% in every metric.
Each pair contains the decoded video frame and a screenshot from Cocos Creator 2.4.15.
The mouse replay completed at 370 points. [Original video](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view) · [Replay result](completion.json) · [Scores CSV](scores.csv)
[Texture sheets verified in the Web Mobile export](assets.json)

Pass counts by metric are ui 34/35, layout 35/35, position 26/35, transformation 18/35.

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
| [frame-01.png](side-by-side/frame-01.png) | 1 | 0.000s | 0.000s | 96.21% | Pass |
| [frame-02.png](side-by-side/frame-02.png) | 68 | 1.300s | 1.152s | 96.24% | Pass |
| [frame-03.png](side-by-side/frame-03.png) | 121 | 2.183s | 2.034s | 96.33% | Pass |
| [frame-04.png](side-by-side/frame-04.png) | 170 | 3.000s | 2.867s | 95.99% | Pass |
| [frame-05.png](side-by-side/frame-05.png) | 263 | 4.550s | 4.400s | 96.02% | Pass |
| [frame-06.png](side-by-side/frame-06.png) | 304 | 5.233s | 5.250s | 96.59% | Pass |
| [frame-07.png](side-by-side/frame-07.png) | 342 | 5.867s | 5.717s | 95.90% | Pass |
| [frame-08.png](side-by-side/frame-08.png) | 371 | 6.350s | 6.400s | 95.89% | Pass |
| [frame-09.png](side-by-side/frame-09.png) | 391 | 6.683s | 6.550s | 96.15% | Pass |
| [frame-10.png](side-by-side/frame-10.png) | 419 | 7.150s | 7.018s | 96.74% | Pass |
| [frame-11.png](side-by-side/frame-11.png) | 445 | 7.583s | 7.450s | 94.86% | Pass |
| [frame-12.png](side-by-side/frame-12.png) | 463 | 7.883s | 7.800s | 94.21% | Pass |
| [frame-13.png](side-by-side/frame-13.png) | 490 | 8.333s | 8.250s | 96.01% | Pass |
| [frame-14.png](side-by-side/frame-14.png) | 510 | 8.667s | 8.757s | 96.10% | Pass |
| [frame-15.png](side-by-side/frame-15.png) | 537 | 9.117s | 9.208s | 95.49% | Pass |
| [frame-16.png](side-by-side/frame-16.png) | 555 | 9.417s | 9.300s | 93.75% | Pass |
| [frame-17.png](side-by-side/frame-17.png) | 567 | 9.617s | 9.499s | 91.79% | Pass |
| [frame-18.png](side-by-side/frame-18.png) | 576 | 9.767s | 9.618s | 84.61% | Below 90% |
| [frame-19.png](side-by-side/frame-19.png) | 592 | 10.033s | 9.887s | 83.88% | Below 90% |
| [frame-20.png](side-by-side/frame-20.png) | 611 | 10.350s | 10.208s | 87.09% | Below 90% |
| [frame-21.png](side-by-side/frame-21.png) | 689 | 11.650s | 11.513s | 86.73% | Below 90% |
| [frame-22.png](side-by-side/frame-22.png) | 718 | 12.133s | 12.165s | 88.40% | Below 90% |
| [frame-23.png](side-by-side/frame-23.png) | 748 | 12.633s | 12.486s | 87.59% | Below 90% |
| [frame-24.png](side-by-side/frame-24.png) | 772 | 13.033s | 13.050s | 85.82% | Below 90% |
| [frame-25.png](side-by-side/frame-25.png) | 805 | 13.583s | 13.601s | 87.63% | Below 90% |
| [frame-26.png](side-by-side/frame-26.png) | 850 | 14.333s | 14.201s | 85.95% | Below 90% |
| [frame-27.png](side-by-side/frame-27.png) | 886 | 14.933s | 14.797s | 85.44% | Below 90% |
| [frame-28.png](side-by-side/frame-28.png) | 908 | 15.300s | 15.154s | 85.51% | Below 90% |
| [frame-29.png](side-by-side/frame-29.png) | 929 | 15.650s | 15.590s | 85.45% | Below 90% |
| [frame-30.png](side-by-side/frame-30.png) | 951 | 16.017s | 16.121s | 84.58% | Below 90% |
| [frame-31.png](side-by-side/frame-31.png) | 966 | 16.267s | 16.121s | 84.54% | Below 90% |
| [frame-32.png](side-by-side/frame-32.png) | 989 | 16.650s | 16.692s | 62.71% | Below 90% |
| [frame-33.png](side-by-side/frame-33.png) | 1031 | 17.350s | 17.388s | 71.14% | Below 90% |
| [frame-34.png](side-by-side/frame-34.png) | 1088 | 18.300s | 18.157s | 87.39% | Below 90% |
| [frame-35.png](side-by-side/frame-35.png) | 1121 | 18.850s | 18.712s | 87.42% | Below 90% |
