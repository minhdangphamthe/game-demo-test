const assert = require('node:assert/strict');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');

const { chromium } = require('playwright');

const route = [
  [2.02, 'press', 4], [2.93, 'move', [4, 1, 0.46]], [3.47, 'move', 3],
  [4.20, 'move', 4], [4.39, 'move', [4, 7, 0.48]], [4.55, 'move', 4],
  [4.91, 'move', [4, 1, 0.48]], [5.19, 'move', 4], [5.47, 'move', 7],
  [6.54, 'move', 4], [7.05, 'move', 1], [7.44, 'release'],
  [8.75, 'press', 5], [8.98, 'move', 3], [10.45, 'move', 4], [10.85, 'move', 5], [11.02, 'release'],
  [11.43, 'press', 8], [11.56, 'move', 7], [13.07, 'move', 4], [13.28, 'move', 1],
  [13.48, 'move', 0], [14.22, 'release'],
  [15.94, 'press', 5], [16.15, 'move', 4], [16.38, 'move', 7], [16.68, 'release'],
  [17.43, 'press', 0], [17.60, 'move', 2], [17.88, 'move', 8], [18.38, 'release'],
  [23.47, 'continue'],
  [25.93, 'press', 4], [26.08, 'move', [4, 5, 0.49]], [26.23, 'move', 5], [26.68, 'release'],
  [27.78, 'press', 7], [28.06, 'move', 1], [28.72, 'move', 7], [29.17, 'release'],
  [30.44, 'press', 6], [30.60, 'move', 3], [30.94, 'move', 4], [31.47, 'release'],
  [32.66, 'press', 7], [32.74, 'move', 6], [32.88, 'move', 3], [33.32, 'release'],
  [36.83, 'continue'],
];

async function screenPoints(page) {
  return page.evaluate(() => {
    const { cc, document } = window;
    const canvas = cc.director.getScene().getChildByName('Game');
    const { view } = canvas.getComponent('puzzle-game');
    const board = view.board;
    const viewCanvas = document.querySelector('canvas');
    const rect = viewCanvas.getBoundingClientRect();
    const viewport = cc.view.getViewportRect();
    const project = (point) => ({
      x: rect.left + (viewport.x + point.x * cc.view.getScaleX()) * rect.width / viewCanvas.width,
      y: rect.bottom - (viewport.y + point.y * cc.view.getScaleY()) * rect.height / viewCanvas.height,
    });
    return {
      cells: Array.from({ length: board.rows * board.columns }, (_, index) =>
        project(board.root.convertToWorldSpaceAR(board.positionFor(index)))),
      button: project(view.completion.button.convertToWorldSpaceAR(cc.v2())),
    };
  });
}

function screenPoint(points, target) {
  if (target === 'continue') {
    return points.button;
  }
  if (!Array.isArray(target)) {
    return points.cells[target];
  }
  const [from, to, amount] = target;
  const start = points.cells[from];
  const end = points.cells[to];
  return { x: start.x + (end.x - start.x) * amount, y: start.y + (end.y - start.y) * amount };
}

