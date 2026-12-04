const test = require('node:test');
const assert = require('node:assert/strict');
const PuzzleUi = require('../assets/puzzle/puzzle-ui');
const levels = require('./fixtures/shipped-levels');

test('the loader smooths real progress and enters immediately after reaching full fill', async (t) => {
  const previous = global.cc;
  t.after(() => { global.cc = previous; });
  const requested = [];
  const shown = [];
  let update;
  let finish;
  global.cc = {
    Class: (component) => component,
    isValid: () => true,
    Component: class {},
    Texture2D: class {},
    JsonAsset: class {},
    Prefab: class {},
    assetManager: {
      getBundle: () => ({
        loadScene(name, options, progress, complete) {
          assert.equal(name, 'basic-gameplay');
          update = progress;
          finish = complete;
        },
      }),
    },
    resources: {
      get: () => null,
      getInfoWithPath: () => null,
      getDirWithPath: () => levels.map(({ number }) => ({ path: 'levels/' + number + '/level' })),
      load(path, type, callback) {
        requested.push(path);
        const level = levels.find(({ number }) => path === 'levels/' + number + '/level');
        callback(null, type === global.cc.JsonAsset ? { json: level } : {});
      },
    },
    director: { runScene: (scene) => shown.push(scene) },
  };
  const loader = {
    ...require('../assets/puzzle/puzzle-loading'),
    fill: { fillRange: 0 },
    status: { string: '' },
  };
  loader.loadGame();
  assert.equal(loader.status.string, 'LOADING... 0%');
  await new Promise(setImmediate);
  assert.ok(requested.includes('prefabs/board'));
  assert.ok(requested.includes('prefabs/tile'));
  assert.deepEqual(requested.filter((path) => path.startsWith('skins/')),
    PuzzleUi.levelSkins(levels[0]).map((name) => 'skins/' + name));
  update(1, 2);
  loader.update(1 / 60);
  assert.ok(loader.fill.fillRange > 0 && loader.fill.fillRange < 0.5);
  update(1, 4);
  loader.update(1);
  assert.equal(loader.fill.fillRange, 0.5);

  update(2, 2);
  loader.update(1);
  assert.equal(loader.fill.fillRange, 0.99);
  assert.equal(loader.status.string, 'LOADING... 99%');
  assert.deepEqual(shown, []);

  const scene = {};
  finish(null, scene);
  await new Promise(setImmediate);
  assert.deepEqual(shown, []);
  loader.update(1 / 60);
  assert.equal(loader.fill.fillRange, 1);
  assert.equal(loader.status.string, 'LOADING... 100%');
  assert.deepEqual(shown, [scene]);
  loader.update(1 / 60);
  assert.deepEqual(shown, [scene]);
});
