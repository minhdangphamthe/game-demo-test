const { chromium } = require('../.worktrees/basic/node_modules/playwright');
const { mkdirSync, writeFileSync } = require('node:fs');
const { resolve, join } = require('node:path');
const assert = require('node:assert/strict');

const sizes = [
  [240, 426], [320, 480], [320, 568], [390, 844], [360, 900], [768, 1024], [480, 480],
  [320, 240], [568, 320], [844, 390], [1024, 768], [1280, 720], [1600, 450],
];
const pictures = new Set(['240x426', '568x320']);
const demos = process.argv[4] ? [process.argv[4]] : ['basic', 'freeze', 'blocks'];
const base = (process.argv[2] || 'http://127.0.0.1:8180').replace(/\/$/, '');
const output = resolve(process.argv[3] || 'responsive-results');
const game = '(window.cc?.director?.getScene()?.getChildByName("Game")?.getComponent("puzzle-game"))';

async function updateViewport(page, width, height) {
  await page.setViewportSize({ width, height });
  const wait = () => page.waitForFunction(([w, h]) => {
    const frame = window.cc.view.getFrameSize();
    return Math.abs(frame.width - w) <= 1 && Math.abs(frame.height - h) <= 1;
  }, [width, height], { timeout: 12000 });
  try {
    await wait();
  } catch {
    await page.setViewportSize({ width: width + 1, height });
    await page.setViewportSize({ width, height });
    await wait();
  }
  await page.evaluate(() => new Promise((resolve) =>
    window.requestAnimationFrame(() => window.requestAnimationFrame(resolve))));
}

async function snapshot(page, mode) {
  return page.evaluate((mode) => {
    const { cc, document } = window;
    const { view, presenter } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const canvas = document.querySelector('canvas');
    const rect = canvas.getBoundingClientRect();
    const viewport = cc.view.getViewportRect();
    const project = ({ x, y }) => ({
      x: rect.left + (viewport.x + x * cc.view.getScaleX()) * rect.width / canvas.width,
      y: rect.bottom - (viewport.y + y * cc.view.getScaleY()) * rect.height / canvas.height,
    });
    const box = ({ xMin, yMin, xMax, yMax }) => {
      const topLeft = project({ x: xMin, y: yMax });
      const bottomRight = project({ x: xMax, y: yMin });
      return [topLeft.x, topLeft.y, bottomRight.x, bottomRight.y].map((n) => Math.round(n * 100) / 100);
    };
    const bounds = (node) => box(node.getBoundingBoxToWorld());
    const rectBounds = (node) => {
      const a = node.convertToWorldSpaceAR(cc.v2(-node.anchorX * node.width, -node.anchorY * node.height));
      const b = node.convertToWorldSpaceAR(cc.v2((1 - node.anchorX) * node.width, (1 - node.anchorY) * node.height));
      return box({ xMin: a.x, yMin: a.y, xMax: b.x, yMax: b.y });
    };
    const elements = {};
    const named = (name, node) => {
      if (node.activeInHierarchy) elements[name] = bounds(node);
    };
    named('score', view.scoreBadge);
    if (mode === 'play') {
      named('settings', view.settings);
      named('reset', view.reset);
      named('stage', view.stageBadge);
      named('tray', view.tray);
      named('board', view.board.root);
    } else {
      named('title', view.completion.title);
      const card = view.completion.card;
      const body = rectBounds(card);
      const header = rectBounds(card.getChildByName('Reward heading'));
      elements.reward = body.map((edge, index) => index < 2
        ? Math.min(edge, header[index]) : Math.max(edge, header[index]));
      named('continue', view.completion.button);
    }
    const shade = mode !== 'play' && view.layout.coverViewport ? bounds(view.completion.shade) : null;
    const point = (index) => project(view.board.root.convertToWorldSpaceAR(view.board.positionFor(index)));
    return {
      mode, stage: presenter.levelIndex, engine: cc.ENGINE_VERSION,
      width: window.innerWidth, height: window.innerHeight,
      elements,
      shade,
      scoreContents: [bounds(view.scoreBadge.getChildByName('Score icon')), bounds(view.score.node)],
      point: [0, 1, 4, 6, 10, 21, 27].map(point),
    };
  }, mode);
}

function examine(row) {
  const elements = Object.entries(row.elements);
  const findings = [];
  let gap = Infinity;
  for (let i = 0; i < elements.length; i += 1) {
    const [name, [left, top, right, bottom]] = elements[i];
    if (Math.min(left, top, row.width - right, row.height - bottom) < -1) findings.push('overflow ' + name);
    for (const [other, [l, t, r, b]] of elements.slice(i + 1)) {
      const dx = Math.max(l - right, left - r);
      const dy = Math.max(t - bottom, top - b);
      const distance = Math.max(dx, dy);
      gap = Math.min(gap, distance);
      if (distance < -1) findings.push('overlap ' + name + ' / ' + other);
      else if (distance < 1) findings.push('no gap ' + name + ' / ' + other);
    }
  }
  if (elements.length < (row.mode === 'play' ? 6 : 3)) findings.push('missing visible UI');
  if (row.shade) {
    const [left, top, right, bottom] = row.shade;
    if (left > 1 || top > 1 || right < row.width - 1 || bottom < row.height - 1) {
      findings.push('completion shade leaves exposed viewport edges');
    }
  }
  const { settings, reset } = row.elements;
  if (settings && reset && reset[0] - settings[2] < 3.98) {
    findings.push('settings and reset less than 4px apart');
  }
  const [icon, text] = row.scoreContents;
  if (Math.max(text[0] - icon[2], icon[0] - text[2], text[1] - icon[3], icon[1] - text[3]) < -1) {
    findings.push('score icon overlaps score text');
  }
  return { ...row, minimumGap: Number(gap.toFixed(2)), findings };
}

