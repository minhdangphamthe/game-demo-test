# Interaction audio

The three source MOV files contain video streams only. These cues are sound design for the demo. The reference timing comes from the visible pickup, snap, match, flight, and tray arrival.

| Cue | Clip | Source |
| --- | --- | --- |
| A movable tile or group is picked up | `tile-pick.mp3` (3,179 bytes) | `rollover5.ogg` from [Kenney UI Audio](https://kenney.nl/assets/ui-audio), CC0 |
| A move snaps into the last valid position | `tile-place.mp3` (1,738 bytes) | Existing project clip |
| A word is confirmed | `word-found.mp3` or `combo.mp3` | Existing project clips |
| The first letter starts flying | `word-fly.mp3` (3,493 bytes) | `card-slide-7.ogg` from [Kenney Casino Audio](https://kenney.nl/assets/casino-audio), CC0 |
| The last letter settles in the tray | `tray-land.mp3` (3,702 bytes) | `card-place-1.ogg` from [Kenney Casino Audio](https://kenney.nl/assets/casino-audio), CC0 |

The Kenney effects were trimmed, gain-adjusted, and encoded as mono MP3. Source files and attribution terms are listed on the two pack pages. Each effect is at most 4 KiB. Moving through cells and canceling a drag do not trigger placement or match audio.

The existing background track repeats its main phrase. The MP3 keeps one 12.8-second phrase, mixes it to mono, and applies short edge fades for looping. The encoded file is 38,784 bytes. Audio still loads on demand after interaction.
