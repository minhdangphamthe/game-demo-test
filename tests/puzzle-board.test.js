const assert = require('node:assert/strict');
const test = require('node:test');
const PuzzleBoard = require('../assets/puzzle/puzzle-board');
const { levels } = require('../assets/puzzle/puzzle-config');

function makeBoard(board, text, otherWords = []) {
  return new PuzzleBoard({
    board,
    words: [{ text, anchor: [0, 0], color: 'coral' }, ...otherWords],
  });
}

function slide(board, from, to) {
  assert.equal(board.beginDrag(from), true);
  assert.equal(board.moveDrag(to)[0].toIndex, to);
  assert.equal(board.endDrag().changed, true);
}

function clearWord(board, text) {
  const match = board.findMatch();
  assert.ok(match);
  assert.equal(match.word.text, text);
  board.clearMatch(match);
  assert.ok(match.path.every((index) => board.tileAt(index) === null));
}

test('pins and empty cells cannot start a drag', () => {
  const board = new PuzzleBoard(levels[0]);
  assert.equal(board.beginDrag(0), false);
  assert.equal(board.beginDrag(1), false);
  assert.equal(board.beginDrag(-1), false);
  assert.equal(board.beginDrag(4), true);
  assert.equal(board.beginDrag(2), false);
});

test('a long drag stops at the last free cell before an obstruction', () => {
  const board = makeBoard([['A', null, 'B', null, 'C', null]], 'ABC');
  assert.equal(board.beginDrag(2), true);
  assert.deepEqual(board.moveDrag(5), [{ tileId: 2, fromIndex: 2, toIndex: 3 }]);
  assert.equal(board.moveDrag(5), null);
  assert.equal(board.moveDrag(1)[0].toIndex, 1);
  assert.equal(board.moveDrag(0), null);
  assert.equal(board.endDrag().tiles[0].index, 1);
  assert.equal(board.tileAt(4).letter, 'C');
});

test('diagonal and out-of-board moves leave the current cell intact', () => {
  const board = new PuzzleBoard(levels[0]);
  assert.equal(board.beginDrag(4), true);
  assert.equal(board.moveDrag(0), null);
  assert.equal(board.moveDrag(-1), null);
  assert.equal(board.moveDrag(9), null);
  assert.equal(board.endDrag().changed, false);
  assert.equal(board.tileAt(4).letter, 'A');
});

test('cancelling restores the original cell without resolving a preview', () => {
  const board = new PuzzleBoard(levels[0]);
  board.beginDrag(4);
  board.moveDrag(1);
  assert.equal(board.previewColors().get(4), 'coral');
  assert.deepEqual(board.endDrag(true), { tiles: [{ tileId: 4, index: 4 }], changed: false });
  assert.equal(board.tileAt(1), null);
  assert.equal(board.findMatch(), null);
});

test('word search backtracks through repeated letters and accepts turns', () => {
  const board = makeBoard([
    ['A', 'B', null],
    ['B', null, null],
    ['C', 'D', null],
  ], 'ABCD');
  assert.deepEqual(board.findMatch().path, [0, 3, 6, 7]);
});

test('word search requires correct letters, adjacency and a unique cell per letter', () => {
  assert.equal(makeBoard([['A', 'B']], 'ABA').findMatch(), null);
  assert.equal(makeBoard([['X', 'A', 'T']], 'CAT').findMatch(), null);
  assert.equal(makeBoard([['A', null, 'B']], 'AB').findMatch(), null);
  assert.equal(makeBoard([['A', 'B']], 'AB', [
    { text: 'BE', anchor: [0, 1], color: 'mint' },
  ]).findMatch(), null);
});

test('the PETS level solves and reset restores the original board', () => {
  const board = new PuzzleBoard(levels[0]);
  slide(board, 4, 1);
  clearWord(board, 'CAT');
  slide(board, 8, 7);
  slide(board, 5, 8);
  clearWord(board, 'DOG');
  assert.equal(board.remainingWords.length, 0);
  assert.equal(board.cells.filter(Boolean).length, 0);
  board.reset();
  assert.equal(board.remainingWords.length, 2);
  assert.equal(board.solvedWords.length, 0);
  assert.equal(board.tileAt(4).letter, 'A');
});

test('PETS can be solved starting with either target word', () => {
  const board = new PuzzleBoard(levels[0]);
  slide(board, 8, 7);
  slide(board, 5, 8);
  clearWord(board, 'DOG');
  slide(board, 4, 1);
  clearWord(board, 'CAT');
  assert.equal(board.complete, true);
});

test('the SKY level solves with a bent word and a turn during a drag', () => {
  const board = new PuzzleBoard(levels[1]);
  slide(board, 7, 1);
  slide(board, 5, 4);
  assert.deepEqual(board.findMatch().path, [0, 1, 4]);
  clearWord(board, 'SUN');

  assert.equal(board.beginDrag(2), true);
  assert.equal(board.moveDrag(1)[0].toIndex, 1);
  assert.equal(board.moveDrag(7)[0].toIndex, 7);
  assert.equal(board.endDrag().changed, true);
  clearWord(board, 'FOG');
  assert.equal(board.remainingWords.length, 0);
});
