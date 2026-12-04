# Freeze match effect review

The marker in the reference points to the ice breaking above the frozen I when PEA is committed. The first visible burst is frame 553 at 9.383 s. It clears the freeze counter and reveals I in the same grid position. [Freeze reference video](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view)

The larger fragments initially fan across the top edge of the frozen tile and in front of A. As the fragments turn, they shrink and descend across I. The faint tail lasts until about 10.24 s. P starts flying at about 10.08 s, followed by E and A, and the word is in the tray by about 10.40 s.

The demo uses 12 sprite fragments, with bright and dark facets baked from the supplied Challenge ice texture. It stages the initial burst, a short arc at the top and a descending fade. The gameplay effects layer keeps the fragments in front of the orange letters during the hold. The active match preview requests the deferred ice sheet. If a download is still pending on release, the match sequence waits for it so the burst stays in sync with the letter flight.

The comparison captures align the source and both builds by the frame where I becomes visible. The browser test verifies the burst is above the tile, the fragments subsequently fall, the letter flight starts after the burst and Continue remains playable. [Browser test](verify-vfx.cjs)
