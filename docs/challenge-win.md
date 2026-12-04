# Challenge win-screen review

Freeze has 146 visible completion frames from 16.600 to 19.017 s. Connected Blocks has 80 from 31.350 to 32.667 s. The frame pairs preserve the original 452 × 812 pixels and align the local Web Mobile replay to the source timestamps. The sources stop before the reward card and Continue are shown. [Freeze sample](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view) · [Connected Blocks sample](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view)

## Game UI

The two demos share the completion component and use their own authored prefab instances. The dark gradient covers the viewport, the green ribbon uses a curved bitmap title, and the score stays visible. The win begins within one 60 Hz frame of the source in both replays. The source contains repeated Freeze poses. The game continues animating during those intervals and retains its playable reward and Continue sequence after the captured section.

## Win effects

The emitter uses continuous paths from the bottom edge, with a different launch profile for each demo. The sampled Freeze replay had 28 emitted particles with 26 visible at once. Connected Blocks had 29 with 27 visible at once. The large visible stars rose at approximately 475–535 px/s and 393–650 px/s, respectively. The profiles use yellow, cyan, deep-blue and white sprites, small white glints, and separate gray outlines on selected particles.

The browser checked rise, size, spin, timing, colors and layer order. Stars cross above the title, card, and Continue button. Continue remains clickable with a star drawn over it. Effects and audio were absent at the first playable board and loaded during the relevant interactions. [Browser verification](verify-vfx.cjs)

The 35-checkpoint geometry gate passed 30 frames for Freeze and 34 for Connected Blocks. The win checkpoints still have differences in individual particle positions and rotations, including at 18.30 s for Freeze and 32.30 s for Connected Blocks. The full replays completed both levels in each demo, finishing at 380 and 360 points.
