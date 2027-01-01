const assert = require('node:assert/strict');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const { chromium } = require('playwright');

const route = [
  [3.44, 'press', 27], [3.62, 'move', 15], [4.09, 'move', 14], [4.51, 'release'],
  [4.69, 'press', 25], [4.87, 'move', 19], [5.16, 'move', 20], [5.62, 'release'],
  [6.09, 'press', 22], [6.24, 'move', 21], [6.72, 'move', 27], [7.02, 'release'],
  [7.14, 'press', 23], [7.73, 'move', 21], [8.48, 'release'],
  [10.78, 'press', 27], [10.88, 'move', 15], [11.01, 'move', 13],
  [11.34, 'move', 12], [11.53, 'release'],
  [12.17, 'press', 26], [12.33, 'move', 14], [12.94, 'move', 15],
  [13.26, 'move', 16], [14.24, 'release'],
  [15.61, 'press', 3], [15.98, 'move', 21], [16.54, 'move', 27],
  [17.31, 'move', 3], [17.92, 'release'],
  [18.91, 'press', 3], [19.18, 'move', 27], [19.62, 'move', 15],
  [20.06, 'move', 17], [20.25, 'release'],
  [21.35, 'press', 2], [21.55, 'move', 3], [22.27, 'move', 9], [22.58, 'release'],
  [23.19, 'press', 12], [23.59, 'move', 14], [23.99, 'release'],
  [24.66, 'press', 17], [25.01, 'move', 15], [26.84, 'move', 21],
  [28.54, 'move', 20], [29.28, 'release'],
  [29.72, 'press', 9], [29.93, 'move', 27], [30.64, 'release'],
];

async function screenPoints(page) {
  return page.evaluate(() => {
    const { cc, document } = window;
    const { view } = cc.director.getScene().getComponentInChildren('puzzle-game');
    const board = view.board;
    const viewCanvas = document.querySelector('canvas');
    const rect = viewCanvas.getBoundingClientRect();
    const activeCamera = cc.director.getScene().getComponentsInChildren(cc.Camera)
      .find((camera) => camera.enabledInHierarchy && camera.visibility & board.root.layer);
    if (!activeCamera) throw new Error('UI camera missing');
    const project = (point) => {
      const pixel = activeCamera.worldToScreen(point);
      return { x: rect.left + pixel.x * rect.width / viewCanvas.width,
        y: rect.bottom - pixel.y * rect.height / viewCanvas.height };
    };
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
  await page.evaluate(({ times, delay, nearest }) => {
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
          const distance = Math.abs(elapsed - time);
          const take = nearest
            ? !prior || distance < Math.abs(prior.seconds - time)
            : !prior || elapsed - prior.seconds >= 0.039;
          if (elapsed >= 0 && distance <= 0.15 && take) {
            image = image || capturePng();
            if (nearest) {
              samples.length = 0;
            }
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
  }, { times: checkpoints, delay: lead, nearest: process.env.GAME_NEAREST_FRAME === '1' });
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
    const { presenter } = window.cc.director.getScene().getComponentInChildren('puzzle-game');
    return {
      phase: presenter.phase, level: presenter.levelIndex, score: presenter.score,
      solved: presenter.board.solvedWords.map(({ text }) => text),
    };
  });
}

async function checkLayout(page, viewport) {
  await page.waitForFunction(({ width, height }) => {
    const f = document.querySelector("canvas").getBoundingClientRect();
    return Math.abs(f.width - width) < 2 && Math.abs(f.height - height) < 2;
  }, viewport);
  await page.evaluate(() => new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve))));
  const boxes = await page.evaluate(() => {
    const { cc, document } = window;
    const { view } = cc.director.getScene().getComponentInChildren('puzzle-game');
    const canvas = document.querySelector('canvas');
    const screen = canvas.getBoundingClientRect();
    const activeCamera = cc.director.getScene().getComponentsInChildren(cc.Camera)
      .find((camera) => camera.enabledInHierarchy && camera.visibility & view.board.root.layer);
    const project = (px, py) => activeCamera.worldToScreen(cc.v3(px, py, 0));
    const x = (value) => screen.left + project(value, 0).x * screen.width / canvas.width;
    const y = (value) => screen.bottom - project(0, value).y * screen.height / canvas.height;
    const toBox = ({ xMin, xMax, yMin, yMax }) => [x(xMin), y(yMax), x(xMax), y(yMin)].map(Math.round);
    const { board } = view;
    const lower = board.root.convertToWorldSpaceAR(cc.v2(-board.width / 2, -board.height / 2));
    const upper = board.root.convertToWorldSpaceAR(cc.v2(board.width / 2, board.height / 2));
    return {
      settings: toBox(view.settings.getBoundingBoxToWorld()),
      reset: toBox(view.reset.getBoundingBoxToWorld()),
      level: toBox(view.stageBadge.getBoundingBoxToWorld()),
      score: toBox(view.scoreBadge.getBoundingBoxToWorld()),
      tray: toBox(view.tray.getBoundingBoxToWorld()),
      board: toBox({ xMin: lower.x, xMax: upper.x, yMin: lower.y, yMax: upper.y }),
    };
  });
  for (const [name, [left, top, right, bottom]] of Object.entries(boxes)) {
    assert.ok(left >= -2 && top >= -2 && right <= viewport.width + 2 && bottom <= viewport.height + 2,
      name + ' outside viewport ' + JSON.stringify(boxes[name]));
  }
  assert.ok(Math.max(boxes.settings[3], boxes.reset[3], boxes.level[3], boxes.score[3]) < boxes.tray[1]);
  assert.ok(boxes.tray[3] < boxes.board[1]);
  return { viewport, boxes };
}

