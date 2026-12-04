# Basic win-screen review

The review decoded all 560 frames in the 18.20–23.60 s and 33.00–36.90 s windows of the source MOV. The side-by-side export pairs 32 source checkpoints with the nearest captured Web Mobile frame at native 486 × 868 resolution. [Source MOV](https://drive.google.com/file/d/1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD/view)

## Game UI

The fullscreen shade uses an inset atlas frame surrounded by solid texels. The browser verified all four shade edges on 26 win layouts across 13 viewport sizes. A separate pixel check found that the shade left approximately 19% of the background brightness along each edge in five sizes, including 549 × 701 and 1600 × 450.

The reward halo and currency sprites use square bounds and uniform scale. The centered halo rotates clockwise at 9°/s behind the three icons. The Continue button and card reveal together. At 22.80 s and 36.10 s the minimum geometry scores across the four metrics were 95.39% and 93.64%, respectively.

## Win VFX

The sprites form three groups with seven coral or cream stars, thirteen white glints, and sixteen amber embers. They launch from below the screen, drift sideways while turning, and keep rising past the title. The first live replay reached the top tenth of the screen around 1.35 s and drew sparks past 3.10 s. The measured large-star travel speed was about 560–700 native pixels/s. The browser verified that the sparks render above the title, reward card, and Continue button. A touch on Continue landed while a spark covered the button.

The source and release follow comparable height and color progressions. Individual spark positions still differ. When the visible bright cores were counted with the same threshold at 20.47 s, the MOV had 25 and the build had 28. The four-level Basic replay finished at 460 points and passed 28 of 35 checkpoints at the 90% geometry gate. The 19.63 s and 35.10 s particle frames still fall below the gate on position and transformation.

[Published Basic build](https://6b12495bc78bde6478c6b721--effulgent-tapioca-04a078.netlify.app/basic/) · [Browser audit](verify-vfx.cjs)