async function enter(page, touch, points, action, cell) {
  if (touch) {
    const type = {
      release: 'touchEnd', press: 'touchStart', move: 'touchMove', continue: 'touchStart',
    }[action];
    const point = action === 'release' ? null : screenPoint(points, action === 'continue' ? 'continue' : cell);
    await touch.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
    if (action === 'continue') {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    return;
  }
  if (action === 'release') {
    await page.mouse.up();
    return;
  }
  const { x, y } = screenPoint(points, action === 'continue' ? 'continue' : cell);
  await page.mouse.move(x, y);
  if (action === 'press') {
    await page.mouse.down();
  } else if (action === 'continue') {
    await page.mouse.click(x, y);
  }
}

async function startCapture(page, checkpoints, lead) {
  await page.evaluate(({ times, delay }) => {
    const start = performance.now() + delay;
    const canvas = window.document.querySelector('canvas');
    const frames = times.map(() => []);
    const last = times[times.length - 1];
    const event = window.cc.Director.EVENT_AFTER_DRAW;
    const capturePng = () => new Promise((resolve, reject) => {
      canvas.toBlob((image) => {
        if (!image) {
          reject(new Error('No PNG returned from the game canvas'));
          return;
        }
        const reader = new window.FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(image);
      }, 'image/png');
    });
    window.videoCapture = new Promise((resolve) => {
      const draw = () => {
        const elapsed = (performance.now() - start) / 1000;
        let image;
        times.forEach((time, index) => {
          const samples = frames[index];
          const prior = samples[samples.length - 1];
          if (elapsed >= 0 && Math.abs(elapsed - time) <= 0.15 && (!prior || elapsed - prior.seconds >= 0.039)) {
            image = image || capturePng();
            samples.push({ seconds: elapsed, image });
          }
        });
        if (elapsed > last + 0.17) {
          window.cc.director.off(event, draw);
          resolve(Promise.all(frames.map((samples) => Promise.all(
            samples.map(async ({ seconds, image }) => ({ seconds, data: await image })),
          ))));
        }
      };
      window.cc.director.on(event, draw);
    });
  }, { times: checkpoints, delay: lead });
}

async function saveCaptures(page, frames, output) {
  const samples = await page.evaluate(() => window.videoCapture);
  mkdirSync(output, { recursive: true });
  const index = frames.map((reference, checkpoint) => {
    assert.ok(samples[checkpoint].length, 'No capture for ' + reference.file);
    const dir = join(output, reference.file.slice(0, -4));
    mkdirSync(dir, { recursive: true });
    return samples[checkpoint].map(({ seconds, data }, i) => {
      const file = 'sample-' + (i + 1) + '.png';
      writeFileSync(join(dir, file), data, 'base64');
      return { file, replaySeconds: seconds };
    });
  });
  writeFileSync(join(output, 'samples.json'), JSON.stringify(index, null, 2) + '\n');
}

async function getState(page) {
  return page.evaluate(() => {
    const { presenter } = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    return {
      phase: presenter.phase, level: presenter.levelIndex, score: presenter.score,
      solved: presenter.board.solvedWords.map(({ text }) => text),
    };
  });
}

async function finishMusic(page, touch, points) {
  for (const [from, to, solved] of [[4, 1, 'POP'], [7, 4, 'RAP']]) {
    await enter(page, touch, points, 'press', from);
    await enter(page, touch, points, 'move', to);
    await enter(page, touch, points, 'release');
    await page.waitForFunction((word) => {
      const { presenter } = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      return presenter.phase !== 'resolving' && presenter.board.solvedWords.some(({ text }) => text === word);
    }, solved);
  }
  await page.waitForFunction(() => {
    const { presenter } = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    return presenter.phase === 'complete' && presenter.score === 450;
  });
}

async function run() {
  const demo = 'basic';
  const output = process.env.GAME_SCREENSHOTS;
  const url = process.argv[2] || 'http://127.0.0.1:7456/';
  const isTouch = process.env.GAME_TOUCH === '1';
  const manifest = JSON.parse(readFileSync(join(__dirname, '../docs/screenshots/video/manifest.json'), 'utf8'));
  const { width, height, frames } = manifest;
  const args = process.env.CHROMIUM_SOFTWARE_GL
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args });
  try {
    const viewport = isTouch && !output ? { width: 320, height: 568 } : { width, height };
    const page = await browser.newPage({ viewport, isMobile: isTouch, hasTouch: isTouch });
    const touch = isTouch ? await page.context().newCDPSession(page) : null;
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);
    await page.waitForFunction((mode) => {
      const game = window.cc?.director?.getScene()?.getChildByName('Game')?.getComponent('puzzle-game');
      if (game?.presenter.phase !== 'playing') {
        return false;
      }
      const { frames } = game.view.ui;
      return frames.has(mode === 'basic' ? 'galaxy' : 'ice') && (mode !== 'blocks' || frames.has('block-pairV-0'));
    }, demo);

    const points = await screenPoints(page);
    const lead = 500;
    if (output) {
      await startCapture(page, frames.map((frame) => frame.ptsSeconds), lead);
    }
    const start = performance.now() + lead;
    for (const [seconds, action, target] of route) {
      await wait(Math.max(0, start + seconds * 1000 - performance.now()));
      await enter(page, touch, points, action, target);
    }
    if (output) {
      await saveCaptures(page, frames, output);
    }
    const checkpoint = await getState(page);
    assert.deepEqual(checkpoint, { phase: 'playing', level: 2, score: 440, solved: [] });
    await finishMusic(page, touch, points);
    assert.deepEqual(errors, []);
    const final = await getState(page);
    const engine = await page.evaluate(() => window.cc.ENGINE_VERSION);
    assert.equal(engine, '2.4.15');
    const proof = { engine, input: isTouch ? 'touch' : 'mouse', viewport, checkpoint, final };
    console.log(demo, JSON.stringify(proof));
    if (output) {
      writeFileSync(join(output, 'completion.json'), JSON.stringify(proof, null, 2) + '\n');
    }
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
