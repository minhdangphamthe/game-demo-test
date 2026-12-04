const assert = require('node:assert/strict');
const test = require('node:test');
const config = { ...require('../assets/puzzle/puzzle-config'), levels: require('./fixtures/levels') };
const PuzzlePresenter = require('../assets/puzzle/puzzle-presenter');
const BoardView = require('../assets/puzzle/board-view');
const PuzzleView = require('../assets/puzzle/puzzle-view');

function setup() {
  const calls = [];
  const pending = [];
  const cues = [];
  const view = {
    board: {
      indexAt: (index) => index,
      pick: (index) => ({ index, offset: null }),
      lift: () => {},
      move: () => {},
      settle: () => {},
      updateTiles: () => {},
    },
    showLevel: (level, index, board, score) => calls.push(['level', index, score]),
    animateWord: (tiles, { onFlight, onFinished }) => {
      calls.push(['word', tiles.map(({ tile }) => tile.letter).join('')]);
      pending.push(() => {
        onFlight();
        onFinished();
      });
    },
    showCompletion: (reward, hasNext, onReady) => {
      calls.push(['completion', reward, hasNext]);
      pending.push(onReady);
    },
    setScore: (score) => calls.push(['score', score]),
  };

  const presenter = new PuzzlePresenter(config, view, (cue, details) => {
    cues.push([cue, details]);
    if (config.sounds[cue]) {
      calls.push(['sound', cue]);
    }
  });
  return { presenter, calls, pending, cues };
}

function drag(presenter, from, to) {
  presenter.beginDrag(1, from);
  presenter.moveDrag(1, to);
  presenter.endDrag(1);
}

test('word, placement, completion, and continue fire in order and once', () => {
  const { presenter, calls, pending } = setup();
  drag(presenter, 4, 1);
  presenter.reset();
  presenter.advance();
  drag(presenter, 8, 7);
  pending.shift()();
  drag(presenter, 8, 7);
  drag(presenter, 5, 8);
  pending.shift()();
  presenter.advance();
  pending.shift()();
  assert.equal(presenter.score, 0);
  presenter.advance();
  presenter.advance();

  assert.deepEqual(calls, [
    ['level', 0, 0],
    ['sound', 'touch'], ['sound', 'snap'], ['sound', 'word'], ['word', 'CAT'],
    ['sound', 'fly'], ['sound', 'tray'],
    ['sound', 'touch'], ['sound', 'snap'],
    ['sound', 'touch'], ['sound', 'snap'], ['sound', 'word'], ['word', 'DOG'],
    ['sound', 'fly'], ['sound', 'tray'],
    ['sound', 'complete'],
    ['completion', 10, true],
    ['sound', 'button'],
    ['level', 1, 10],
  ]);
});

test('cancel, blocked drops and secondary fingers produce no drop sound', () => {
  const { presenter, calls } = setup();
  drag(presenter, 0, 1);
  drag(presenter, 4, 5);
  presenter.beginDrag(1, 4);
  presenter.moveDrag(1, 1);
  presenter.beginDrag(2, 8);
  presenter.endDrag(2);
  presenter.endDrag(1, true);
  assert.equal(presenter.board.tileAt(4).letter, 'A');
  assert.equal(presenter.board.tileAt(8).letter, 'O');
  assert.deepEqual(calls, [['level', 0, 0], ['sound', 'touch'], ['sound', 'touch']]);
});

test('the tray reserves a row for a matched drag and releases it on cancel', () => {
  const { presenter } = setup();
  const preview = [];
  presenter.view.previewTray = (raised) => preview.push(raised);
  presenter.beginDrag(1, 4);
  presenter.moveDrag(1, 1);
  assert.equal(presenter.board.solvedWords.length, 0);
  presenter.cancelDrag();
  assert.deepEqual(preview, [true, false]);
  assert.equal(presenter.board.solvedWords.length, 0);
});

test('reset clears solved words, restores tiles and plays one button sound', () => {
  const { presenter, calls, pending } = setup();
  drag(presenter, 4, 1);
  pending.shift()();
  assert.equal(presenter.board.solvedWords.length, 1);
  presenter.reset();
  assert.equal(presenter.board.solvedWords.length, 0);
  assert.equal(presenter.board.tileAt(4).letter, 'A');
  assert.deepEqual(calls.slice(-2), [['sound', 'button'], ['level', 0, 0]]);
});

