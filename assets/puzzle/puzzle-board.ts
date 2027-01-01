// @ts-nocheck
import * as __req_word_matcher from './word-matcher';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const WordMatcher = ((__req_word_matcher as any).default ?? __req_word_matcher);

const CUTOUT = '#';

class PuzzleBoard {
  constructor(level) {
    this.rows = level.board.length;
    this.columns = level.board[0].length;
    this.words = level.words.map((word) => ({
      text: word.text,
      color: word.color,
      anchorIndex: word.anchor[0] * this.columns + word.anchor[1],
    }));
    this.matcher = new WordMatcher(this.rows, this.columns);
    const blocksByCell = new Map();
    for (const definition of level.blocks || []) {
      const ids = definition.cells.map(([row, column]) => row * this.columns + column);
      const block = { ids, freeze: definition.freeze || 0 };
      for (const id of ids) {
        blocksByCell.set(id, block);
      }
    }

    const entries = level.board.reduce((cells, row) => cells.concat(row), []);
    this.playable = entries.map((entry) => entry !== CUTOUT);
    this.initialCells = entries.map((entry, index) => {
      if (!entry || !this.playable[index]) {
        return null;
      }

      const tile = typeof entry === 'string' ? { letter: entry } : entry;
      const block = blocksByCell.get(index) || null;
      return {
        id: index,
        block,
        letter: tile.letter,
        word: this.words.find((word) => word.anchorIndex === index) || null,
        freeze: block ? block.freeze : tile.freeze || 0,
      };
    });
    this.initialWords = level.solved || [];
    this.reset();
  }

  reset() {
    this.cells = this.initialCells.map((tile) => tile && { ...tile });
    this.remainingWords = this.words.slice();
    this.solvedWords = this.initialWords.slice();
    this.drag = null;
  }

  isPlayable(index) {
    return this.playable[index] === true;
  }

  tileAt(index) {
    return this.cells[index];
  }

  canPick(index) {
    const tile = this.tileAt(index);
    return Boolean(tile && !tile.word && tile.freeze === 0);
  }

  beginDrag(index) {
    const tile = this.tileAt(index);
    if (this.drag || !this.canPick(index)) {
      return false;
    }

    const members = tile.block
      ? this.cells.flatMap((member, cell) => member && member.block === tile.block ? [{ tile: member, index: cell }] : [])
      : [{ tile, index }];
    this.drag = { start: index, index, members };
    return true;
  }

  moveDrag(targetIndex) {
    const drag = this.drag;
    if (!drag || targetIndex < 0 || targetIndex >= this.cells.length) {
      return null;
    }

    const index = drag.index;
    const sameRow = Math.floor(targetIndex / this.columns) === Math.floor(index / this.columns);
    const sameColumn = targetIndex % this.columns === index % this.columns;
    if (targetIndex === index || (!sameRow && !sameColumn)) {
      return null;
    }

    const step = Math.sign(targetIndex - index) * (sameRow ? 1 : this.columns);
    while (drag.index !== targetIndex && this.canTranslate(drag, step, sameRow)) {
      drag.index += step;
    }
    if (drag.index === index) {
      return null;
    }

    return this.translate(drag.members, index - drag.start, drag.index - drag.start);
  }

  canTranslate({ start, index, members }, step, horizontal) {
    return members.every((member) => {
      const from = member.index + index - start;
      const next = from + step;
      if (!this.isPlayable(next) ||
          (horizontal && Math.floor(from / this.columns) !== Math.floor(next / this.columns))) {
        return false;
      }
      const occupant = this.tileAt(next);
      return !occupant || members.some(({ tile }) => tile === occupant);
    });
  }

  translate(members, fromOffset, toOffset) {
    for (const { index } of members) {
      this.cells[index + fromOffset] = null;
    }
    return members.map(({ tile, index }) => {
      const toIndex = index + toOffset;
      this.cells[toIndex] = tile;
      return { tileId: tile.id, fromIndex: index + fromOffset, toIndex };
    });
  }

  endDrag(cancelled = false) {
    const drag = this.drag;
    this.drag = null;
    if (!drag) {
      return null;
    }

    const offset = drag.index - drag.start;
    if (offset && cancelled) {
      this.translate(drag.members, offset, 0);
    }

    return {
      tiles: drag.members.map(({ tile, index }) => ({ tileId: tile.id, index: index + (cancelled ? 0 : offset) })),
      changed: offset !== 0 && !cancelled,
    };
  }

  previewColors() {
    const colors = new Map();
    for (const word of this.remainingWords) {
      const prefix = this.matcher.findPrefix(this.cells, word);
      for (const index of prefix) {
        const tile = this.tileAt(index);
        if (!colors.has(tile.id)) {
          colors.set(tile.id, word.color);
        }
      }
    }
    return colors;
  }

  findMatch() {
    for (const word of this.remainingWords) {
      const path = this.matcher.findPrefix(this.cells, word);
      if (path.length === word.text.length) {
        return { word, path };
      }
    }
    return null;
  }

  clearMatch({ word, path }) {
    const tiles = path.map((index) => ({ tile: this.tileAt(index), index }));
    for (const index of path) {
      this.cells[index] = null;
    }
    this.remainingWords = this.remainingWords.filter((target) => target !== word);
    this.solvedWords.push(word);
    for (const tile of this.cells) {
      if (tile && tile.freeze > 0) {
        tile.freeze -= 1;
      }
    }
    return tiles;
  }

  get complete() {
    return this.remainingWords.length === 0;
  }
}

module.exports = PuzzleBoard;

export default module.exports;
