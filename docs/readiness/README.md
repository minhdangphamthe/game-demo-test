# Web Mobile startup and loading

Each project overrides the Cocos 2.4.15 Web Mobile template in `build-templates/web-mobile`. The HTML and boot script contain no default splash screen. The browser replay also verifies that the splash image is never requested.

The Loading scene renders a `cc.Sprite` with horizontal fill. Elapsed frame time advances the fill toward the latest reported asset progress. The status label uses the bold loading-sans bitmap font. Once the gameplay scene is ready, the loader draws one full frame labeled `LOADING... 100%`. Cocos launches gameplay after that draw.

The five Windows Chrome visits for each demo use a 390 × 844 touch viewport and localhost. The held-atlas test verifies the sprite and bold text, the intermediate progress steps, and the handoff from 100% to gameplay.

| Demo | Navigation to playable board | First loading frame to scene launch | 100% to scene launch | Evidence |
| --- | ---: | ---: | ---: | --- |
| Basic Gameplay | 411–876 ms | 131–171 ms | 11 ms | [Screenshot](basic-loading.png) · [Trace](basic.json) |
| Dynamic Grid and Freeze | 407–860 ms | 146–176 ms | 12 ms | [Screenshot](freeze-loading.png) · [Trace](freeze.json) |
| Connected Blocks | 388–798 ms | 146–176 ms | 22 ms | [Screenshot](blocks-loading.png) · [Trace](blocks.json) |

On the [earlier loading build](https://6b1233aca4515b32c8993357--effulgent-tapioca-04a078.netlify.app/), all 15 Chrome visits spent 189–1,295 ms in the Loading scene. The 100% frame handed off within 13–22 ms. Full navigation took 2,115–5,635 ms, including time before the Loading scene appears. The deployed files and the three missing splash-image routes were also verified. [Live trace](live.json)
