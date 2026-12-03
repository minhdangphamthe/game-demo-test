const assert = require('node:assert/strict');
const test = require('node:test');
const config = { ...require('../assets/puzzle/puzzle-config'), levels: require('./fixtures/levels') };
const PuzzlePresenter = require('../assets/puzzle/puzzle-presenter');

function setup() {
  const calls = [];
  const pending = [];
  const cues = [];
  const view = {
    board: {
      indexAt: (index) => index,
      lift: () => {},
      move: () => {},
      settle: () => {},
      updateTiles: () => {},
    },
    showLevel: (level, index, board, score) => calls.push(['level', index, score]),
    animateWord: (tiles, finish) => {
      calls.push(['word', tiles.map(({ tile }) => tile.letter).join('')]);
      pending.push(finish);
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
    ['sound', 'word'],
    ['word', 'CAT'],
    ['sound', 'place'],
    ['sound', 'word'],
    ['word', 'DOG'],
    ['sound', 'complete'],
    ['completion', 10, true],
    ['sound', 'button'],
    ['level', 1, 10],
  ]);
});

test('cancel, blocked drops and secondary fingers produce no sound', () => {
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
  assert.deepEqual(calls, [['level', 0, 0]]);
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
    'touch', 'snap', 'place', 'touch', 'snap', 'word',
    'touch', 'snap', 'combo', 'complete', 'button', 'reward',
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
  assert.deepEqual(calls, [['level', 0, 0]]);
  assert.equal(presenter.board.tileAt(4).letter, 'A');
});
