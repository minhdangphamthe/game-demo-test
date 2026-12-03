const test = require('node:test');
const assert = require('node:assert/strict');
const PuzzleUi = require('../assets/puzzle/puzzle-ui');
const { levels } = require('../assets/puzzle/puzzle-config');

test('the loader opens the prepared scene even while optional skins are still downloading', (t) => {
  const previous = global.cc;
  t.after(() => { global.cc = previous; });
  const prefetches = [];
  const shown = [];
  let update;
  let finish;
  global.cc = {
    Class: (component) => component,
    isValid: () => true,
    Component: class {},
    Texture2D: class {},
    assetManager: {
      getBundle: () => ({
        loadScene(name, options, progress, complete) {
          assert.equal(name, 'basic-gameplay');
          update = progress;
          finish = complete;
        },
      }),
    },
    resources: { preload: (files) => prefetches.push(...files) },
    director: { runScene: (scene) => shown.push(scene) },
  };
  const loader = {
    ...require('../assets/puzzle/puzzle-loading'),
    fill: { width: 0 },
    status: { string: '' },
  };
  loader.loadGame();
  assert.equal(loader.status.string, 'LOADING');
  assert.deepEqual(prefetches, PuzzleUi.levelSkins(levels[0]).map((name) => 'skins/' + name));
  update(1, 2);
  assert.equal(loader.fill.width, 104);
  update(1, 4);
  assert.equal(loader.fill.width, 104);
  assert.deepEqual(shown, []);
  const scene = {};
  finish(null, scene);
  assert.equal(loader.fill.width, 208);
  assert.deepEqual(shown, [scene]);
});
