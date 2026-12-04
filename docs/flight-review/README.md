# Matching and letter flight

The review indexes all 5,609 presentation timestamps from the original MOV files. Colored tile components were tracked in 588 consecutive action frames across the selected flight windows. Another 37 frames were checked in the score HUD. The sampled video timestamps and the Web Mobile event traces describe different runs.

| Demo | Source observation | Web Mobile evidence |
| --- | --- | --- |
| Basic Gameplay | ONE finishes at about x 197, 231, and 265. The next match raises the previous row from y 188 to about y 150 while the drag is held. | [Source HUD](basic-source-hud.jpg) · [Replay strip](basic-runtime.jpg) · [Flight trace](basic-flight.json) |
| Dynamic Grid and Freeze | PEA finishes near y 223. At frame 909 (15.317 s), the LILY preview raises it to y 186. PEA already broke the ice before its letters took off. | [Preview frames](freeze-drag-preview.jpg) · [Source HUD](freeze-source-hud.jpg) · [Replay strip](freeze-runtime.jpg) · [Flight trace](freeze-flight.json) |
| Connected Blocks | The letters start flying in order. The tray has no new blue letter before frame 547 (9.217 s), when all four appear. PINK is first visible as a full row at frame 896 (15.033 s). | [BLUE tray frames](blocks-tray.jpg) · [PINK tray frames](blocks2-tray.jpg) · [Source HUD](blocks-source-hud.jpg) · [Replay strip](blocks-runtime.jpg) · [Flight trace](blocks-flight.json) |

Letters now travel directly to the source-aligned tray slots. Basic and Freeze show the letters arriving one by one. Connected Blocks draws flights behind the opaque tray and moves the entire word into the visible row together. The solved row returns to its original position when a drag is canceled.

The point counter stays at 420, 360, and 340 during matching in the three reference scenarios. The Basic sample shows the counter advancing on the reward transition. The implemented matching flight ends in the word tray. The MOVs do not provide evidence of device vibration, so this change adds no haptics.

[Live replay and deploy checks](live.json) verify the three releases against the exact Web Mobile archive.
