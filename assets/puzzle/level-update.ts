// @ts-nocheck
import { assetManager } from 'cc';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const COLORS = ['coral', 'mint', 'amber', 'blue', 'pink', 'green', 'teal', 'purple'];
const LETTER = /^[A-Z]$/;
const WORD = /^[A-Z]{2,8}$/;

function cellsAt(board, points) {
  const width = board[0].length;
  const distinct = new Set();
  for (const point of points) {
    if (!Array.isArray(point) || point.length !== 2 ||
        !point.every((value) => Number.isInteger(value) && value >= 0)) {
      return null;
    }

    const [row, col] = point;
    if (!board[row] || col >= width || !board[row][col] || board[row][col] === '#') {
      return null;
    }
    distinct.add(row * width + col);
  }

  return distinct.size === points.length ? distinct : null;
}

function hasRequiredLetters(board, words) {
  const available = new Map();
  for (const cell of board.flat()) {
    const letter = typeof cell === 'string' ? cell : cell && cell.letter;
    if (letter && LETTER.test(letter)) {
      available.set(letter, (available.get(letter) || 0) + 1);
    }
  }

  for (const { text } of words) {
    for (const letter of text) {
      const count = available.get(letter) || 0;
      if (!count) {
        return false;
      }
      available.set(letter, count - 1);
    }
  }
  return true;
}

function validLevel(level, mechanics) {
  if (!level || typeof level.topic !== 'string' || !/^[A-Z][A-Z ]{0,11}$/.test(level.topic)) {
    return false;
  }

  const { board, words, blocks, number, startingScore, solved } = level;
  if ((number !== undefined && (!Number.isInteger(number) || number < 1 || number > 9999)) ||
      (startingScore !== undefined && (!Number.isInteger(startingScore) || startingScore < 0 || startingScore > 999999))) {
    return false;
  }
  if (solved !== undefined && (mechanics < 2 || !Array.isArray(solved) ||
      solved.length > 3 || !solved.every((entry) =>
        entry && typeof entry.text === 'string' && WORD.test(entry.text) && COLORS.includes(entry.color)))) {
    return false;
  }
  const size = mechanics ? 6 : 3;
  if (!Array.isArray(board) || board.length < 2 || board.length > size || !Array.isArray(board[0])) {
    return false;
  }

  const width = board[0].length;
  const validCell = (cell) => cell === null || typeof cell === 'string' && LETTER.test(cell) ||
    mechanics >= 1 && (cell === '#' || !!cell && typeof cell.letter === 'string' &&
      LETTER.test(cell.letter) && Number.isInteger(cell.freeze) && cell.freeze >= 1 && cell.freeze <= 9);
  if (width < 2 || width > size || !board.every((row) =>
    Array.isArray(row) && row.length === width && row.every(validCell))) {
    return false;
  }

  if (!Array.isArray(words) || !words.length || words.length + (solved || []).length > 4 ||
      !words.every((word) => word && typeof word.text === 'string' &&
        WORD.test(word.text) && COLORS.includes(word.color)) ||
      new Set(words.map((word) => word.color)).size !== words.length) {
    return false;
  }

  const anchors = cellsAt(board, words.map((word) => word.anchor));
  if (!anchors || !hasRequiredLetters(board, words) ||
      !words.every(({ text, anchor: [row, col] }) => board[row][col] === text[0])) {
    return false;
  }

  if (blocks === undefined) {
    return true;
  }

  return mechanics >= 2 && Array.isArray(blocks) && blocks.every((block) => {
    if (!block || !Array.isArray(block.cells) || ![2, 3].includes(block.cells.length) ||
        (block.freeze !== undefined && (!Number.isInteger(block.freeze) || block.freeze < 0 || block.freeze > 9))) {
      return false;
    }

    const cells = cellsAt(board, block.cells);
    if (!cells || Array.from(cells).some((cell) => anchors.has(cell)) ||
        !block.cells.every(([row, col]) => typeof board[row][col] === 'string')) {
      return false;
    }

    let edges = 0;
    for (const cell of cells) {
      edges += Number(cells.has(cell + width));
      edges += Number(cell % width < width - 1 && cells.has(cell + 1));
      anchors.add(cell);
    }
    return edges === cells.size - 1;
  });
}

function getUpdatedLevels(data, config) {
  if (!data || !Number.isInteger(data.version) || data.version <= config.levelVersion ||
      !Array.isArray(data.levels) || data.levels.length < config.levels.length ||
      data.levels.length > 30 || !data.levels.every((level) => validLevel(level, config.mechanics))) {
    return null;
  }

  const packs = new Map(config.levels.map(({ number, pack }) => [number, pack]));
  if (!data.levels.some((level) => level.pack || packs.get(level.number))) {
    return data.levels;
  }
  return data.levels.map((level) => {
    const normalized = { ...level };
    delete normalized.pack;
    if (packs.get(level.number)) {
      normalized.pack = packs.get(level.number);
    }
    return normalized;
  });
}

function loadLevelUpdate(url, config, onUpdate) {
  if (!/^https:\/\//i.test(url)) {
    return;
  }

  assetManager.loadRemote(url, { ext: '.json', cacheAsset: false, maxRetryCount: 0 }, (error, asset) => {
    const data = !error && asset && (asset.json || asset);
    const levels = data && getUpdatedLevels(data, config);
    if (levels) {
      onUpdate(levels, data.version);
    }
  });
}

module.exports = { getUpdatedLevels, loadLevelUpdate, validLevel };

export default module.exports;
const _export_getUpdatedLevels = module.exports.getUpdatedLevels;
const _export_loadLevelUpdate = module.exports.loadLevelUpdate;
const _export_validLevel = module.exports.validLevel;
export { _export_getUpdatedLevels as getUpdatedLevels, _export_loadLevelUpdate as loadLevelUpdate, _export_validLevel as validLevel };
