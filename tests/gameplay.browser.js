const assert = require('node:assert/strict');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

const URL = process.env.GAME_URL || process.argv[2] || 'http://127.0.0.1:3000/challenge-2/';
const SCREENSHOTS = process.env.GAME_SCREENSHOTS;

async function state(page) {
  return page.evaluate(() => {
    const canvas = window.cc.director.getScene().getChildByName('Game');
    const { presenter } = canvas.getComponent('puzzle-game');
    return {
      phase: presenter.phase,
      level: presenter.levelIndex,
      score: presenter.score,
      tiles: presenter.board.cells.map((tile) => tile && tile.letter),
      dimensions: [presenter.board.rows, presenter.board.columns],
      cutouts: presenter.board.cells.flatMap((_, index) =>
        presenter.board.isPlayable(index) ? [] : [index]),
      freezeBadges: Array.from(presenter.view.board.tiles.values())
        .filter(({ counter }) => counter && counter.node.active)
        .map(({ tile, counter }) => [tile.id, counter.string]),
      solved: presenter.board.solvedWords.map((word) => word.text),
      sparks: presenter.view.completion.sparks.childrenCount,
      flights: presenter.view.flying.children.map((node) => node.y),
      continueReady: presenter.view.completion.continueButton.interactable,
      continueVisible: presenter.view.completion.button.active,
      sounds: window.effectSequence.slice(),
    };
  });
}

async function screenPoint(page, target) {
  return page.evaluate((item) => {
    const { cc, document } = window;
    const canvas = cc.director.getScene().getChildByName('Game');
    const { view } = canvas.getComponent('puzzle-game').presenter;
    const point = typeof item === 'number'
      ? view.board.root.convertToWorldSpaceAR(view.board.positionFor(item))
      : item === 'reset'
        ? view.game.getChildByName('Reset').convertToWorldSpaceAR(cc.v2())
        : view.completion.button.convertToWorldSpaceAR(cc.v2());

    const element = document.querySelector('canvas');
    const rect = element.getBoundingClientRect();
    const viewport = cc.view.getViewportRect();
    return {
      x: rect.left + (viewport.x + point.x * cc.view.getScaleX()) * rect.width / element.width,
      y: rect.bottom - (viewport.y + point.y * cc.view.getScaleY()) * rect.height / element.height,
    };
  }, target);
}

async function waitForPhase(page, phase) {
  await page.waitForFunction((expected) => {
    const canvas = window.cc?.director?.getScene()?.getChildByName('Game');
    return canvas?.getComponent('puzzle-game')?.presenter.phase === expected;
  }, phase);
}

async function waitForEffect(page, name, { labelText, minScale = 0 } = {}) {
  await page.waitForFunction(({ name, labelText, minScale }) => {
    const { cc } = window;
    const game = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const effect = game.view.effects.root.getChildByName(name);
    if (labelText) {
      const label = effect?.getComponent(cc.Label);
      return label?.string === labelText && label.font instanceof cc.BitmapFont;
    }
    return !!effect?.getComponent(cc.Sprite)?.spriteFrame && effect.scale >= minScale;
  }, { name, labelText, minScale }, { timeout: 5000 });
}