async function observeSequences(page) {
  await page.evaluate(() => {
    const { cc } = window;
    const history = window.sequenceEvidence = {};
    cc.director.on(cc.Director.EVENT_AFTER_DRAW, () => {
      const game = cc.director.getScene().getComponentInChildren('puzzle-game');
      if (!game) {
        return;
      }
      const level = game.presenter.levelIndex;
      const entry = history[level] || (history[level] = {});
      const { completion } = game.view;
      if (game.view.game.active && game.view.game.opacity < 255) {
        entry.transition = true;
      }
      if (!completion.root.active) {
        return;
      }
      const { button, card, sparks, title } = completion;
      const display = game.view.daylight ? title.getChildByName('Completion title') : card.getChildByName('Reward label');
      const glyphs = display.getComponentsInChildren(cc.Label);
      entry.displayFont = game.displayFont !== game.font && glyphs.length > 1 &&
        glyphs.every(({ font }) => font === game.displayFont);
      entry.curvedTitle = glyphs.some(({ node }) => node.angle > 0) && glyphs.some(({ node }) => node.angle < 0);
      entry.sparkLayer = [title, card, button].every((node) => node.getSiblingIndex() < sparks.getSiblingIndex());
      const now = performance.now();
      if (entry.title === undefined && completion.title.opacity > 0) {
        entry.title = now;
      }
      if (entry.sparks === undefined && completion.sparks.children.some((spark) =>
        spark.opacity > 0 && spark.y + spark.height / 2 > -completion.shade.height / 2)) {
        entry.sparks = now;
      }
      if (entry.reward === undefined && completion.card.opacity > 0) {
        entry.reward = now;
      }
    });
  });
}

async function clearMoves(page, touch, moves) {
  const points = await screenPoints(page);
  for (const [[from, ...targets], word] of moves) {
    await enter(page, touch, points, 'press', from);
    for (const target of targets) {
      await enter(page, touch, points, 'move', target);
    }
    await enter(page, touch, points, 'release');
    if (word) {
      await page.waitForFunction((text) => {
        const { presenter } = window.cc.director.getScene().getComponentInChildren('puzzle-game');
        return presenter.phase !== 'resolving' && presenter.board.solvedWords.some((item) => item.text === text);
      }, word);
    }
  }
}

async function waitForBoard(page, level, score, phase) {
  await page.waitForFunction(([index, total, expected]) => {
    const { presenter } = window.cc.director.getScene().getComponentInChildren('puzzle-game');
    return presenter.levelIndex === index && presenter.score === total && presenter.phase === expected;
  }, [level, score, phase], { timeout: 10000 });
}