test('confirmed drops emit snap cues and consecutive words emit one combo cue', () => {
  const { presenter, cues, pending } = setup();
  drag(presenter, 8, 7);
  drag(presenter, 4, 1);
  pending.shift()();
  drag(presenter, 5, 8);
  pending.shift()();
  pending.shift()();
  presenter.advance();

  assert.deepEqual(cues.map(([cue]) => cue), [
    'touch', 'snap', 'touch', 'snap', 'word', 'fly', 'tray',
    'touch', 'snap', 'combo', 'fly', 'tray', 'complete', 'button', 'reward',
  ]);
  assert.equal(cues.find(([cue]) => cue === 'combo')[1].combo, 2);
  assert.equal(presenter.score, 10);
  assert.equal(presenter.combo, 0);
});

test('blocked releases provide visual feedback and leave score and combo intact', () => {
  const { presenter, cues, calls } = setup();
  presenter.beginDrag(1, 0);
  presenter.beginDrag(1, 4);
  presenter.moveDrag(1, 5);
  presenter.endDrag(1, false, 5);
  assert.deepEqual(cues, [
    ['blocked', { index: 0 }],
    ['touch', { index: 4 }],
    ['blocked', { index: 4 }],
  ]);
  assert.deepEqual(calls, [['level', 0, 0], ['sound', 'touch']]);
  assert.equal(presenter.board.tileAt(4).letter, 'A');
});


test('near touches assist selection without stealing a direct hit or choosing between ties', () => {
  const view = Object.assign(Object.create(BoardView.prototype), {
    width: 90, height: 30, columns: 3, rows: 1, cellSize: 30, cellHeight: 30, minPickSize: 44,
    root: { convertToNodeSpaceAR: (point) => point, convertToWorldSpaceAR: (point) => point },
    positionFor: (index) => ({ x: (index - 1) * 30, y: 0 }),
  });
  const tiles = [{}, null, {}];
  const board = {
    cells: tiles,
    tileAt: (index) => tiles[index],
    isPlayable: (index) => index >= 0 && index < tiles.length,
    canPick: (index) => Boolean(tiles[index] && !tiles[index].word),
  };

  assert.deepEqual(view.pick({ x: -14, y: 0 }, board), { index: 0, offset: { x: 16, y: 0 } });
  assert.deepEqual(view.pick({ x: -47, y: 0 }, board), { index: 0, offset: { x: -17, y: 0 } });
  view.minPickSize = 60;
  assert.deepEqual(view.pick({ x: 0, y: 0 }, board), { index: 1, offset: null });
  tiles[1] = { word: true };
  assert.deepEqual(view.pick({ x: -14, y: 0 }, board), { index: 1, offset: null });
});

test('an assisted touch keeps its grab offset through release', () => {
  const { presenter } = setup();
  const view = presenter.view.board;
  view.pick = () => ({ index: 4, offset: { x: 16, y: 0 } });
  view.indexAt = ({ x }) => x < 16 ? 4 : 1;
  const point = { x: 16, y: 0 };

  presenter.beginDrag(1, point);
  presenter.moveDrag(1, point);
  presenter.endDrag(1, false, point);
  assert.equal(presenter.board.solvedWords.length, 0);
  assert.ok(presenter.board.tileAt(4));

  presenter.beginDrag(1, point);
  presenter.moveDrag(1, { x: 46, y: 0 });
  assert.equal(presenter.board.drag.index, 1);
  presenter.endDrag(1, true);
  assert.ok(presenter.board.tileAt(4));
});


test('a matched tile enters flight from its rendered pose and keeps its cell as the settle target', (t) => {
  const previous = global.cc;
  t.after(() => { global.cc = previous; });
  global.cc = { v2: () => ({}), Tween: { stopAllByTarget: () => {} } };
  const element = {
    convertToWorldSpaceAR: () => ({ x: 42, y: 17 }),
    setPosition(position) { this.position = position; },
  };
  const parent = { convertToNodeSpaceAR: ({ x, y }) => ({ x: x - 10, y: y - 5 }) };
  const face = { setContentSize: () => {} };
  const view = Object.assign(Object.create(BoardView.prototype), {
    tiles: new Map([[7, { element, face, edge: 40, height: 42 }]]),
    positionFor: () => ({ x: 50, y: 20 }),
    root: { convertToWorldSpaceAR: (point) => point },
    ui: { setFrame: () => {} },
  });
  assert.deepEqual(view.takeTile(7, 1, parent).cell, { x: 40, y: 15 });
  assert.deepEqual(element.position, { x: 32, y: 12 });
  assert.equal(element.parent, parent);
  assert.equal(view.tiles.has(7), false);
});


test('source-aligned tray slots still contain long words', () => {
  const { layout } = config;
  const view = Object.assign(Object.create(PuzzleView.prototype), {
    layout,
    trayTiles: { width: layout.tray.width - 6 },
    trayTileSize: layout.result.tileSize,
  });
  assert.equal(view.resultX(0, 3), layout.result.x);
  assert.ok(view.resultX(7, 8) + view.trayTileSize / 2 <= view.trayTiles.width / 2);
});
