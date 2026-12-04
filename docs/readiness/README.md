# Web Mobile startup and loading

Each project overrides the Cocos 2.4.15 Web Mobile template in `build-templates/web-mobile`. The HTML and boot script contain no default splash screen. The browser replay also verifies that the splash image is never requested.

The Loading scene renders a `cc.Sprite` with horizontal fill. Elapsed frame time advances the fill toward the latest reported asset progress. The status label uses bold text. Once the gameplay scene is ready, the loader draws one full frame labeled `LOADING... 100%`. Cocos launches gameplay after that draw.

The five Windows Chrome visits for each demo use a 390 × 844 touch viewport and localhost. The held-atlas test verifies the sprite and bold text, the intermediate progress steps, and the handoff from 100% to gameplay.

| Demo | Navigation to playable board | First loading frame to scene launch | 100% to scene launch | Evidence |
| --- | ---: | ---: | ---: | --- |
| Basic Gameplay | 350–777 ms | 72–167 ms | 11 ms | [Screenshot](basic-loading.png) · [Trace](basic.json) |
| Dynamic Grid and Freeze | 403–810 ms | 101–164 ms | 19 ms | [Screenshot](freeze-loading.png) · [Trace](freeze.json) |
| Connected Blocks | 388–744 ms | 92–166 ms | 39 ms | [Screenshot](blocks-loading.png) · [Trace](blocks.json) |
