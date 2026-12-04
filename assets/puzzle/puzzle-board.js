const WordMatcher = require('./word-matcher');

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
    this.initialCells = level.board.reduce((cells, row) => cells.concat(row), [])
      .map((letter, index) => letter && ({
        id: index,
        letter,
        word: this.words.find((word) => word.anchorIndex === index) || null,
      }));
    this.reset();
  }

  reset() {
    this.cells = this.initialCells.slice();
    this.remainingWords = this.words.slice();
    this.solvedWords = [];
    this.drag = null;
  }

  isPlayable(index) {
    return index >= 0 && index < this.cells.length;
  }

  tileAt(index) {
    return this.cells[index];
  }

  canPick(index) {
    const tile = this.tileAt(index);
    return Boolean(tile && !tile.word);
  }

  beginDrag(index) {
    const tile = this.tileAt(index);
    if (this.drag || !this.canPick(index)) {
      return false;
    }

    this.drag = { start: index, index, tile };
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
    while (drag.index !== targetIndex && !this.tileAt(drag.index + step)) {
      drag.index += step;
    }
    if (drag.index === index) {
      return null;
    }

    this.cells[index] = null;
    this.cells[drag.index] = drag.tile;
    return { tileId: drag.tile.id, fromIndex: index, toIndex: drag.index };
  }

  endDrag(cancelled = false) {
    const drag = this.drag;
    this.drag = null;
    if (!drag) {
      return null;
    }

    const changed = drag.start !== drag.index;
    if (changed && cancelled) {
      this.cells[drag.index] = null;
      this.cells[drag.start] = drag.tile;
    }

    return {
      tileId: drag.tile.id,
      index: cancelled ? drag.start : drag.index,
      changed: changed && !cancelled,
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
    return tiles;
  }

  get complete() {
    return this.remainingWords.length === 0;
  }
}

module.exports = PuzzleBoard;
