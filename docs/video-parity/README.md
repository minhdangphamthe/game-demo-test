# Video parity — Challenge1.mov

**20/35** checkpoints reach 90% in every metric.
Each pair contains the decoded video frame and a screenshot from Cocos Creator 2.4.15.
The mouse replay completed at 380 points. [Original video](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view) · [Replay result](completion.json) · [Scores CSV](scores.csv)

Pass counts by metric are ui 35/35, layout 35/35, position 34/35, transformation 20/35.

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
| [frame-01.png](side-by-side/frame-01.png) | 1 | 0.000s | 0.013s | 95.19% | Pass |
| [frame-02.png](side-by-side/frame-02.png) | 68 | 1.300s | 1.261s | 95.25% | Pass |
| [frame-03.png](side-by-side/frame-03.png) | 121 | 2.183s | 2.045s | 95.34% | Pass |
| [frame-04.png](side-by-side/frame-04.png) | 170 | 3.000s | 2.861s | 94.88% | Pass |
| [frame-05.png](side-by-side/frame-05.png) | 263 | 4.550s | 4.413s | 95.03% | Pass |
| [frame-06.png](side-by-side/frame-06.png) | 304 | 5.233s | 5.085s | 95.15% | Pass |
| [frame-07.png](side-by-side/frame-07.png) | 342 | 5.867s | 6.013s | 94.90% | Pass |
| [frame-08.png](side-by-side/frame-08.png) | 371 | 6.350s | 6.349s | 95.30% | Pass |
| [frame-09.png](side-by-side/frame-09.png) | 391 | 6.683s | 6.541s | 94.96% | Pass |
| [frame-10.png](side-by-side/frame-10.png) | 419 | 7.150s | 7.005s | 94.96% | Pass |
| [frame-11.png](side-by-side/frame-11.png) | 445 | 7.583s | 7.437s | 93.77% | Pass |
| [frame-12.png](side-by-side/frame-12.png) | 463 | 7.883s | 7.741s | 92.64% | Pass |
| [frame-13.png](side-by-side/frame-13.png) | 490 | 8.333s | 8.285s | 96.24% | Pass |
| [frame-14.png](side-by-side/frame-14.png) | 510 | 8.667s | 8.525s | 96.19% | Pass |
| [frame-15.png](side-by-side/frame-15.png) | 537 | 9.117s | 9.165s | 95.57% | Pass |
| [frame-16.png](side-by-side/frame-16.png) | 555 | 9.417s | 9.421s | 94.44% | Pass |
| [frame-17.png](side-by-side/frame-17.png) | 567 | 9.617s | 9.709s | 92.95% | Pass |
| [frame-18.png](side-by-side/frame-18.png) | 576 | 9.767s | 9.725s | 93.21% | Pass |
| [frame-19.png](side-by-side/frame-19.png) | 592 | 10.033s | 10.077s | 93.69% | Pass |
| [frame-20.png](side-by-side/frame-20.png) | 611 | 10.350s | 10.253s | 86.22% | Below 90% |
| [frame-21.png](side-by-side/frame-21.png) | 689 | 11.650s | 11.501s | 86.64% | Below 90% |
| [frame-22.png](side-by-side/frame-22.png) | 718 | 12.133s | 12.141s | 87.73% | Below 90% |
| [frame-23.png](side-by-side/frame-23.png) | 748 | 12.633s | 12.733s | 87.96% | Below 90% |
| [frame-24.png](side-by-side/frame-24.png) | 772 | 13.033s | 12.989s | 86.57% | Below 90% |
| [frame-25.png](side-by-side/frame-25.png) | 805 | 13.583s | 13.533s | 86.87% | Below 90% |
| [frame-26.png](side-by-side/frame-26.png) | 850 | 14.333s | 14.381s | 88.42% | Below 90% |
| [frame-27.png](side-by-side/frame-27.png) | 886 | 14.933s | 14.797s | 89.16% | Below 90% |
| [frame-28.png](side-by-side/frame-28.png) | 908 | 15.300s | 15.165s | 89.02% | Below 90% |
| [frame-29.png](side-by-side/frame-29.png) | 929 | 15.650s | 15.597s | 85.93% | Below 90% |
| [frame-30.png](side-by-side/frame-30.png) | 951 | 16.017s | 16.109s | 87.19% | Below 90% |
| [frame-31.png](side-by-side/frame-31.png) | 966 | 16.267s | 16.173s | 84.70% | Below 90% |
| [frame-32.png](side-by-side/frame-32.png) | 989 | 16.650s | 16.653s | 98.51% | Pass |
| [frame-33.png](side-by-side/frame-33.png) | 1031 | 17.350s | 17.309s | 88.16% | Below 90% |
| [frame-34.png](side-by-side/frame-34.png) | 1088 | 18.300s | 18.157s | 89.49% | Below 90% |
| [frame-35.png](side-by-side/frame-35.png) | 1121 | 18.850s | 18.701s | 89.49% | Below 90% |
