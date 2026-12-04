# Level pack authoring

Open the selected demo branch in Cocos Creator 2.4.15. The editor can load the shared templates from `assets/resources/prefabs`.

## Add a level

1. Create a numbered folder inside `assets/resources/levels`. Copy a shipped `level.json` from the same demo into it.
2. Set `number` to match the folder. Edit the topic, board, word anchors and any groups or freeze counts supported by that demo.
3. For level-specific art, duplicate `board.prefab`, `cell.prefab`, `tile.prefab`, or `blocker.prefab` into the new level's `prefabs` folder. Keep the file names and named slots. Store the local art in the level folder and assign it to the Sprite or Label in the prefab inspector.
4. Build Web Mobile and play through the preceding level. Levels sort by number. The gameplay screen uses the shared templates for slots the pack does not override.

## Edit shared templates

- Board and Cell control the board container and cell art. The renderer lays them out from the level grid.
- Tile and Blocker expose the face, bitmap letter, word-length badge and freeze counter. Gameplay updates the letter, counter and skin state.
- HUD, Tray and Completion expose authored positions, images, typography and hierarchy. The view binds gameplay values and adapts the layout to the viewport.
- All game art renders through sprites and bitmap fonts. Use the level rules and layout config for properties owned by gameplay sizing, such as cell dimensions or the minimum assisted touch target.

## Loading lifecycle

`puzzle-assets.js` loads by resource path and Cocos asset type. Concurrent calls share a request, successful results use Creator's cache, and failed paths can be retried. `level-catalog.js` reads the small level files and resolves templates for the first board and the next board. Continue holds the current result until the next board assets are prepared.

The feedback and completion textures are separate sheets in `assets/resources/vfx`. Feedback starts loading on interaction, ice shards on thaw, and celebration art during the final letter flight. SFX use named cues and the same loader. Music starts on a player gesture. The versioned JSON endpoint updates upcoming board data. Publishing an added prefab or texture requires rebuilding its demo.

## Pack verification

A clean Basic checkout was built with one extra `levels/8` folder. It contained a level JSON and a tile prefab override with a seven-unit letter offset. Creator discovered level 8 without a catalog or gameplay code edit. The first board did not load the override. Continue opened level 8, used the pack's prefab, kept the authored offset, and accepted the CAKE match. The QA pack is excluded from the published demos.
