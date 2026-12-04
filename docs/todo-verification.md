# Ordered ToDo verification — Basic Gameplay

All three initial ToDo exports built with Cocos Creator 2.4.15. The loader was then revised after the Freeze diagnostic stalled. The PDF and branch handoff define the gameplay rules.
ESLint and 20 Node tests passed. [Packaged sprite evidence](todo/assets.json)

1. **Playable board in under one second.** The branch includes a five-visit startup gate at 390 × 844. A board counts when its required skins have rendered and it can receive a drag. Certification on the Windows Chrome loopback profile remains pending. An Edge diagnostic of the earlier loader reached LEVEL 4 at 44857 ms on this host. [Runtime diagnostic](todo/runtime.json)
2. **Loading logo and progress.** The loading scene displays the Word Puzzle wordmark and advances the bar as the gameplay scene is prepared. A failed load can be retried with a tap.
3. **Gameplay and upcoming skins.** The loader prepares the gameplay scene once and requests the first level’s skins separately. The loader regression verifies that an unfinished skin request cannot block entry. The presenter warms the next level’s sheets with the same cache.
4. **Shared sprite sheets.** The build uses a shared 406,224-byte core UI atlas. Required challenge sheets are separate. The export proof compares decoded pixels against the project atlases.
5. **Texture download size.** The packer writes optimized PNGs. The daylight builds omit the unused galaxy and reduce the core atlas from 406,224 to 38,962 bytes while retaining the exact decoded pixels in the used portion.
6. **Defer audio and challenge textures.** Music loads on first interaction. Effects load only on demand. The audio regression test checks a shared download and disposal while a clip is pending. Challenge sheets load when the current or next board needs them.
7. **Responsive HUD, tray and board.** Browser verification checks bounds and vertical separation at the replay viewport and 1280 × 720. A touch replay uses 320 × 568.
8. **Animated next-level transition.** The gameplay layer fades in after Continue. The replay asserts an observed opacity transition for each later level.
9. **Completion title, sparks and reward.** The browser replay records the first visible frame for each phase and checks that title and sparks appear before the card.
10. **Difficulty progression.** NUMBER → FARM → MUSIC → FOOD. FOOD raises the word length to four and leaves one vacant cell. The added board’s solve route passed the model check. The full replay targets 460 points.
11. **Level data.** Shipped layouts, words and Freeze rules live in [numbered level packs](../assets/resources/levels).
12. **Versioned hot updates.** A newer validated catalog can replace future levels while preserving the active board and score. A delayed older response cannot replace it. The Node regression and the native HTTPS-mock check cover the version gate.

Run the Web Mobile export over HTTP, then use the two browser checks below.

```sh
npm run test:readiness -- http://localhost:7456/
npm run test:browser -- http://localhost:7456/
```
