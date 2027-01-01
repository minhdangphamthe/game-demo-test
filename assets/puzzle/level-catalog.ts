// @ts-nocheck
import { JsonAsset, Prefab, instantiate } from 'cc';
import * as __req_puzzle_assets from './puzzle-assets';
import * as __req_level_update from './level-update';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const assets = ((__req_puzzle_assets as any).default ?? __req_puzzle_assets);
const { validLevel } = ((__req_level_update as any).default ?? __req_level_update);

const TEMPLATES = ['board', 'cell', 'tile', 'blocker', 'hud', 'tray', 'completion'];
const GAME_TEMPLATES = ['hud', 'tray', 'completion'];

function prefabPath(name, pack) {
  if (pack && !GAME_TEMPLATES.includes(name)) {
    const candidate = pack + '/prefabs/' + name;
    if (assets.has(candidate, Prefab)) {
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
  return Promise.all(names.map((name) => assets.load(prefabPath(name, level.pack), Prefab)));
}

let catalog;

function loadCatalog(mechanics) {
  if (!catalog) {
    const paths = assets.paths('levels', JsonAsset)
      .filter((path) => /^levels\/\d{1,4}\/level$/.test(path))
      .sort((left, right) => Number(left.split('/')[1]) - Number(right.split('/')[1]));
    catalog = Promise.all(paths.map(async (path) => {
      const { json } = await assets.load(path, JsonAsset);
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
  const prefab = assets.get(path, Prefab);
  if (!prefab) {
    throw new Error('Prefab was not prepared: ' + path);
  }
  return instantiate(prefab);
}

module.exports = { loadCatalog, preparePrefabs, instantiatePrefab };

export default module.exports;
const _export_loadCatalog = module.exports.loadCatalog;
const _export_preparePrefabs = module.exports.preparePrefabs;
const _export_instantiatePrefab = module.exports.instantiatePrefab;
export { _export_loadCatalog as loadCatalog, _export_preparePrefabs as preparePrefabs, _export_instantiatePrefab as instantiatePrefab };
