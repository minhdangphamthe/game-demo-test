# Ordered ToDo verification — Dynamic Grid and Freeze

All three initial ToDo exports built with Cocos Creator 2.4.15. The loader was then revised after the Freeze diagnostic stalled. The PDF and branch handoff define the gameplay rules.
ESLint and 24 Node tests passed. [Packaged sprite evidence](todo/assets.json)

1. **Playable board in under one second.** The branch includes a five-visit startup gate at 390 × 844. A board counts when its required skins have rendered and it can receive a drag. Certification on the Windows Chrome loopback profile remains pending. The earlier loader stalled at about 63%. The revised Web Mobile build entered the fully skinned board in a single 794 ms Edge run. The five fresh Edge contexts measured 809, 5757, 321, 301, and 449 ms. Four visits reached the board in under one second. The one-second gate and the Chrome profile remain open. [Five-visit evidence](todo/edge-readiness.json) [Earlier diagnostic](todo/runtime.json) · [Revised runtime result](todo/direct-runtime.json)
2. **Loading logo and progress.** The loading scene displays the Word Puzzle wordmark and advances the bar as the gameplay scene is prepared. A failed load can be retried with a tap. The revised export displayed 60% progress while its atlas download was held. [Loading capture](todo/loading.png)
3. **Gameplay and upcoming skins.** The loader prepares the gameplay scene once and requests the first level’s skins separately. The loader regression verifies that an unfinished skin request cannot block entry. The presenter warms the next level’s sheets with the same cache.
4. **Shared sprite sheets.** The build uses a shared 38,962-byte core UI atlas. Required challenge sheets are separate. The export proof compares decoded pixels against the project atlases.
5. **Texture download size.** The packer writes optimized PNGs. The daylight builds omit the unused galaxy and reduce the core atlas from 406,224 to 38,962 bytes while retaining the exact decoded pixels in the used portion.
6. **Defer audio and challenge textures.** Music loads on first interaction. Effects load only on demand. The audio regression test checks a shared download and disposal while a clip is pending. Challenge sheets load when the current or next board needs them. The revised Edge run observed no MP3 before touch and a music request after the first board gesture.
7. **Responsive HUD, tray and board.** Browser verification checks bounds and vertical separation at the replay viewport and 1280 × 720. The revised Freeze build passed the 320 × 568 touch and 1280 × 720 desktop layout checks. [Touch and layout proof](todo/touch-replay.json)
8. **Animated next-level transition.** The gameplay layer fades in after Continue. The revised replay observed the fade into SPACE.
9. **Completion title, sparks and reward.** The revised replay observed the title, visible sparks and reward card in that order on both boards.
10. **Difficulty progression.** PLANT → SPACE. SPACE introduces a larger irregular grid and two staggered thaw counters. The added board’s solve route passed the model check. The revised export completed both boards by browser-dispatched touch input and finished at 380 points.
11. **Level data.** Shipped layouts, words and Freeze rules live in [numbered level packs](../assets/resources/levels).
12. **Versioned hot updates.** A newer validated catalog can replace future levels while preserving the active board and score. A delayed older response cannot replace it. The Node regression and the native HTTPS test rejected a delayed response. The revised Edge run applied version 3 and changed only the upcoming level. [Catalog evidence](todo/edge-readiness.json)

Run the Web Mobile export over HTTP, then use the two browser checks below.

```sh
npm run test:readiness -- http://localhost:7456/
npm run test:browser -- http://localhost:7456/
```
