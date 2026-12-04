# Drag, snap, match, and flight

The source MOVs contain one H.264 video stream each, with no audio track. The cue timing is based on visible actions. The audio clips are demo sound design.

ffprobe indexed all 5,609 decoded frame timestamps. The contact sheets cover 117 distinct frames in the interaction windows. The browser strips show the same phases from a Web Mobile playthrough.

| Demo | Source frames | Phase evidence | Browser proof |
| --- | --- | --- | --- |
| Basic Gameplay | [Contact sheet](basic-video.jpg) · [Frame times](basic-frames.json) | A matched word is held at frames 409–445. Its first letter has left the board at frame 451. | [Native capture](basic-replay.jpg) · [Cue trace](basic-replay.json) |
| Dynamic Grid and Freeze | [Contact sheet](freeze-video.jpg) · [Frame times](freeze-frames.json) | Ice breaks at frame 557 with PEA on the board. The first letter has departed by frame 598. | [Native capture](freeze-replay.jpg) · [Cue trace](freeze-replay.json) |
| Connected Blocks | [Contact sheet](blocks-video.jpg) · [Frame times](blocks-frames.json) | BLUE holds at frame 509. The successive flight is visible at frames 515–529. | [Native capture](blocks-replay.jpg) · [Cue trace](blocks-replay.json) |

The [live checks](live.json) passed on all three deployed demos. All 127 hosted files, including 27 MP3 files, matched the release archive.

## Demo behavior

- Pick a valid tile or linked block to hear a light tap. The existing lift and drag motion shows the selected piece.
- Release a move to hear one snap, including releases that form a word. The match chime plays on confirmation.
- Matching tiles move into the flight layer from their rendered positions and settle on the committed grid before departure. Freeze breaks its ice during the hold. One short sweep plays at the first takeoff and a light tick plays after the last letter arrives.
- Drag cancellation and rejected drops play no snap or match cue. Muting also stops active effects and discards cues still waiting on a download.

## Audio footprints

New clips are 3,179 bytes for pickup, 3,493 for flight, and 3,702 for tray arrival. The largest packaged effect is 4,082 bytes. The 12.8-second BGM loop is 38,784 bytes.

The new clips adapt [Kenney UI Audio](https://kenney.nl/assets/ui-audio) and [Kenney Casino Audio](https://kenney.nl/assets/casino-audio) under CC0. The browser traces include 15 Web Audio source starts for basic, 21 Web Audio source starts for freeze, 31 Web Audio source starts for blocks.
