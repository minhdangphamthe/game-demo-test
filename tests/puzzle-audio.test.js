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
    resources: { get: () => null, load: (asset, type, finish) => downloads.push({ asset, finish }) },
    AudioClip: class {},
    audioEngine: {
      play: (clip, loop) => { plays.push({ clip, loop }); return plays.length; },
      setFinishCallback: () => {},
      stop: (id) => stopped.push(id),
    },
  };
  const sound = (asset) => ({ asset, volume: 0.3 });
  const audio = new PuzzleAudio({ word: sound('word'), repeat: sound('word'), button: sound('button') }, sound('music'));
  assert.deepEqual(downloads, []);

  audio.startMusic();
  audio.startMusic();
  audio.play('word');
  audio.play('repeat');
  assert.deepEqual(downloads.map(({ asset }) => asset), ['music', 'word']);
  downloads[0].finish(null, 'music-clip');
  downloads[1].finish(null, 'word-clip');
  await new Promise(setImmediate);
  assert.deepEqual(plays, [
    { clip: 'music-clip', loop: true }, { clip: 'word-clip', loop: false }, { clip: 'word-clip', loop: false },
  ]);

  audio.play('button');
  audio.dispose();
  downloads[2].finish(null, 'button-clip');
  await new Promise(setImmediate);
  assert.equal(plays.length, 3);
  assert.deepEqual(stopped, [1, 2, 3]);
});


test('mute stops an active effect and drops cues waiting for a clip', async (t) => {
  const previous = global.cc;
  t.after(() => { global.cc = previous; });
  const pending = new Map();
  const cached = new Map();
  const effects = [];
  const stopped = [];
  global.cc = {
    resources: {
      get: (asset) => cached.get(asset),
      load: (asset, type, finish) => pending.set(asset, (error, clip) => {
        if (!error) {
          cached.set(asset, clip);
        }
        finish(error, clip);
      }),
    },
    AudioClip: class {},
    audioEngine: {
      play: (clip) => { effects.push(clip); return effects.length; },
      setFinishCallback: () => {},
      stop: (id) => stopped.push(id),
    },
  };
  const audio = new PuzzleAudio({ snap: { asset: 'snap' }, fly: { asset: 'fly' } }, null);
  audio.play('snap');
  pending.get('snap')(null, 'snap');
  await new Promise(setImmediate);
  audio.play('fly');
  audio.toggle();
  audio.toggle();
  pending.get('fly')(null, 'fly');
  await new Promise(setImmediate);
  assert.deepEqual(effects, ['snap']);
  assert.deepEqual(stopped, [1]);
  audio.play('fly');
  await new Promise(setImmediate);
  assert.deepEqual(effects, ['snap', 'fly']);
});
