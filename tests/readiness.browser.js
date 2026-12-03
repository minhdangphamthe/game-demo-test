const assert = require('node:assert/strict');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');
const config = require('../assets/puzzle/puzzle-config');
const PuzzleUi = require('../assets/puzzle/puzzle-ui');
const atlas = JSON.parse(readFileSync(join(__dirname, '../assets/ui/puzzle-ui.png.meta'), 'utf8'));

const url = process.argv[2] || 'http://127.0.0.1:7456/';
const viewport = { width: 390, height: 844 };
const wantedSkins = PuzzleUi.levelSkins(config.levels[0]).map((name) =>
  name === 'blocks' ? 'block-pairV-0' : name);

async function firstBoard(context) {
  await context.addInitScript((names) => {
    function observe() {
      const { cc } = window;
      const game = cc?.director?.getScene()?.getChildByName('Game')?.getComponent('puzzle-game');
      if (game?.presenter?.phase === 'playing' && names.every((name) => game.view.ui.frames.has(name))) {
        cc.director.once(cc.Director.EVENT_AFTER_DRAW, () => {
          window.boardReadyAt = performance.now();
        });
      } else {
        window.requestAnimationFrame(observe);
      }
    }
    window.requestAnimationFrame(observe);
  }, wantedSkins);
}

async function checkInput(page) {
  const point = await page.evaluate(() => {
    const { cc, document } = window;
    const game = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const index = game.presenter.board.cells.findIndex((tile) => tile && !tile.word && !tile.freeze);
    const { board } = game.view;
    const world = board.root.convertToWorldSpaceAR(board.positionFor(index));
    const canvas = document.querySelector('canvas');
    const bounds = canvas.getBoundingClientRect();
    const port = cc.view.getViewportRect();
    return {
      x: bounds.left + (port.x + world.x * cc.view.getScaleX()) * bounds.width / canvas.width,
      y: bounds.bottom - (port.y + world.y * cc.view.getScaleY()) * bounds.height / canvas.height,
    };
  });
  const touch = await page.context().newCDPSession(page);
  const music = page.waitForRequest((request) => new URL(request.url()).pathname.toLowerCase().endsWith('.mp3'));
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.waitForFunction(() => window.cc.director.getScene().getChildByName('Game')
    .getComponent('puzzle-game').presenter.pointerId !== null);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return (await music).url().split('/').at(-1);
}

async function checkLoading(browser) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  await firstBoard(context);
  const page = await context.newPage();
  let release;
  const hold = new Promise((resolve) => { release = resolve; });
  const { uuid } = atlas;
  await page.route((candidate) => candidate.pathname.includes(uuid) || candidate.pathname.endsWith('/puzzle-ui.png'),
    async (route) => {
      await hold;
      await route.continue();
    });
  try {
    await page.goto(url, { waitUntil: 'commit' });
    const progress = await page.waitForFunction(() => {
      const loader = window.cc?.director?.getScene()?.getChildByName('Game')?.getComponent('puzzle-loading');
      return loader?.logo?.node.activeInHierarchy && loader.fill.width > 0 && loader.fill.width < 208
        && Math.round(loader.fill.width / 208 * 100);
    }, undefined, { timeout: 15000 });
    if (process.env.GAME_LOADING_SCREENSHOT) {
      await page.screenshot({ path: process.env.GAME_LOADING_SCREENSHOT });
    }
    release();
    await page.waitForFunction(() => window.boardReadyAt);
    return await progress.jsonValue();
  } finally {
    release();
    await context.close();
  }
}

async function checkCatalog(page) {
  const endpoint = 'https://levels.invalid/puzzles.json';
  const levels = structuredClone(config.levels);
  levels[1].topic = 'PRACTICE';
  const version = config.levelVersion + 2;
  await page.route(endpoint, (route) => route.fulfill({
    headers: { 'access-control-allow-origin': '*' },
    json: { version, levels },
  }));
  return page.evaluate((fixture) => new Promise((resolve, reject) => {
    const { loadLevelUpdate } = window.__require('level-update');
    const config = window.__require('puzzle-config');
    const { presenter } = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const initialBoard = presenter.board;
    const initialScore = presenter.score;
    const timeout = window.setTimeout(() => reject(new Error('Level catalog callback not reached')), 8000);
    loadLevelUpdate(fixture, config, (levels, version) => {
      window.clearTimeout(timeout);
      const applied = presenter.updateLevels(levels, version);
      const stale = presenter.updateLevels(config.levels, version - 1);
      resolve({
        applied, stale, version, upcoming: presenter.levels[1].topic,
        boardPreserved: presenter.board === initialBoard, scorePreserved: presenter.score === initialScore,
      });
    });
  }), endpoint);
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: [
    '--no-proxy-server', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  ] });
  try {
    const visits = [];
    let firstMusic;
    let catalog;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
      try {
        await firstBoard(context);
        const page = await context.newPage();
        const requests = [];
        page.on('request', (request) => requests.push(request.url()));
        await page.goto(url, { waitUntil: 'commit' });
        const ready = await page.waitForFunction(() => window.boardReadyAt);
        const timings = await page.evaluate(() => {
          const navigation = performance.getEntriesByType('navigation')[0];
          return {
            ready: Math.round(window.boardReadyAt),
            response: Math.round(navigation.responseStart),
            engine: window.cc.ENGINE_VERSION,
          };
        });
        assert.ok(await ready.jsonValue() > 0);
        assert.equal(timings.engine, '2.4.15');
        assert.ok(!requests.some((request) => new URL(request).pathname.toLowerCase().endsWith('.mp3')), 'Audio requested before touch');
        visits.push(timings);
        if (attempt === 0) {
          firstMusic = await checkInput(page);
          catalog = await checkCatalog(page);
          assert.deepEqual(catalog, {
            applied: true, stale: false, version: config.levelVersion + 2, upcoming: 'PRACTICE',
            boardPreserved: true, scorePreserved: true,
          });
        }
      } finally {
        await context.close();
      }
    }
    const loadingPercent = await checkLoading(browser);
    const proof = { viewport, visits, loadingPercent, firstMusic, catalog };
    const json = JSON.stringify(proof, null, 2) + '\n';
    console.log(json);
    if (process.env.GAME_READINESS_REPORT) {
      writeFileSync(process.env.GAME_READINESS_REPORT, json);
    }
    assert.ok(visits.every(({ ready }) => ready < 1000), 'At least one visit exceeded the 1 s budget');
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
