# Win VFX art sources

The original demo stars and Basic reward halo were drawn by the repository's atlas packers. The Athena texture bundle inspected for the test supplies backgrounds, tile and button art, and the Challenge board skins.

- The win-star silhouette uses the alpha channel of Matriax's `color_star_6.png`. The supplied shape was converted to a neutral mask with softened tips so the particle colors remain available in all three demos. [12 Stars asset pack · CC0](https://opengameart.org/content/12-stars-asset-pack)
- The Basic reward halo uses the alpha channel of pauliuw's `whitelight.png` as the round base under the blue rays. [Simple Colored Particle Lights · CC0](https://opengameart.org/content/simple-colored-particle-lights)

`node tools/sync-core.cjs` distributes the shared star mask and the baking helper. The demo packers write the rounded sprites into the deferred completion sheets.