async function rotationDrag(page, context, demo) {
  const pair = { basic: [4, 1], freeze: [6, 10], blocks: [27, 21] }[demo];
  const indexes = [0, 1, 4, 6, 10, 21, 27];
  const session = await context.newCDPSession(page);
  const send = (type, point) => session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  await page.evaluate(game + '.presenter.loadLevel(0)');
  await updateViewport(page, 320, 568);
  let current = await snapshot(page, 'play');
  await send('touchStart', current.point[indexes.indexOf(pair[0])]);
  await page.waitForFunction(game + '.presenter.pointerId !== null');
  await send('touchMove', current.point[indexes.indexOf(pair[1])]);
  assert.equal(await page.evaluate(game + '.presenter.board.drag.index'), pair[1]);
  await updateViewport(page, 568, 320);
  await page.waitForFunction(game + '.presenter.pointerId === null');
  assert.ok(await page.evaluate(([source, target]) => {
    const board = window.cc.director.getScene().getChildByName('Game')
      .getComponent('puzzle-game').presenter.board;
    return board.tileAt(source)?.id === source && !board.tileAt(target) && !board.drag;
  }, pair));
  await send('touchCancel');
  current = await snapshot(page, 'play');
  await send('touchStart', current.point[indexes.indexOf(pair[0])]);
  await send('touchMove', current.point[indexes.indexOf(pair[1])]);
  const dragged = await page.evaluate(game + '.presenter.board.drag.index');
  await send('touchCancel');
  await page.waitForFunction(game + '.presenter.pointerId === null');
  assert.equal(dragged, pair[1]);
  return { cancelledOnRotation: true, acceptedLandscapeDestination: dragged };
}

async function audit(browser, demo) {
  const folder = join(output, demo);
  mkdirSync(folder, { recursive: true });
  const evidence = { demo, rows: [], errors: [] };
  const save = () => writeFileSync(join(folder, 'audit.json'), JSON.stringify(evidence, null, 2) + '\n');
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    page.on('pageerror', (error) => evidence.errors.push(error.message));
    await page.goto(base + '/' + demo + '/', { waitUntil: 'commit', timeout: 45000 });
    await page.waitForFunction(game + '?.presenter?.phase === "playing"', undefined, { timeout: 75000 });
    if (demo !== 'basic') {
      const skin = demo === 'blocks' ? 'block-pairV-0' : 'ice';
      await page.waitForFunction(game + '.view.ui.frames.has(' + JSON.stringify(skin) + ')');
    }
    const levels = await page.evaluate(game + '.presenter.levels.length');
    evidence.expectedRows = sizes.length * (levels + 2);
    for (const [width, height] of sizes) {
      try {
        await updateViewport(page, width, height);
      } catch (error) {
        evidence.errors.push('Play viewport ' + width + 'x' + height + ': ' + error.message);
        continue;
      }
      for (let level = 0; level < levels; level += 1) {
        await page.evaluate(game + '.presenter.loadLevel(' + level + ')');
        await page.evaluate(() => new Promise((resolve) => window.requestAnimationFrame(resolve)));
        const row = examine(await snapshot(page, 'play'));
        evidence.rows.push(row);
        save();
        if (!level && pictures.has(width + 'x' + height)) {
          await page.screenshot({ path: join(folder, 'play-' + width + 'x' + height + '.png') });
        }
      }
    }
    try { evidence.rotation = await rotationDrag(page, context, demo); }
    catch (error) { evidence.errors.push('Rotate during drag: ' + error.message); }
    for (const level of [0, levels - 1]) {
      await page.evaluate(game + '.presenter.loadLevel(' + level + ')');
      await page.evaluate(game + '.presenter.showCompletion()');
      await page.waitForFunction(game + '.presenter.phase === "complete"');
      for (const [width, height] of sizes) {
        try {
          await updateViewport(page, width, height);
          const duration = await page.evaluate(game + ".view.motion.rewardPulseSeconds");
          const mode = level === 0 ? 'reward' : 'final';
          const stable = examine(await snapshot(page, mode));
          await page.evaluate(game + ".view.showFeedback('reward')");
          await page.waitForTimeout(Math.round(duration * 380));
          const pulsing = examine(await snapshot(page, mode));
          const findings = [...new Set([...stable.findings, ...pulsing.findings])];
          evidence.rows.push({ ...stable, pulse: pulsing.elements,
            minimumGap: Math.min(stable.minimumGap, pulsing.minimumGap), findings });
          save();
          if (pictures.has(width + 'x' + height)) {
            await page.screenshot({ path: join(folder, mode + '-' + width + 'x' + height + '.png') });
          }
        } catch (error) {
          evidence.errors.push('Reward viewport ' + width + 'x' + height + ', level ' + level + ': ' + error.message);
        }
      }
    }
  } catch (error) {
    evidence.errors.push(error.message);
  } finally {
    const flagged = evidence.rows.filter((row) => row.findings.length).length;
    evidence.passed = !flagged && !evidence.errors.length && evidence.rows.length === evidence.expectedRows;
    save();
    console.log(demo, evidence.rows.length, 'layouts', flagged,
      'flagged', JSON.stringify(evidence.errors));
    await context.close();
  }
  return evidence.passed;
}

(async () => {
  const args = ['--no-proxy-server', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args });
  try {
    for (const demo of demos) {
      if (!(await audit(browser, demo))) process.exitCode = 1;
    }
  }
  finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
