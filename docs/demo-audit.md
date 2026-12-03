# Three-demo verification

The PDF supplies requirements and has no numerical grading rubric. This
checklist assigns one point to each of five Basic groups, two Challenge 1
groups, and two delivery groups. Challenge 2 is optional.

| Scope | Requirement | Basic branch | Challenge 1 branch | Challenge 2 branch |
| --- | --- | --- | --- | --- |
| Basic | Cocos Creator 2.4.15 and JavaScript | Pass | Pass | Pass |
| Basic | Topic and hidden words per level | Pass | Pass | Pass |
| Basic | Orthogonal slides, bounds and no overlap | Pass | Pass | Pass |
| Basic | Detection and removal of target words | Pass | Pass | Pass |
| Basic | Distinct colors, fixed first tile and length hint | Pass | Pass | Pass |
| Challenge 1 | Different grid dimensions and outlines | — | Pass | Pass |
| Challenge 1 | Configured Freeze counters tick once per cleared word | — | Pass | Pass |
| Delivery | README.txt documents build, run, test and assumptions | Pass | Pass | Pass |
| Delivery | Complete required project in a downloadable source ZIP | — | Pass | Pass |
| Optional | Rigid groups of two and three letters | — | — | Pass |
| Optional | Freeze configured for a linked group | — | — | Pass |

Basic achieves **5/5 for its gameplay scope** and **6/9 against the full
mandatory checklist**. Challenge 1 achieves **9/9 mandatory**. Challenge 2
achieves **9/9 mandatory and 2/2 optional**. The Basic branch has its own source
archive. The complete-project delivery item applies to the branches that
include Challenge 1.

The Challenge 1 footage shows I staying in its cell after thaw at frames
00560–00605 and participating in a later word at 00800. The demo unlocks the
tile at zero and it is removed when it later matches. Challenge 2 segments
translate rigidly and are consumed only when all members belong to the match.
Those assumptions are recorded in README.txt.

## Video checkpoints

| Video | Full extracted frames | Main comparisons |
| --- | ---: | --- |
| Basic Gameplay | 2,505 | 00001 starting HUD, 00422 preview color, 00450 staggered flight, 00494 solved tray, 01172 completion effects, 01358 reward, 01430 carry |
| Challenge 1 | 1,150 | 00001 cutout and ice, 00605 in-place thaw, 00800 reuse, 01010 completion |
| Challenge 2 | 1,954 | 00001 two block shapes, 00744 rigid trio, 00864 flight, 00954 rigid pair, 01914 completion |

Matched letters, board clearing, lock and thaw states, and the reward sequence
were compared between the corresponding frames and the Web Mobile build.
The demo uses different artwork, board arrangements, and effect styling.
The source videos have no audio. The new touch, match burst, combo,
reward pulse and background loop are requested demo feedback.

## Code and release checks

The model owns movement and word resolution. The presenter owns committed
actions, scores, phases and feedback cue timing. The Cocos composition root
routes cues to the view and audio. The view uses PNG Sprite and BitmapFont
assets, with tween lifetimes ending when transient nodes finish. The browser
suite probes the actual WebGL draw modes and the main canvas context across
the playthrough. It also checks live Sprite components on the effects and
the bitmap combo label.

ESLint passed on all branches. The Node suites have 14, 18 and 24 passing
tests. The Chromium regression on Netlify plays all levels through touch at 390 × 844
and 320 × 568 and checks mouse input and resize on desktop. It validates the
effect cue sequence, one start of the looping background track, effect
buffer playback, and a background mix lower than the configured effect
volumes. No physical mobile-device test was run.

[Feedback cue table and extension guide](feedback-review.md)