async function run() {
  const demo = 'blocks';
  const output = process.env.GAME_SCREENSHOTS;
  const url = process.argv[2] || 'http://127.0.0.1:7456/';
  const isTouch = process.env.GAME_TOUCH === '1';
  const source = process.env.GAME_REFERENCE_MANIFEST || join(__dirname, '../docs/screenshots/video/manifest.json');
  const manifest = JSON.parse(readFileSync(source, 'utf8'));
  const { width, height, frames } = manifest;
  const args = process.env.CHROMIUM_SOFTWARE_GL
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args });
  try {
    const viewport = isTouch && !output ? { width: 320, height: 568 } : { width, height };
    const page = await browser.newPage({ viewport, isMobile: isTouch, hasTouch: isTouch });
    const touch = isTouch ? await page.context().newCDPSession(page) : null;
    const errors = [];
    page.on('pageerror', (error) => { errors.push(error.message); console.error(error.stack); });
    page.on('console', (message) => { if (message.type() === 'error') console.error(message.text()); });
    page.on('response', (response) => { if (response.status() >= 400) console.error(response.status(), response.url()); });
    await page.addInitScript(() => { let seed = 8317; Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); });
    if (output) {
      await page.clock.install();
    }
    await page.goto(url, { waitUntil: 'commit', timeout: 60000 });
    await page.waitForFunction((mode) => {
      const game = window.cc?.director?.getScene()?.getComponentInChildren('puzzle-game');
      if (game?.presenter?.phase !== 'playing') {
        return false;
      }
      const { frames } = game.view.ui;
      return frames.has(mode === 'basic' ? 'galaxy' : 'ice') && (mode !== 'blocks' || frames.has('block-pairV-0'));
    }, demo, { timeout: 75000 });

    const layouts = [await checkLayout(page, viewport)];
    if (!output) {
      const desktop = { width: 1280, height: 720 };
      await page.setViewportSize(desktop);
      layouts.push(await checkLayout(page, desktop));
      await page.setViewportSize(viewport);
      await checkLayout(page, viewport);
    }
    await observeSequences(page);
    const points = await screenPoints(page);
    const lead = 500;
    let replayTime = -lead;
    const advanceReplay = async (seconds) => {
      const nextTime = Math.round(seconds * 1000);
      if (nextTime > replayTime) {
        await page.clock.runFor(nextTime - replayTime);
        replayTime = nextTime;
      }
    };
    if (output) {
      await page.clock.pauseAt(Date.now() + 60000);
      await startCapture(page, frames.map((frame) => frame.ptsSeconds), lead);
    }
    for (const [seconds, action, target] of route) {
      if (output) {
        await advanceReplay(seconds);
      } else if (action === 'press' || action === 'continue') {
        const phase = action === 'press' ? 'playing' : 'complete';
        await page.waitForFunction((expected) => window.cc.director.getScene().getComponentInChildren('puzzle-game').presenter.phase === expected, phase).catch(async (error) => {
    console.error({ seconds, action, target, expected: phase, state: await getState(page) });
    throw error;
  });
      }
      await enter(page, touch, points, action, target);
    }
    if (output) {
      await advanceReplay(frames.at(-1).ptsSeconds + 0.21);
      await saveCaptures(page, frames, output);
      await page.clock.resume();
    }
    await page.waitForFunction(() => window.cc.director.getScene().getComponentInChildren('puzzle-game').presenter.phase === 'complete', undefined, { timeout: 7000 });
    const checkpoint = await getState(page);
    assert.deepEqual(checkpoint, { phase: 'complete', level: 0, score: 340, solved: ['RED', 'BLUE', 'PINK', 'BROWN'] });
    await enter(page, touch, await screenPoints(page), 'continue');
    await waitForBoard(page, 1, 350, 'playing');
    await clearMoves(page, touch, [[[6, 1], 'SEA'], [[18, 16]], [[14, 12, 17], 'WAVE'], [[20, 21, 16]], [[19, 17], 'CORAL']]);
    await waitForBoard(page, 1, 360, 'complete');
    assert.deepEqual(errors, []);
    const final = await getState(page);
    const engine = await page.evaluate(() => window.cc.ENGINE_VERSION);
    assert.equal(engine, "3.8.8");
    const sequences = await page.evaluate(() => window.sequenceEvidence);
    for (let level = 0; level < 2; level += 1) {
      const entry = sequences[level];
      assert.ok(entry?.title <= entry?.sparks && entry?.sparks < entry?.reward, JSON.stringify(sequences));
      assert.equal(entry.displayFont, true, `Display font on level ${level}`);
      assert.equal(entry.sparkLayer, true, `Spark layer on level ${level}`);
      assert.equal(entry.curvedTitle, true, `Curved title on level ${level}`);
      if (level) {
        assert.equal(entry?.transition, true);
      }
    }
    const proof = { engine, clock: output ? 'virtual' : 'realtime', input: isTouch ? 'touch' : 'mouse',
      viewport, layouts, sequences, checkpoint, final };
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