async function waitForButtonColor(page, target, color) {
  await page.waitForFunction(({ target, color }) => {
    const { cc } = window;
    const { view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const button = target === 'reset' ? view.resetButton : view.completion.continueButton;
    return button.target.color.equals(button[color + 'Color']);
  }, { target, color }, { timeout: 4000 });
}

async function waitForButtonFlash(page, name) {
  await page.waitForFunction((name) => {
    const { cc } = window;
    const { view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    return !!view.buttonFeedback.getChildByName(name + ' confirmation')?.getComponent(cc.Sprite)?.spriteFrame;
  }, name, { timeout: 4000 });
}

async function waitForLevelVisuals(page) {
  await page.waitForFunction(() => {
    const { cc } = window;
    const { view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    return view.game.opacity === 255 && view.scoreBadge.scale === 1 && view.buttonFeedback.childrenCount === 0;
  });
}

async function capture(page, name) {
  if (SCREENSHOTS) {
    mkdirSync(SCREENSHOTS, { recursive: true });
    await page.screenshot({ path: join(SCREENSHOTS, `${name}.png`) });
  }
}

async function captureTrace(page, name) {
  const frames = await page.evaluate(() => new Promise((resolve) => {
    const { cc, document } = window;
    const canvas = document.querySelector('canvas');
    const frames = [];
    const event = cc.Director.EVENT_AFTER_DRAW;
    const capture = () => {
      frames.push(canvas.toDataURL('image/png').split(',')[1]);
      if (frames.length === 8) {
        cc.director.off(event, capture);
        resolve(frames);
      }
    };
    cc.director.on(event, capture);
  }));
  const trace = join(SCREENSHOTS, 'traces', name);
  mkdirSync(trace, { recursive: true });
  frames.forEach((image, index) => writeFileSync(join(trace, `${index}.png`), image, 'base64'));
  writeFileSync(join(SCREENSHOTS, `${name}.png`), frames[0], 'base64');
}

async function tap(page, target) {
  const { x, y } = await screenPoint(page, target);
  await page.touchscreen.tap(x, y);
}

async function waitForTileSkin(page, tileId, texture) {
  await page.waitForFunction(({ tileId, texture }) => {
    const { cc } = window;
    const { view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const face = view.board.tiles.get(tileId)?.face;
    const frame = view.ui.frames.get(texture);
    return !!frame && face?.getComponent(cc.Sprite).spriteFrame === frame;
  }, { tileId, texture });
}

async function verifyChallengeLevels(page, drag, saveScreenshots) {
  await tap(page, 'continue');
  const trees = await state(page);
  assert.equal(trees.level, 2);
  assert.equal(trees.score, 20);
  assert.deepEqual(trees.dimensions, [3, 4]);
  assert.deepEqual(trees.cutouts, [3, 8]);
  assert.deepEqual(trees.freezeBadges, [[9, '1']]);
  await waitForTileSkin(page, 9, 'ice');
  if (saveScreenshots) {
    await waitForLevelVisuals(page);
    await capture(page, '08-trees-frozen');
  }

  await drag(2, 3);
  await drag(9, 10);
  assert.deepEqual((await state(page)).tiles, trees.tiles);
  assert.deepEqual((await state(page)).sounds, trees.sounds);

  await drag(5, 1);
  await waitForPhase(page, 'playing');
  const thawed = await state(page);
  assert.deepEqual(thawed.solved, ['OAK']);
  assert.deepEqual(thawed.freezeBadges, []);
  assert.equal(thawed.tiles[9], 'I');
  await waitForTileSkin(page, 9, 'tile-face');
  if (saveScreenshots) {
    await capture(page, '09-trees-thawed');
  }

  await tap(page, 'reset');
  const reset = await state(page);
  assert.deepEqual(reset.tiles, trees.tiles);
  assert.deepEqual(reset.solved, []);
  assert.deepEqual(reset.freezeBadges, [[9, '1']]);
  assert.equal(reset.score, 20);

  await drag(5, 1);
  await waitForPhase(page, 'playing');
  await drag(9, 5);
  await drag(11, 10, 6);
  await waitForPhase(page, 'complete');
  assert.deepEqual((await state(page)).solved, ['OAK', 'PINE']);
  await tap(page, 'continue');

  const space = await state(page);
  assert.equal(space.level, 3);
  assert.equal(space.score, 30);
  assert.deepEqual(space.dimensions, [4, 5]);
  assert.deepEqual(space.cutouts, [0, 4, 15]);
  assert.deepEqual(space.freezeBadges, [[13, '1'], [17, '2']]);
  if (saveScreenshots) {
    await waitForLevelVisuals(page);
    await capture(page, '10-space-frozen');
  }

  await drag(6, 7, 2);
  await waitForPhase(page, 'playing');
  const firstClear = await state(page);
  assert.deepEqual(firstClear.solved, ['SUN']);
  assert.deepEqual(firstClear.freezeBadges, [[17, '1']]);
  await drag(17, 18);
  assert.deepEqual((await state(page)).tiles, firstClear.tiles);
  if (saveScreenshots) {
    await capture(page, '11-space-one-turn-left');
  }

  await drag(8, 6, 11);
  await waitForPhase(page, 'playing');
  const secondClear = await state(page);
  assert.deepEqual(secondClear.solved, ['SUN', 'SKY']);
  assert.deepEqual(secondClear.freezeBadges, []);
  assert.deepEqual([secondClear.tiles[13], secondClear.tiles[17]], ['O', 'O']);
  if (saveScreenshots) {
    await capture(page, '12-space-thawed');
  }

  await drag(13, 18);
  await drag(14, 19);
  if (saveScreenshots) {
    await page.waitForFunction(() => {
      const scene = window.cc.director.getScene().getChildByName('Game');
      const { completion } = scene.getComponent('puzzle-game').view;
      return completion.root.active && completion.card.opacity === 255 && !completion.button.active;
    });
    await capture(page, '13-challenge-complete');
  }
  await waitForPhase(page, 'complete');
  const completed = await state(page);
  assert.deepEqual(completed.solved, ['SUN', 'SKY', 'MOON']);
  assert.ok(completed.tiles.every((tile) => tile === null));
  assert.equal(completed.score, 30);
  assert.equal(completed.continueVisible, true);
  if (saveScreenshots) {
    await capture(page, '13-space-continue');
  }

  return completed;
}

async function verifyBlocks(page, touch, drag, saveScreenshots) {
  await tap(page, 'continue');
  const coast = await state(page);
  assert.equal(coast.level, 4);
  assert.equal(coast.score, 40);
  assert.deepEqual(coast.freezeBadges, [[13, '1']]);
  await waitForTileSkin(page, 13, 'ice-pairV-0');
  await waitForTileSkin(page, 19, 'block-elBottomRight-1');
  if (saveScreenshots) {
    await waitForLevelVisuals(page);
    await capture(page, '14-coast-start');
  }

  await drag(18, 17);
  await drag(23, 22);
  const locked = await state(page);
  assert.deepEqual(locked.tiles, coast.tiles);
  assert.deepEqual(locked.sounds, coast.sounds);

  await drag(6, 1);
  await waitForPhase(page, 'playing');
  const thawed = await state(page);
  assert.deepEqual(thawed.solved, ['SEA']);
  assert.deepEqual(thawed.freezeBadges, []);
  assert.deepEqual([thawed.tiles[13], thawed.tiles[18]], ['A', 'V']);
  await waitForTileSkin(page, 13, 'block-pairV-0');
  if (saveScreenshots) {
    await capture(page, '15-coast-thawed');
  }

  await drag(18, 16);
  const translated = await state(page);
  assert.deepEqual([translated.tiles[11], translated.tiles[16]], ['A', 'V']);
  assert.equal(translated.sounds.at(-1), 'place');
  if (saveScreenshots) {
    await page.waitForFunction(() => {
      const game = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      const { board } = game.view;
      return [13, 18].every((id) => {
        const { element } = board.tiles.get(id);
        return element.x === board.positionFor(id - 2).x && element.scale === 1;
      });
    });
    await capture(page, '16-coast-pair-moved');
  }

  await drag(14, 12, 17);
  await waitForPhase(page, 'playing');
  assert.deepEqual((await state(page)).solved, ['SEA', 'WAVE']);

  await drag(20, 21, 16);
  await touch('touchStart', 19);
  await touch('touchMove', 17);
  const trio = await state(page);
  assert.deepEqual([trio.tiles[17], trio.tiles[21], trio.tiles[22]], ['R', 'L', 'A']);
  assert.deepEqual(trio.solved, ['SEA', 'WAVE']);
  if (saveScreenshots) {
    await page.waitForFunction(() => {
      const game = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      const { board } = game.view;
      return [19, 23, 24].every((id) => board.tiles.get(id).element.x === board.positionFor(id - 2).x);
    });
    await capture(page, '17-coast-trio-moved');
  }

  await touch('touchEnd');
  await waitForPhase(page, 'resolving');
  const flight = await state(page);
  assert.equal(flight.flights.length, 12);
  if (saveScreenshots) {
    await page.waitForFunction((startY) => {
      const game = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      return game.view.flying.children[7].y > startY + 2;
    }, flight.flights[7]);
    await captureTrace(page, '18-coast-trio-flight');
  }
  await waitForPhase(page, 'complete');
  const completed = await state(page);
  assert.deepEqual(completed.solved, ['SEA', 'WAVE', 'CORAL']);
  assert.ok(completed.tiles.every((tile) => tile === null));
  assert.equal(completed.continueVisible, false);
  assert.equal(completed.score, 50);
  if (saveScreenshots) {
    await capture(page, '19-all-levels-complete');
  }
  return completed;
}

async function verifyTouch(browser, viewport, saveScreenshots) {
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const text = message.text();
    const engineTouchCancel = text.startsWith('Ignored attempt to cancel a touchcancel event with cancelable=false');
    if (message.type() === 'error' && !engineTouchCancel) {
      errors.push(text);
    }
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      errors.push(`${response.status()} ${response.url()}`);
    }
  });

  try {
    await page.addInitScript(() => {
      const rendering = { drawModes: new Set(), canvas2D: false };
      window.puzzleRendering = rendering;
      const canvas = window.HTMLCanvasElement.prototype;
      const getContext = canvas.getContext;
      canvas.getContext = function (type, ...args) {
        if (this.id === 'GameCanvas' && type === '2d') {
          rendering.canvas2D = true;
        }
        return getContext.call(this, type, ...args);
      };

      const contexts = [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean);
      for (const { prototype } of contexts) {
        for (const method of ['drawArrays', 'drawElements']) {
          const draw = prototype[method];
          prototype[method] = function (mode, ...args) {
            if (this.canvas.id === 'GameCanvas') {
              rendering.drawModes.add(mode);
            }
            return draw.call(this, mode, ...args);
          };
        }
      }
    });
    await page.goto(URL);
    await page.waitForFunction(() => {
      const canvas = window.cc?.director?.getScene()?.getChildByName('Game');
      return canvas?.getComponent('puzzle-game')?.audio.clips.size === 6;
    });
    await page.evaluate(() => {
      const { cc } = window;
      if (cc.game.renderType !== cc.game.RENDER_TYPE_WEBGL) {
        throw new Error('Expected a WebGL build.');
      }
      const scene = cc.director.getScene();
      if (scene.getComponentsInChildren(cc.Graphics).length ||
          scene.getComponentsInChildren(cc.Canvas).length ||
          scene.getComponentsInChildren(cc.Label).some((label) => !(label.font instanceof cc.BitmapFont))) {
        throw new Error('Expected sprites and bitmap labels with no Graphics or Canvas components.');
      }
      const { clips } = scene.getChildByName('Game').getComponent('puzzle-game').audio;
      const ids = new Map(Array.from(clips, ([name, clip]) => [clip, name]));
      const originalPlay = cc.audioEngine.play;
      window.effectSequence = [];
      window.audioStarts = [];
      window.musicStarts = 0;
      window.musicMix = [];
      const decoded = new Map(Array.from(clips, ([name, clip]) => [clip._nativeAsset, name]));
      const prototype = window.AudioBufferSourceNode.prototype;
      const start = prototype.start;
      prototype.start = function (...args) {
        const result = start.apply(this, args);
        const cue = decoded.get(this.buffer);
        if (cue === 'music') {
          window.musicStarts += 1;
        } else if (cue) {
          window.audioStarts.push(cue);
        }
        return result;
      };
      cc.audioEngine.play = function (clip, ...args) {
        const id = originalPlay.call(this, clip, ...args);
        const cue = ids.get(clip);
        if (cue === 'music' && id >= 0) {
          window.musicMix.push({ loop: args[0], volume: args[1] });
        } else if (cue && id >= 0) {
          window.effectSequence.push(cue);
        }
        return id;
      };
    });

    const client = await page.context().newCDPSession(page);
    const touch = async (type, ...targets) => {
      const touchPoints = await Promise.all(targets.map(async (target, id) => ({
        ...await screenPoint(page, target),
        id,
      })));
      await client.send('Input.dispatchTouchEvent', { type, touchPoints });
    };

    const drag = async (from, ...path) => {
      await touch('touchStart', from);
      for (const stop of path) {
        await touch('touchMove', stop);
      }
      await touch('touchEnd');
    };

    if (saveScreenshots) {
      await capture(page, '01-board');
    }
    const initial = await state(page);
    assert.equal(await page.evaluate(() => window.musicStarts), 0);
    await touch('touchStart', 'reset');
    await waitForButtonColor(page, 'reset', 'pressed');
    if (saveScreenshots) {
      await capture(page, 'button-reset-pressed');
    }
    await touch('touchCancel');
    await waitForButtonColor(page, 'reset', 'normal');
    assert.deepEqual((await state(page)).sounds, initial.sounds);
    await touch('touchStart', 0);
    await waitForEffect(page, 'Blocked pulse', { minScale: saveScreenshots ? 1.11 : 0 });
    if (saveScreenshots) {
      await capture(page, 'juicy-blocked');
    }
    await touch('touchMove', 1);
    await touch('touchEnd');

    await touch('touchStart', 4);
    await waitForEffect(page, 'Touch pulse', { minScale: saveScreenshots ? 1.11 : 0 });
    if (saveScreenshots) {
      await capture(page, 'juicy-tap');
    }
    await touch('touchMove', 5);
    await touch('touchEnd');
    await waitForEffect(page, 'Blocked pulse');
    assert.deepEqual((await state(page)).tiles, initial.tiles);

    await touch('touchStart', 4);
    await touch('touchStart', 4, 8);
    await touch('touchMove', 1, 7);
    const preview = await state(page);
    assert.equal(preview.tiles[1], 'A');
    assert.equal(preview.tiles[8], 'O');
    assert.deepEqual(preview.solved, []);
    if (saveScreenshots) {
      await page.waitForFunction(() => {
        const canvas = window.cc.director.getScene().getChildByName('Game');
        const { board } = canvas.getComponent('puzzle-game').view;
        const { element } = board.tiles.get(4);
        const { x, y } = board.positionFor(1);
        return element.x === x && element.y === y;
      });
      await capture(page, '02-word-preview');
    }
    await touch('touchCancel');
    await page.waitForFunction(() => {
      const game = window.cc.director.getScene().getChildByName('Game');
      return game.getComponent('puzzle-game').presenter.pointerId === null;
    });
    assert.deepEqual((await state(page)).tiles, initial.tiles);
    assert.deepEqual((await state(page)).sounds, []);

    await drag(4, 3);
    await waitForEffect(page, 'Drop pulse');
    await touch('touchStart', 2);
    await touch('touchMove', 1);
    await touch('touchMove', 4);
    const turn = await page.evaluate(() => {
      const canvas = window.cc.director.getScene().getChildByName('Game');
      const { view, board } = canvas.getComponent('puzzle-game').presenter;
      const { element } = view.board.tiles.get(2);
      return { x: element.x, cornerX: view.board.positionFor(1).x, cell: board.drag.index };
    });
    assert.equal(turn.cell, 4);
    assert.equal(turn.x, turn.cornerX, 'A vertical segment must stay in the destination column');

    await touch('touchCancel');
    await page.waitForFunction(() => {
      const game = window.cc.director.getScene().getChildByName('Game');
      return game.getComponent('puzzle-game').presenter.pointerId === null;
    });
    const rollback = await page.evaluate(() => {
      const canvas = window.cc.director.getScene().getChildByName('Game');
      const { view, board } = canvas.getComponent('puzzle-game').presenter;
      const { element } = view.board.tiles.get(2);
      const { x, y } = view.board.positionFor(2);
      return { restored: element.x === x && element.y === y, tile: board.tileAt(2).letter };
    });
    assert.deepEqual(rollback, { restored: true, tile: 'T' });
    assert.deepEqual((await state(page)).sounds, ['place']);
    await touch('touchStart', 'reset');
    await waitForButtonColor(page, 'reset', 'pressed');
    assert.notDeepEqual((await state(page)).tiles, initial.tiles);
    await touch('touchEnd');
    await waitForButtonFlash(page, 'Reset');
    await waitForButtonColor(page, 'reset', 'normal');
    assert.deepEqual((await state(page)).tiles, initial.tiles);
    assert.deepEqual((await state(page)).sounds, ['place', 'button']);

    await drag(4, 1);
    await waitForEffect(page, 'Match spark');
    const flight = await state(page);
    assert.equal(flight.phase, 'resolving');
    await waitForButtonColor(page, 'reset', 'disabled');
    assert.equal(flight.flights.length, 3);
    if (saveScreenshots) {
      await page.waitForFunction((firstY) => {
        const canvas = window.cc.director.getScene().getChildByName('Game');
        return canvas.getComponent('puzzle-game').presenter.view.flying.children[0].y > firstY + 2;
      }, flight.flights[0]);
      await captureTrace(page, '03-letter-flight');
    }
    await waitForPhase(page, 'playing');
    const firstSolved = await state(page);
    assert.deepEqual(firstSolved.solved, ['CAT']);
    const trayBaseline = firstSolved.flights[0];
    if (saveScreenshots) {
      await capture(page, '04-solved-word');
    }

    const button = await screenPoint(page, 'reset');
    await page.touchscreen.tap(button.x, button.y);
    assert.deepEqual((await state(page)).tiles, initial.tiles);

    await drag(4, 1);
    await waitForPhase(page, 'playing');
    await drag(8, 7);
    await drag(5, 8);
    await waitForPhase(page, 'rewarding');
    const rewarding = await state(page);
    assert.equal(rewarding.continueReady, false);
    assert.equal(await page.evaluate(() => {
      const { cc } = window;
      const { view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      return view.completion.button.opacity;
    }), 0);
    await touch('touchStart', 'continue');
    await touch('touchEnd');
    const blockedContinue = await state(page);
    assert.equal(blockedContinue.level, rewarding.level);
    assert.deepEqual(blockedContinue.sounds, rewarding.sounds);
    assert.ok(rewarding.flights[0] > trayBaseline);
    assert.equal(rewarding.flights[3], trayBaseline);
    await page.waitForFunction(() => {
      const canvas = window.cc.director.getScene().getChildByName('Game');
      return canvas.getComponent('puzzle-game').presenter.view.completion.sparks.childrenCount > 0;
    });
    assert.equal(await page.evaluate(() => {
      const { cc } = window;
      const game = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      const { children } = game.view.completion.sparks;
      return children.length > 0 && children.every((spark) => !!spark.getComponent(cc.Sprite)?.spriteFrame);
    }), true);
    if (saveScreenshots) {
      await page.waitForFunction(() => {
        const canvas = window.cc.director.getScene().getChildByName('Game');
        const sparks = canvas.getComponent('puzzle-game').presenter.view.completion.sparks;
        return sparks.children[0]?.x > 33;
      });
      await captureTrace(page, '05-completion-sparks');
    }
    await page.waitForFunction(() => {
      const game = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      const { completion } = game.view;
      return completion.badge.scale > 1.03 && !completion.button.active;
    });
    await waitForPhase(page, 'complete');
    assert.equal((await state(page)).score, 0);
    await page.waitForFunction(() => {
      const canvas = window.cc.director.getScene().getChildByName('Game');
      return canvas.getComponent('puzzle-game').presenter.view.completion.continueButton.interactable;
    });
    if (saveScreenshots) {
      await waitForButtonColor(page, 'continue', 'normal');
      await capture(page, '06-reward');
    }

    await touch('touchStart', 'continue');
    await waitForButtonColor(page, 'continue', 'pressed');
    assert.equal((await state(page)).level, 0);
    if (saveScreenshots) {
      await capture(page, 'button-continue-pressed');
    }
    await touch('touchEnd');
    await waitForButtonFlash(page, 'Continue');
    assert.equal((await state(page)).level, 1);
    assert.equal((await state(page)).score, 10);
    await page.waitForFunction(() => {
      const game = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      return game.view.scoreBadge.scale > 1.03;
    });
    if (saveScreenshots) {
      await waitForLevelVisuals(page);
      await capture(page, '07-next-level');
    }
    await drag(7, 1);
    await drag(5, 4);
    await waitForPhase(page, 'playing');
    assert.deepEqual((await state(page)).solved, ['SUN']);

    await drag(2, 1, 7);
    await waitForEffect(page, 'Combo label', { labelText: 'COMBO x2' });
    if (saveScreenshots) {
      await capture(page, 'juicy-combo');
    }
    await waitForPhase(page, 'complete');
    const sky = await state(page);
    assert.equal(sky.score, 10);
    assert.equal(sky.continueVisible, true);
    await verifyChallengeLevels(page, drag, saveScreenshots);
    const completed = await verifyBlocks(page, touch, drag, saveScreenshots);
    assert.deepEqual(completed.sounds, [
      'place', 'button', 'word', 'button', 'word', 'place', 'word', 'complete',
      'button', 'place', 'word', 'combo', 'complete',
      'button', 'word', 'button', 'word', 'place', 'word', 'complete',
      'button', 'word', 'combo', 'place', 'word', 'complete',
      'button', 'word', 'place', 'word', 'place', 'word', 'complete',
    ]);
    await page.waitForFunction((expected) => window.audioStarts.length >= expected, completed.sounds.length);
    assert.deepEqual(await page.evaluate(() => window.audioStarts), completed.sounds);
    const music = await page.evaluate(() => {
      const game = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      return {
        starts: window.musicStarts,
        mix: window.musicMix,
        quietestEffect: Math.min(...Object.values(game.audio.sounds).map(({ volume }) => volume)),
      };
    });
    assert.equal(music.starts, 1);
    assert.equal(music.mix.length, 1);
    assert.equal(music.mix[0].loop, true);
    assert.ok(music.mix[0].volume > 0 && music.mix[0].volume < music.quietestEffect);
    const rendering = await page.evaluate(() => ({
      drawModes: [...window.puzzleRendering.drawModes],
      canvas2D: window.puzzleRendering.canvas2D,
    }));
    assert.equal(rendering.canvas2D, false);
    assert.ok(rendering.drawModes.length > 0, 'Expected WebGL draw calls');
    assert.ok(rendering.drawModes.every((mode) => mode >= 4), 'Gameplay should not draw WebGL points or lines');
    assert.deepEqual(errors, []);
    console.log(`All five levels, touch, rewards and audio passed at ${viewport.width}×${viewport.height}`);
  } finally {
    await page.close();
  }
}

async function verifyMouse(browser) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  try {
    await page.goto(URL);
    await waitForPhase(page, 'playing');
    const from = await screenPoint(page, 4);
    const to = await screenPoint(page, 1);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 9 });
    await page.mouse.up();
    await waitForPhase(page, 'playing');
    assert.deepEqual(await page.evaluate(() => {
      const canvas = window.cc.director.getScene().getChildByName('Game');
      return canvas.getComponent('puzzle-game').presenter.board.solvedWords.map((word) => word.text);
    }), ['CAT']);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => {
      const canvas = window.cc.director.getScene().getChildByName('Game');
      return canvas.height > 1000;
    });
    const reset = await screenPoint(page, 'reset');
    assert.ok(reset.y < 65);
    const centers = await page.evaluate(() => {
      const { cc } = window;
      const canvas = cc.director.getScene().getChildByName('Game');
      const { view } = canvas.getComponent('puzzle-game').presenter;
      const first = view.flying.children[0];
      return {
        tileY: view.flying.convertToWorldSpaceAR(first.position).y,
        trayY: view.tray.convertToWorldSpaceAR(cc.v2()).y,
      };
    });
    assert.ok(Math.abs(centers.tileY - centers.trayY) < 65);
    await page.mouse.move(reset.x, reset.y);
    await waitForButtonColor(page, 'reset', 'hover');
    await page.mouse.down();
    await waitForButtonColor(page, 'reset', 'pressed');
    await page.mouse.up();
    await waitForButtonFlash(page, 'Reset');
    assert.equal(await page.evaluate(() => {
      const { cc } = window;
      const { presenter } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      return presenter.board.solvedWords.length;
    }), 0);
    console.log('Mouse drag, button feedback and viewport resize passed');
  } finally {
    await page.close();
  }
}

async function main() {
  const executablePath = process.env.CHROMIUM_PATH;
  const args = process.env.CHROMIUM_SOFTWARE_GL
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : [];
  const browser = await chromium.launch({ executablePath, args });
  try {
    await verifyTouch(browser, { width: 390, height: 844 }, true);
    await verifyTouch(browser, { width: 320, height: 568 }, false);
    await verifyMouse(browser);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
