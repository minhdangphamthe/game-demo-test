# Basic and Connected Blocks match flights

The frame review covers ONE, TWO, COW and PIG in Basic and BLUE, PINK and BROWN in Connected Blocks. The comparison images keep the original pixel scale in the board and tray region and label the video and replay timestamps.

## Basic

ONE travels on a nearly straight path to the tray. The first letter moves from about (179, 357) to (186, 290) at 7.617 s and (193, 222) at 7.667 s. The letter shrinks during the flight and appears in the tray around 7.72 s. N and E follow at roughly 100 ms intervals. The demo uses a 170 ms flight on a straight path with quadratic ease-out and 100 ms spacing. A short final-word hold leaves the completed row visible before the win screen. [Basic reference](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view)

## Connected Blocks

BLUE and PINK launch in letter order. Each tile shrinks as it moves behind the opaque tray. The completed rows first appear at 9.217 s and 15.033 s, respectively. The demo uses shorter flights and a separate 160 ms settle delay before revealing the whole row. BROWN uses a separate final-word cadence. Its last letters leave the board before the video cuts to the win screen. [Connected Blocks reference](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view)

The matched color is set when each letter enters the flight layer. The browser audit checks color across the flight, individual landings for Basic, occlusion and grouped reveal for Connected Blocks, and the unchanged score during these sequences.

## Follow-up calibration

At the native replay sizes, the resting letters sat about 6 px below the reference in Basic and 5 px below it in Connected Blocks. The board positions were raised by those amounts. Basic now starts the flight after 122 ms and reaches the tray in 155 ms, shrinking to 31 px while retaining the 34 px slot pitch. The final-word dwell retains the previous start time for the win transition. Connected Blocks keeps its grouped reveal and places the result baseline 2 px lower to align the settled row.

The primary face colors for pink, green and blue in Basic and pink, blue and cyan in Connected Blocks use median RGB samples from solid tile interiors. The BLUE replay release was aligned to approximately 8.48 s from the board motion in the sample. Both the previous and calibrated builds use that same input timeline in the new frame comparisons.

Connected Blocks uses different pacing for matches that contain linked tiles. The 30 ms shorter preflight hold for loose tiles is moved into the invisible settle, so these letters take off sooner and the row still reveals together.
