const assert = require('node:assert/strict');
const test = require('node:test');
const PuzzleBoard = require('../assets/puzzle/puzzle-board');
const { blockSkin } = require('../assets/puzzle/board-skins');
const { blocks } = require('../assets/puzzle/sprite-regions');
const levels = require('./fixtures/levels');

const boardLetters = (board) => board.cells.map((tile) => tile && tile.letter);

test('straight triples use a continuous skin in either direction, including when frozen', () => {
  for (const [shape, ids] of [['pairH', [8, 9, 10]], ['pairV', [8, 14, 20]]]) {
    for (const [freeze, prefix] of [[0, 'block'], [2, 'ice']]) {
      const frames = ids.map((id) => blockSkin({ id, block: { ids }, freeze }, 6));
      assert.deepEqual(frames, [0, 'middle', 1].map((segment) => `${prefix}-${shape}-${segment}`));
      assert.ok(frames.every((frame) => blocks[frame]));
    }
  }
});

function slide(board, from, ...path) {
  assert.equal(board.beginDrag(from), true);
  for (const target of path) {
    assert.ok(board.moveDrag(target).some(({ toIndex }) => toIndex === target));
  }
  assert.equal(board.endDrag().changed, true);
}

function clear(board, word) {
  const match = board.findMatch();
  assert.equal(match?.word.text, word);
  board.clearMatch(match);
}

test('both members of the frozen block stay locked and thaw together after one clear', () => {
  const board = new PuzzleBoard(levels[4]);
  assert.equal(board.beginDrag(13), false);
  assert.equal(board.beginDrag(18), false);
  assert.equal(board.tileAt(13).freeze, 1);
  assert.equal(board.tileAt(18).freeze, 1);

  slide(board, 6, 1);
  clear(board, 'SEA');
  assert.equal(board.tileAt(13).freeze, 0);
  assert.equal(board.tileAt(18).freeze, 0);

  slide(board, 18, 16);
  assert.deepEqual([board.tileAt(11).letter, board.tileAt(16).letter], ['A', 'V']);
  board.reset();
  assert.equal(board.tileAt(13).freeze, 1);
  assert.equal(board.tileAt(18).freeze, 1);
});

test('the three-letter block stops when any member hits a tile and rolls back as a unit', () => {
  const board = new PuzzleBoard(levels[4]);
  const initial = boardLetters(board);
  assert.equal(board.beginDrag(23), true);
  assert.equal(board.moveDrag(22), null);
  assert.deepEqual(boardLetters(board), initial);
  board.endDrag();

  slide(board, 6, 1);
  clear(board, 'SEA');
  slide(board, 18, 16);
  assert.equal(board.beginDrag(19), true);
  assert.deepEqual(board.moveDrag(15), [
    { tileId: 19, fromIndex: 19, toIndex: 17 },
    { tileId: 23, fromIndex: 23, toIndex: 21 },
    { tileId: 24, fromIndex: 24, toIndex: 22 },
  ]);
  assert.equal(board.endDrag(true).changed, false);
  assert.deepEqual([19, 23, 24].map((index) => board.tileAt(index).letter), ['R', 'L', 'A']);
});

test('a block cannot wrap across a row or move through a cutout', () => {
  const board = new PuzzleBoard({
    board: [['X', null, '#'], ['Y', 'Z', null], [null, null, null]],
    words: [],
    blocks: [{ cells: [[0, 0], [1, 0], [1, 1]] }],
  });
  const initial = boardLetters(board);

  assert.equal(board.beginDrag(4), true);
  assert.equal(board.moveDrag(3), null);
  assert.equal(board.moveDrag(1), null);
  assert.deepEqual(boardLetters(board), initial);
  board.endDrag();

  assert.equal(board.beginDrag(0), true);
  assert.deepEqual(board.moveDrag(2).map(({ toIndex }) => toIndex), [1, 4, 5]);
  assert.equal(board.moveDrag(2), null);
});

test('a potential word cannot consume just one letter of a linked block', () => {
  const board = new PuzzleBoard({
    board: [['C', 'A', 'T'], [null, 'R', null]],
    words: [{ text: 'CAT', anchor: [0, 0], color: 'amber' }],
    blocks: [{ cells: [[0, 1], [1, 1]] }],
  });
  assert.equal(board.findMatch(), null);
  assert.equal(board.previewColors().has(2), false);
});

test('the matcher can backtrack from a partial block to a valid word', () => {
  const board = new PuzzleBoard({
    board: [['T', 'A', 'C', 'A', 'T'], [null, null, null, 'R', null]],
    words: [{ text: 'CAT', anchor: [0, 2], color: 'amber' }],
    blocks: [{ cells: [[0, 3], [1, 3]] }],
  });
  assert.deepEqual(board.findMatch().path, [2, 1, 0]);
});

test('the COAST route clears complete blocks and leaves the board empty', () => {
  const board = new PuzzleBoard(levels[4]);
  slide(board, 6, 1);
  clear(board, 'SEA');
  slide(board, 18, 16);
  slide(board, 14, 12, 17);
  clear(board, 'WAVE');
  slide(board, 20, 21, 16);
  slide(board, 19, 17);
  clear(board, 'CORAL');
  assert.equal(board.complete, true);
  assert.ok(board.cells.every((cell) => cell === null));
});
