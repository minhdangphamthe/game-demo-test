// @ts-nocheck
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

function adjacentCells(index, rows, columns) {
  const row = Math.floor(index / columns);
  const column = index % columns;
  const neighbors = [];

  if (column + 1 < columns) {
    neighbors.push(index + 1);
  }
  if (row + 1 < rows) {
    neighbors.push(index + columns);
  }
  if (column > 0) {
    neighbors.push(index - 1);
  }
  if (row > 0) {
    neighbors.push(index - columns);
  }

  return neighbors;
}

class WordMatcher {
  constructor(rows, columns) {
    this.neighbors = Array.from(
      { length: rows * columns },
      (_, index) => adjacentCells(index, rows, columns),
    );
  }

  findPrefix(cells, word) {
    const anchor = cells[word.anchorIndex];
    if (!anchor || anchor.freeze > 0 || anchor.letter !== word.text[0]) {
      return [];
    }

    const path = [word.anchorIndex];
    const visited = new Set(path);
    let best = path.slice();

    const search = (index) => {
      if (path.length === word.text.length) {
        const completeBlocks = path.every((cell) => {
          const { block } = cells[cell];
          return !block || path.filter((member) => cells[member].block === block).length === block.ids.length;
        });
        if (completeBlocks) {
          best = path.slice();
        }
        return completeBlocks;
      }

      const nextLetter = word.text[path.length];
      for (const next of this.neighbors[index]) {
        const tile = cells[next];
        if (!tile || tile.word || tile.freeze > 0 || tile.letter !== nextLetter || visited.has(next)) {
          continue;
        }

        visited.add(next);
        path.push(next);
        if (path.length > best.length && path.length < word.text.length) {
          best = path.slice();
        }
        if (search(next)) {
          return true;
        }
        path.pop();
        visited.delete(next);
      }

      return false;
    };

    search(word.anchorIndex);
    return best;
  }
}

module.exports = WordMatcher;

export default module.exports;
