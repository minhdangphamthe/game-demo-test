# Video parity — Challenge2.mov

**35/35** checkpoints reach 90% in every metric.
Each pair contains the decoded video frame and a screenshot from Cocos Creator 2.4.15.
The mouse replay completed at 360 points. [Original video](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view) · [Replay result](completion.json) · [Scores CSV](scores.csv)

Pass counts by metric are ui 35/35, layout 35/35, position 35/35, transformation 35/35.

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
| [frame-01.png](side-by-side/frame-01.png) | 1 | 0.000s | 0.015s | 95.70% | Pass |
| [frame-02.png](side-by-side/frame-02.png) | 146 | 2.533s | 2.399s | 95.15% | Pass |
| [frame-03.png](side-by-side/frame-03.png) | 252 | 4.300s | 4.207s | 95.70% | Pass |
| [frame-04.png](side-by-side/frame-04.png) | 284 | 4.833s | 4.687s | 94.32% | Pass |
| [frame-05.png](side-by-side/frame-05.png) | 306 | 5.200s | 5.247s | 95.56% | Pass |
| [frame-06.png](side-by-side/frame-06.png) | 340 | 5.767s | 5.775s | 95.79% | Pass |
| [frame-07.png](side-by-side/frame-07.png) | 378 | 6.400s | 6.351s | 96.75% | Pass |
| [frame-08.png](side-by-side/frame-08.png) | 420 | 7.100s | 7.151s | 96.14% | Pass |
| [frame-09.png](side-by-side/frame-09.png) | 463 | 7.817s | 7.679s | 95.26% | Pass |
| [frame-10.png](side-by-side/frame-10.png) | 487 | 8.217s | 8.079s | 93.81% | Pass |
| [frame-11.png](side-by-side/frame-11.png) | 509 | 8.583s | 8.639s | 94.44% | Pass |
| [frame-12.png](side-by-side/frame-12.png) | 561 | 9.450s | 9.455s | 94.20% | Pass |
| [frame-13.png](side-by-side/frame-13.png) | 635 | 10.683s | 10.783s | 94.54% | Pass |
| [frame-14.png](side-by-side/frame-14.png) | 661 | 11.117s | 11.071s | 95.73% | Pass |
| [frame-15.png](side-by-side/frame-15.png) | 705 | 11.850s | 11.711s | 95.19% | Pass |
| [frame-16.png](side-by-side/frame-16.png) | 740 | 12.433s | 12.431s | 92.68% | Pass |
| [frame-17.png](side-by-side/frame-17.png) | 777 | 13.050s | 12.959s | 92.16% | Pass |
| [frame-18.png](side-by-side/frame-18.png) | 796 | 13.367s | 13.231s | 91.35% | Pass |
| [frame-19.png](side-by-side/frame-19.png) | 818 | 13.733s | 13.599s | 93.53% | Pass |
| [frame-20.png](side-by-side/frame-20.png) | 845 | 14.183s | 14.287s | 92.74% | Pass |
| [frame-21.png](side-by-side/frame-21.png) | 867 | 14.550s | 14.559s | 92.58% | Pass |
| [frame-22.png](side-by-side/frame-22.png) | 908 | 15.233s | 15.087s | 93.03% | Pass |
| [frame-23.png](side-by-side/frame-23.png) | 957 | 16.050s | 16.047s | 92.68% | Pass |
| [frame-24.png](side-by-side/frame-24.png) | 1010 | 16.933s | 16.799s | 93.60% | Pass |
| [frame-25.png](side-by-side/frame-25.png) | 1051 | 17.617s | 17.471s | 92.03% | Pass |
| [frame-26.png](side-by-side/frame-26.png) | 1154 | 19.333s | 19.247s | 91.52% | Pass |
| [frame-27.png](side-by-side/frame-27.png) | 1215 | 20.350s | 20.303s | 92.30% | Pass |
| [frame-28.png](side-by-side/frame-28.png) | 1295 | 21.683s | 21.631s | 93.17% | Pass |
| [frame-29.png](side-by-side/frame-29.png) | 1352 | 22.633s | 22.495s | 93.44% | Pass |
| [frame-30.png](side-by-side/frame-30.png) | 1419 | 23.750s | 23.663s | 93.08% | Pass |
| [frame-31.png](side-by-side/frame-31.png) | 1502 | 25.133s | 25.135s | 95.16% | Pass |
| [frame-32.png](side-by-side/frame-32.png) | 1579 | 26.417s | 26.271s | 94.88% | Pass |
| [frame-33.png](side-by-side/frame-33.png) | 1725 | 28.850s | 28.703s | 95.17% | Pass |
| [frame-34.png](side-by-side/frame-34.png) | 1826 | 30.533s | 30.399s | 92.19% | Pass |
| [frame-35.png](side-by-side/frame-35.png) | 1932 | 32.300s | 32.351s | 92.17% | Pass |
