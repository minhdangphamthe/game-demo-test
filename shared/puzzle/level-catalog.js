const assets = require('./puzzle-assets');
const { validLevel } = require('./level-update');

const TEMPLATES = ['board', 'cell', 'tile', 'blocker', 'hud', 'tray', 'completion'];
const GAME_TEMPLATES = ['hud', 'tray', 'completion'];

function prefabPath(name, pack) {
  if (pack && !GAME_TEMPLATES.includes(name)) {
    const candidate = pack + '/prefabs/' + name;
    if (assets.has(candidate, cc.Prefab)) {
      return candidate;
    }
  }
  return 'prefabs/' + name;
}

function preparePrefabs(level, initial = false) {
  const hasBlockers = level.board.some((row) => row.some((cell) => cell && cell.freeze)) ||
    (level.blocks || []).some((block) => block.freeze);
  const board = ['board', 'cell', 'tile'];
  if (hasBlockers) {
    board.push('blocker');
  }
  const names = initial ? GAME_TEMPLATES.concat(board) : board;
  return Promise.all(names.map((name) => assets.load(prefabPath(name, level.pack), cc.Prefab)));
}

let catalog;

function loadCatalog(mechanics) {
  if (!catalog) {
    const paths = assets.paths('levels', cc.JsonAsset)
      .filter((path) => /^levels\/\d{1,4}\/level$/.test(path))
      .sort((left, right) => Number(left.split('/')[1]) - Number(right.split('/')[1]));
    catalog = Promise.all(paths.map(async (path) => {
      const { json } = await assets.load(path, cc.JsonAsset);
      if (!validLevel(json, mechanics) || json.number !== Number(path.split('/')[1])) {
        throw new Error('Invalid level pack: ' + path);
      }
      return { ...json, pack: path.slice(0, -'/level'.length) };
    })).then((levels) => {
      if (!levels.length || new Set(levels.map(({ number }) => number)).size !== levels.length) {
        throw new Error('No unique level packs found');
      }
      return levels;
    }).catch((error) => {
      catalog = null;
      throw error;
    });
  }
  return catalog;
}

function instantiatePrefab(name, pack) {
  if (!TEMPLATES.includes(name)) {
    throw new Error('Unknown prefab: ' + name);
  }
  const path = prefabPath(name, pack);
  const prefab = assets.get(path, cc.Prefab);
  if (!prefab) {
    throw new Error('Prefab was not prepared: ' + path);
  }
  return cc.instantiate(prefab);
}

module.exports = { loadCatalog, preparePrefabs, instantiatePrefab };
