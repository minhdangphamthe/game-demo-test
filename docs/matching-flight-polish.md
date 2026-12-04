# Basic and Connected Blocks match flights

The frame review covers ONE, TWO, COW and PIG in Basic and BLUE, PINK and BROWN in Connected Blocks. The comparison images keep the original pixel scale in the board and tray region and label the video and replay timestamps.

## Basic

ONE travels on a nearly straight path to the tray. The first letter moves from about (179, 357) to (186, 290) at 7.617 s and (193, 222) at 7.667 s. The letter shrinks during the flight and appears in the tray around 7.72 s. N and E follow at roughly 100 ms intervals. The demo uses a 170 ms flight on a straight path with quadratic ease-out and 100 ms spacing. A short final-word hold leaves the completed row visible before the win screen. [Basic reference](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view)

## Connected Blocks

BLUE and PINK launch in letter order. Each tile shrinks as it moves behind the opaque tray. The completed rows first appear at 9.217 s and 15.033 s, respectively. The demo uses shorter flights and a separate 160 ms settle delay before revealing the whole row. BROWN uses a separate final-word cadence. Its last letters leave the board before the video cuts to the win screen. [Connected Blocks reference](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view)

The matched color is set when each letter enters the flight layer. The browser audit checks color across the flight, individual landings for Basic, occlusion and grouped reveal for Connected Blocks, and the unchanged score during these sequences.
