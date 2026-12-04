const test = require('node:test');
const assert = require('node:assert/strict');
const { getUpdatedLevels } = require('../assets/puzzle/level-update');
const PuzzlePresenter = require('../assets/puzzle/puzzle-presenter');
const config = { ...require('../assets/puzzle/puzzle-config'), levels: require('./fixtures/levels') };

function catalog() {
  return { version: config.levelVersion + 1, levels: structuredClone(config.levels) };
}

test('a level catalog accepts a newer version and rejects an old or malformed version', () => {
  const update = catalog();
  assert.equal(getUpdatedLevels(update, config), update.levels);
  assert.equal(getUpdatedLevels({ ...update, version: config.levelVersion }, config), null);
  update.levels[1].words[0].anchor = [0, 9];
  assert.equal(getUpdatedLevels(update, config), null);
});

test('a catalog cannot require more copies of a letter than its board contains', () => {
  const update = catalog();
  const word = update.levels[1].words[0];
  word.text = word.text[0] + 'ZZ';
  assert.equal(getUpdatedLevels(update, config), null);
  word.text = word.text[0].repeat(8);
  assert.equal(getUpdatedLevels(update, config), null);
});

test('catalog updates preserve the active board and apply to future levels', () => {
  const stages = [];
  const preloaded = [];
  const presenter = new PuzzlePresenter(config, {
    showLevel: (level) => stages.push(level.topic),
    preloadLevel: (level) => preloaded.push(level?.topic),
  }, () => {});
  const board = presenter.board;
  const update = catalog();
  update.levels[0].topic = 'FARM';
  update.levels[1].topic = 'WEATHER';
  presenter.updateLevels(getUpdatedLevels(update, config));

  assert.equal(presenter.board, board);
  assert.equal(presenter.levels[0].topic, 'PETS');
  assert.equal(presenter.score, 0);
  assert.equal(preloaded.at(-1), 'WEATHER');
  presenter.phase = 'complete';
  presenter.advance();
  assert.deepEqual(stages, ['PETS', 'WEATHER']);
  assert.equal(presenter.score, config.reward);
});

test('an older response cannot replace an already-applied catalog', () => {
  const presenter = new PuzzlePresenter(config, { showLevel: () => {} }, () => {});
  const newest = catalog();
  newest.version += 1;
  newest.levels[1].topic = 'WEATHER';
  const delayed = catalog();
  delayed.levels[1].topic = 'PLANTS';

  assert.equal(presenter.updateLevels(getUpdatedLevels(newest, config), newest.version), true);
  assert.equal(presenter.updateLevels(getUpdatedLevels(delayed, config), delayed.version), false);
  assert.equal(presenter.updateLevels(getUpdatedLevels(newest, config), newest.version), false);
  assert.equal(presenter.levels[1].topic, 'WEATHER');
  assert.equal(presenter.levelVersion, newest.version);
});

test('a catalog arriving after the final reward cannot reopen the game', () => {
  const presenter = new PuzzlePresenter(config, { showLevel: () => {} }, () => {});
  presenter.loadLevel(config.levels.length - 1);
  presenter.phase = 'rewarding';
  const update = catalog();
  update.levels.push(update.levels[0]);

  presenter.updateLevels(getUpdatedLevels(update, config));
  assert.equal(presenter.hasNextLevel, false);
});

test('catalog rejects disconnected blocks, overlapping groups and group pins', () => {
  const update = catalog();
  const coast = update.levels.at(-1);
  coast.blocks[0].cells = [[2, 3], [3, 4]];
  assert.equal(getUpdatedLevels(update, config), null);
  coast.blocks[0].cells = [[3, 3], [3, 4]];
  assert.equal(getUpdatedLevels(update, config), null);
  coast.blocks[0].cells = [[3, 0], [4, 0]];
  assert.equal(getUpdatedLevels(update, config), null);
});
