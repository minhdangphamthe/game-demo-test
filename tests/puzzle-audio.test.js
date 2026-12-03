const test = require('node:test');
const assert = require('node:assert/strict');
const PuzzleAudio = require('../assets/puzzle/puzzle-audio');

test('loads only requested clips, shares pending downloads, and ignores late results after disposal', async (t) => {
  const previous = global.cc;
  t.after(() => { global.cc = previous; });
  const downloads = [];
  const plays = [];
  const stopped = [];
  global.cc = {
    resources: { load: (asset, type, finish) => downloads.push({ asset, finish }) },
    AudioClip: class {},
    audioEngine: {
      play: (clip, loop) => { plays.push({ clip, loop }); return plays.length; },
      setFinishCallback: () => {},
      stop: (id) => stopped.push(id),
    },
  };
  const sound = (asset) => ({ asset, volume: 0.3 });
  const audio = new PuzzleAudio({ word: sound('word'), button: sound('button') }, sound('music'));
  assert.deepEqual(downloads, []);

  audio.startMusic();
  audio.startMusic();
  audio.play('word');
  assert.deepEqual(downloads.map(({ asset }) => asset), ['music', 'word']);
  downloads[0].finish(null, 'music-clip');
  downloads[1].finish(null, 'word-clip');
  await new Promise(setImmediate);
  assert.deepEqual(plays, [{ clip: 'music-clip', loop: true }, { clip: 'word-clip', loop: false }]);

  audio.play('button');
  audio.dispose();
  downloads[2].finish(null, 'button-clip');
  await new Promise(setImmediate);
  assert.equal(plays.length, 2);
  assert.deepEqual(stopped, [1, 2]);
});
