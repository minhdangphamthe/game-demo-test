const assert = require('node:assert/strict');
const test = require('node:test');
const PuzzleBoard = require('../assets/puzzle/puzzle-board');
const addGridRim = require('../assets/puzzle/grid-rim');

test('a cutout board assembles its rim from sprites, including the inner corner', () => {
  const cells = [true, true, true, false];
  const sprites = [];
  const view = {
    cellSize: 40,
    cellHeight: 44,
    colors: { white: '#FFFFFF' },
    positionFor: (index) => ({ x: index % 2, y: Math.floor(index / 2) }),
    ui: { sprite: (_, name, texture, x, y) => sprites.push({ name, texture, x, y }) },
  };
  const board = { cells, rows: 2, columns: 2, isPlayable: (index) => cells[index] };

  addGridRim(view, board, {}, '#BF7B43');

  assert.equal(sprites.filter(({ name }) => name === 'Board fill').length, 3);
  assert.ok(sprites.some(({ texture, x, y }) => texture === 'grid-rim-11' && x === 0 && y === 0));
  assert.ok(sprites.some(({ texture }) => texture === 'grid-rim-h'));
  assert.ok(sprites.some(({ texture }) => texture === 'grid-rim-v'));
});
const levels = require('./fixtures/levels');

function slide(board, from, ...steps) {
  assert.equal(board.beginDrag(from), true);
  for (const target of steps) {
    assert.equal(board.moveDrag(target)[0].toIndex, target);
  }
  assert.equal(board.endDrag().changed, true);
}

function clear(board, expectedWord) {
  const match = board.findMatch();
  assert.equal(match?.word.text, expectedWord);
  board.clearMatch(match);
}

test('cutouts stop straight slides and break a word path', () => {
  const board = new PuzzleBoard({
    board: [['T', null, '#', null, 'B'], ['A', '#', null, null, null]],
    words: [{ text: 'AB', anchor: [1, 0], color: 'mint' }],
  });

  assert.equal(board.isPlayable(1), true);
  assert.equal(board.isPlayable(2), false);
  assert.equal(board.beginDrag(2), false);
  assert.equal(board.beginDrag(0), true);
  assert.deepEqual(board.moveDrag(4), [{ tileId: 0, fromIndex: 0, toIndex: 1 }]);
  assert.equal(board.moveDrag(4), null);
  board.endDrag();

  const separated = new PuzzleBoard({
    board: [['A', '#', 'B']],
    words: [{ text: 'AB', anchor: [0, 0], color: 'mint' }],
  });
  assert.equal(separated.findMatch(), null);
});

test('TREES restores its frozen letter to play after one clear and restores ice on reset', () => {
  const board = new PuzzleBoard(levels[2]);
  assert.deepEqual([board.rows, board.columns], [3, 4]);
  assert.equal(board.tileAt(9).freeze, 1);
  assert.equal(board.beginDrag(9), false);

  board.beginDrag(5);
  board.moveDrag(1);
  board.endDrag(true);
  assert.equal(board.tileAt(9).freeze, 1);
  assert.equal(board.findMatch(), null);

  slide(board, 5, 1);
  clear(board, 'OAK');
  assert.equal(board.tileAt(9).letter, 'I');
  assert.equal(board.tileAt(9).freeze, 0);
  slide(board, 9, 5);
  slide(board, 11, 10, 6);
  clear(board, 'PINE');
  assert.equal(board.complete, true);

  board.reset();
  assert.equal(board.tileAt(9).freeze, 1);
  assert.equal(board.solvedWords.length, 0);
});

test('SPACE ticks both counters once per clear and preserves thawed letters', () => {
  const board = new PuzzleBoard(levels[3]);
  assert.deepEqual([board.rows, board.columns], [4, 5]);
  const counters = () => [board.tileAt(13)?.freeze, board.tileAt(17)?.freeze];
  assert.deepEqual(counters(), [1, 2]);

  slide(board, 6, 7, 2);
  clear(board, 'SUN');
  assert.deepEqual(counters(), [0, 1]);
  assert.equal(board.beginDrag(17), false);

  slide(board, 8, 6, 11);
  clear(board, 'SKY');
  assert.deepEqual(counters(), [0, 0]);

  slide(board, 13, 18);
  slide(board, 14, 19);
  clear(board, 'MOON');
  assert.equal(board.complete, true);
});

test('a frozen letter cannot complete a matching path until thawed', () => {
  const board = new PuzzleBoard({
    board: [['I', { letter: 'N', freeze: 1 }], ['A', 'T']],
    words: [
      { text: 'IN', anchor: [0, 0], color: 'blue' },
      { text: 'AT', anchor: [1, 0], color: 'mint' },
    ],
  });

  assert.equal(board.previewColors().has(1), false);
  clear(board, 'AT');
  assert.equal(board.tileAt(1).letter, 'N');
  assert.equal(board.previewColors().get(1), 'blue');
  clear(board, 'IN');
  assert.equal(board.complete, true);
});
