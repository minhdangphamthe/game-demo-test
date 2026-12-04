const assert = require('node:assert/strict');
const { mkdirSync, readFileSync, statSync, writeFileSync } = require('node:fs');
const { resolve, join, sep } = require('node:path');
const { chromium } = require('../.worktrees/basic/node_modules/playwright');

const demos = {
  basic: { blocked: 0, drags: [[4, 1], [5, 4, 3], [8, 7, 4]], words: ['ONE', 'TWO'] },
  freeze: { blocked: 9, drags: [[6, 10], [5, 1], [3, 7, 6, 5], [9, 5], [10, 6], [0, 3, 7]],
    words: ['PEA', 'LILY'] },
  blocks: { blocked: 13, group: 3,
    drags: [[27, 21, 15, 14], [25, 19, 20], [22, 21, 27], [23, 21], [27, 21, 15, 12],
      [26, 14, 16], [12, 14], [3, 21, 20], [2, 3, 27]], words: ['RED', 'BLUE', 'PINK', 'BROWN'] },
};
const gamePath = '(window.cc?.director?.getScene()?.getChildByName("Game")?.getComponent("puzzle-game"))';
const base = (process.argv[2] || 'http://127.0.0.1:8180').replace(/\/$/, '');
const output = resolve(process.argv[3] || 'vfx-results');
const requested = process.argv[4] ? [process.argv[4]] : Object.keys(demos);

async function observe(page, demo) {
  await page.evaluate((demo) => {
    const cc = window.cc;
    const game = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const { view } = game;
    const canvas = document.querySelector('canvas');
    const audit = { seen: {}, images: {}, cues: [], playback: [], bufferStarts: 0, flights: [] };
    window.vfxAudit = audit;
    const frozenTile = demo === 'freeze' && [...view.board.tiles.values()].find(({ tile }) => tile.freeze > 0);
    let flight;
    let winStart;
    const recordFlight = () => {
      if (!flight) return;
      const flying = flight.nodes.filter((tile) => tile.parent === view.flying);
      const landed = flight.nodes.filter((tile) => tile.parent === view.trayTiles).length;
      flight.frames.push({
        time: Math.round(performance.now() - flight.started),
        landed,
        waitingAtTray: flying.filter((tile) => Math.abs(tile.y - view.layout.result.baseline) < 0.5).length,
        faceTints: [...new Set(flight.nodes.map((tile) => tile.getChildByName('Tile face').color.toHEX().toLowerCase()))],
        flying: flying.map((tile) => [tile.name, Math.round(tile.x), Math.round(tile.y)]),
      });
    };
    const notify = game.presenter.notify;
    game.presenter.notify = (cue, details) => {
      audit.cues.push({ cue, time: performance.now() });
      if (cue === 'word' || cue === 'combo') {
        const trace = { count: details.tiles.length, color: view.colors[details.color].face.slice(1).toLowerCase(), frames: [] };
        audit.flights.push(trace);
        flight = {
          nodes: details.tiles.map(({ tile }) => view.board.tiles.get(tile.id).element),
          started: performance.now(),
          frames: trace.frames,
        };
      } else if (cue === 'tray') {
        recordFlight();
        flight = null;
      }
      notify(cue, details);
    };
    const audioEngine = cc.audioEngine;
    const play = audioEngine.play;
    audioEngine.play = function (clip, loop, volume) {
      const id = play.call(this, clip, loop, volume);
      if (id >= 0) audit.playback.push({ name: clip.name, loop, time: performance.now() });
      return id;
    };
    const buffer = window.AudioBufferSourceNode.prototype;
    const start = buffer.start;
    buffer.start = function (...args) {
      start.apply(this, args);
      audit.bufferStarts += 1;
    };
    const mark = (name, seen, picture = false) => {
      if (!seen || name in audit.seen) {
        return;
      }
      audit.seen[name] = performance.now();
      if (picture) {
        audit.images[name] = canvas.toDataURL('image/png').split(',')[1];
      }
    };
    cc.director.on(cc.Director.EVENT_AFTER_DRAW, () => {
      recordFlight();
      const effect = (name) => view.effects.root.children.some((node) => node.name === name && node.opacity > 0);
      mark('pick', effect('Pick flash'), true);
      mark('snap', effect('Snap flash'), true);
      mark('blocked', effect('Blocked flash'));
      mark('combo', effect('Combo glint'));
      const { board } = game.presenter;
      mark('drag', board.drag && board.drag.start !== board.drag.index, true);
      mark('matchPreview', board.drag && board.findMatch(), true);
      mark('trayPreview', board.drag && view.trayPreview && view.trayTiles.children.length > 0, true);
      mark('landing', view.game.active && view.trayTiles.children.length > 0 &&
        audit.cues.some(({ cue }) => cue === 'tray'), true);
      const shardFrames = [0, 1, 2].map((index) => view.ui.frames.get('ice-shard-' + index)).filter(Boolean);
      const shards = view.effects.root.children.filter((node) => node.name === 'Ice shard'
        && node.opacity > 16 && shardFrames.includes(node.getComponent(cc.Sprite)?.spriteFrame));
      mark('shards', shards.length > 0, true);
      if (frozenTile && shards.length && cc.isValid(frozenTile.element, true)) {
        const origin = view.effects.root.convertToNodeSpaceAR(frozenTile.element.convertToWorldSpaceAR(cc.v2()));
        const age = performance.now() - audit.seen.shards;
        const trace = audit.thaw ??= {
          samples: [],
          layered: view.effects.root.getSiblingIndex() > view.flying.getSiblingIndex(),
        };
        trace.samples.push({
          age,
          count: shards.length,
          above: shards.filter((shard) => shard.y > origin.y).length,
          lowest: Math.min(...shards.map((shard) => shard.y - origin.y)),
          highest: Math.max(...shards.map((shard) => shard.y - origin.y)),
        });
        mark('shardsApex', age >= 220, true);
        mark('shardsFalling', age >= 600, true);
      }
      const boardTop = view.board.root.y + view.board.height / 2;
      mark('flight', game.presenter.phase === 'resolving' &&
        view.flying.children.some((letter) => letter.y + view.flying.y > boardTop + 4), true);
      const win = view.completion;
      mark('title', win.root.active && win.title.opacity > 0);
      const visibleSparks = win.sparks.children.filter((node) => node.opacity > 20
        && node.y > -win.shade.height / 2 + 8);
      mark('sparks', win.root.active && visibleSparks.length > 0, true);
      mark('sparkBurst', win.root.active && visibleSparks.filter((node) => node.y > -win.shade.height * 0.35)
        .length >= 6, true);
      mark('card', win.root.active && win.card.opacity > 230, true);
      mark('rewardReady', win.root.active && win.button.active && win.continueButton.interactable, true);
      mark('score', view.score.node.opacity < 248 && view.scoreBadge.scale === 1);
      if (win.root.active) {
        const now = performance.now();
        winStart ??= now;
        const seconds = (now - winStart) / 1000;
        const timeline = audit.winTimeline ??= [];
        if (seconds < 3.9) {
          const height = win.shade.height;
          timeline.push({
            seconds,
            halo: win.rewardLight?.angle,
            titleScale: win.title.scale,
            button: win.button.active && win.button.opacity > 20,
            card: win.card.opacity > 20,
            stars: visibleSparks.filter((node) =>
              node.y < height / 2 && Math.abs(node.x) < win.shade.width / 2).map((node) => {
              const core = node.getChildByName('Spark core') || node;
              const sprite = core.getComponent(cc.Sprite);
              return {
                id: node.uuid, y: node.y / height, angle: node.angle, size: node.width,
                color: core.color.toHEX(),
                type: ['win-star', 'glint', 'win-ember', 'win-glint']
                  .find((key) => view.ui.frames.get(key) === sprite.spriteFrame),
                rim: Boolean(node.getChildByName('Spark rim')),
              };
            }),
          });
        }
      }
    });
  }, demo);
}

async function verifyBasicWin(page) {
  await page.waitForFunction(() => window.vfxAudit.winTimeline?.at(-1)?.seconds >= 3.4);
  const proof = await page.evaluate(() => {
    const { cc, vfxAudit } = window;
    const { view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const { rewardLight, shade, title, card, button, sparks, badge } = view.completion;
    const frames = vfxAudit.winTimeline;
    const icons = [...badge.children.filter((node) => node !== rewardLight),
      card.getChildByName('Reward amount').getChildByName('Reward currency')];
    const count = Math.max(...frames.map(({ stars }) => stars.length));
    const high = frames.find(({ stars }) => stars.some(({ y }) => y >= 0.40));
    const reveal = frames.find(({ card }) => card);
    const buttonReveal = frames.find(({ button }) => button);
    const last = frames.findLast(({ stars }) => stars.length > 0);
    const after = frames.at(-1);
    const stars = frames.flatMap((frame) => frame.stars.map((star) => ({ ...star, seconds: frame.seconds })));
    const groups = Object.fromEntries(['win-star', 'glint', 'win-ember'].map((type) => {
      const group = stars.filter((star) => star.type === type);
      const tracks = new Map();
      for (const sample of group) {
        if (!tracks.has(sample.id)) {
          tracks.set(sample.id, []);
        }
        tracks.get(sample.id).push(sample);
      }
      const motion = [...tracks.values()].filter((track) => track.length > 3).map((track) => {
        const first = track[0], last = track.at(-1);
        return {
          speed: (last.y - first.y) * shade.height / (last.seconds - first.seconds),
          rotation: Math.abs(last.angle - first.angle),
        };
      });
      const range = (values) => [Math.min(...values), Math.max(...values)].map(Math.round);
      return [type, {
        visibleCount: tracks.size,
        colors: [...new Set(group.map(({ color }) => color))],
        size: range(group.map(({ size }) => size)),
        speed: range(motion.map(({ speed }) => speed)),
        rotation: range(motion.map(({ rotation }) => rotation)),
      }];
    }));
    return {
      count, groups, highSeconds: high?.seconds, lastSeconds: last?.seconds,
      revealSeconds: reveal.seconds,
      continueWithReward: Math.abs((buttonReveal?.seconds ?? Infinity) - reveal.seconds) < 0.07,
      degreesPerSecond: (reveal.halo - after.halo) / (after.seconds - reveal.seconds),
      squareArt: [rewardLight, ...icons].every((node) => node.width === node.height && node.scaleX === node.scaleY),
      layerOrder: [title, card, button].every((node) =>
        shade.getSiblingIndex() < node.getSiblingIndex() && node.getSiblingIndex() < sparks.getSiblingIndex())
        && badge.children[0] === rewardLight,
    };
  });
  assert.ok(proof.count >= 18);
  assert.ok(proof.highSeconds < proof.revealSeconds + 0.35);
  assert.ok(proof.lastSeconds - proof.revealSeconds >= 0.85);
  assert.ok(proof.groups['win-star'].speed[0] > 485);
  assert.ok(proof.groups['win-star'].rotation[1] > 20);
  assert.equal(proof.groups['win-star'].colors.length, 2);
  assert.ok(Math.abs(proof.degreesPerSecond - 9) < 1.5);
  assert.equal(proof.continueWithReward, true);
  assert.equal(proof.squareArt, true);
  assert.equal(proof.layerOrder, true);
  return proof;
}

async function verifyChallengeWin(page, demo) {
  await page.waitForFunction(() => window.vfxAudit.winTimeline?.at(-1)?.seconds >= 3.5);
  const proof = await page.evaluate(() => {
    const { cc, vfxAudit } = window;
    const { view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const { shade, title, card, button, sparks } = view.completion;
    const frames = vfxAudit.winTimeline;
    const tracks = new Map();
    for (const { seconds, stars } of frames) {
      for (const star of stars) {
        if (!tracks.has(star.id)) tracks.set(star.id, []);
        tracks.get(star.id).push({ ...star, seconds });
      }
    }
    const samples = [...tracks.values()];
    const leaders = samples.filter((track) => track[0].size >= 34 && track.length > 8);
    const moves = leaders.map((track) => {
      const first = track[0];
      const last = track.at(-1);
      return {
        speed: (last.y - first.y) * shade.height / (last.seconds - first.seconds),
        spin: Math.abs(last.angle - first.angle),
      };
    });
    const range = (values) => [Math.min(...values), Math.max(...values)].map(Math.round);
    return {
      emitted: samples.length,
      peakVisible: Math.max(...frames.map(({ stars }) => stars.length)),
      largestSize: Math.max(...samples.map(([sample]) => sample.size)),
      colors: [...new Set(samples.map(([sample]) => sample.color))],
      shapes: [...new Set(samples.map(([sample]) => sample.type))],
      outlined: samples.filter(([sample]) => sample.rim).length,
      leaderSpeed: range(moves.map(({ speed }) => speed)),
      leaderSpin: range(moves.map(({ spin }) => spin)),
      firstVisible: frames.find(({ stars }) => stars.length)?.seconds,
      firstNearTitle: frames.find(({ stars }) => stars.some(({ y }) => y > 0.32))?.seconds,
      lastVisible: frames.findLast(({ stars }) => stars.length)?.seconds,
      titleStartScale: frames[0].titleScale,
      titlePeakScale: Math.max(...frames.map(({ titleScale }) => titleScale)),
      firstReward: frames.find(({ card }) => card)?.seconds,
      layered: [title, card, button].every((node) =>
        shade.getSiblingIndex() < node.getSiblingIndex() && node.getSiblingIndex() < sparks.getSiblingIndex()),
    };
  });
  assert.ok(proof.emitted >= (demo === 'freeze' ? 25 : 27));
  assert.ok(proof.peakVisible >= 16);
  assert.equal(proof.colors.length, 4);
  assert.equal(proof.shapes.length, 2);
  assert.ok(proof.outlined > 0 && proof.largestSize >= 60);
  assert.ok(proof.leaderSpeed[0] >= 360 && proof.leaderSpeed[1] < 770);
  assert.ok(proof.leaderSpin[1] >= 15);
  assert.ok(proof.firstVisible < 0.30 && proof.firstNearTitle < 2);
  assert.ok(proof.lastVisible > 2.35);
  assert.ok(proof.titleStartScale < 0.23 && proof.titlePeakScale > 1.04);
  assert.ok(proof.firstReward > 2.7);
  assert.equal(proof.layered, true);
  return proof;
}

async function verifyAudio(page) {
  const { cues } = await page.evaluate(() => window.vfxAudit);
  const expected = {};
  const assets = { touch: 'tile-pick', snap: 'tile-place', word: 'word-found', combo: 'combo',
    fly: 'word-fly', tray: 'tray-land' };
  for (const { cue } of cues) {
    if (cue in assets) expected[assets[cue]] = (expected[assets[cue]] || 0) + 1;
  }
  for (const name of ['tile-pick', 'tile-place', 'word-fly', 'tray-land']) {
    assert.ok(expected[name] > 0, 'Missing interaction cue for ' + name);
  }
  const stages = cues.filter(({ cue }) => ['word', 'combo', 'fly', 'tray'].includes(cue));
  assert.deepEqual(stages.map(({ cue }) => cue === 'combo' ? 'word' : cue),
    Array.from({ length: expected['tray-land'] }, () => ['word', 'fly', 'tray']).flat());
  await page.waitForFunction((target) => Object.entries(target).every(([name, count]) =>
    window.vfxAudit.playback.filter((play) => play.name === name).length >= count)
    && window.vfxAudit.playback.some((play) => play.name === 'background-music' && play.loop), expected, { timeout: 15000 });
  const { playback, bufferStarts } = await page.evaluate(() => window.vfxAudit);
  for (const [name, count] of Object.entries(expected)) {
    assert.equal(playback.filter((play) => play.name === name).length, count, 'Wrong playback count for ' + name);
  }
  assert.ok(bufferStarts >= 1 + Object.values(expected).reduce((sum, count) => sum + count, 0));
  return { expected, playback, bufferStarts, stages };
}

async function verifyFreezeThaw(page) {
  const { thaw, seen, cues } = await page.evaluate(() => window.vfxAudit);
  const match = cues.find(({ cue }) => cue === 'word');
  const firstFlight = cues.find(({ cue }) => cue === 'fly');
  const first = thaw.samples[0];
  const apex = Math.max(...thaw.samples.map(({ highest }) => highest));
  const last = thaw.samples.at(-1);
  assert.equal(first.count, 12);
  assert.ok(first.above >= 10 && apex > 35, 'Ice should burst over the top edge of the tile');
  assert.ok(last.lowest < -6 && last.age > 650, 'Ice should fall and fade by the end of the match');
  assert.ok(seen.shards >= match.time, 'Ice should only break after the match is committed');
  assert.ok(firstFlight.time - seen.shards >= 600, 'Ice burst should precede the word flight');
  assert.equal(thaw.layered, true);
  return { emitted: first.count, firstAboveTile: first.above, apex, visibleMs: last.age,
    leadBeforeWordFlightMs: firstFlight.time - seen.shards, layered: thaw.layered };
}

async function verifyFlights(page, demo, initialScore) {
  const evidence = await page.evaluate(() => {
    const game = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const { view, presenter } = game;
    return {
      score: presenter.score,
      baseline: view.layout.result.baseline,
      behindTray: view.flying.getSiblingIndex() < view.tray.getSiblingIndex(),
      flights: window.vfxAudit.flights,
    };
  });
  assert.equal(evidence.score, initialScore, 'The score HUD changed during a word match');
  const batched = demo === 'blocks';
  assert.equal(evidence.behindTray, batched);
  assert.ok(evidence.flights.length > 0);
  for (const flight of evidence.flights) {
    assert.ok(flight.frames.some(({ flying }) => flying.length > 0), 'Flight never rendered');
    assert.ok(flight.frames.every(({ faceTints }) => faceTints.length === 1 && faceTints[0] === flight.color),
      'A letter lost the matched color during flight');
    assert.equal(flight.frames.at(-1).landed, flight.count, 'Some letters never entered the tray');
    const partial = flight.frames.some(({ landed }) => landed > 0 && landed < flight.count);
    assert.equal(partial, !batched, 'Tray reveal order differs from the sample');
    if (batched) {
      const hidden = flight.frames.find(({ waitingAtTray }) => waitingAtTray === flight.count);
      assert.ok(hidden && flight.frames.at(-1).time - hidden.time >= 80,
        'A complete word should wait behind the tray before the row appears');
    }
    assert.ok(flight.frames.every(({ flying }) =>
      flying.every(([, , y]) => y <= evidence.baseline + 1)), 'Letters overshot the tray');
  }
  return evidence;
}

async function verifyRendering(page) {
  const proof = await page.evaluate(() => {
    const { cc } = window;
    const scene = cc.director.getScene();
    return {
      webgl: cc.game.renderType === cc.game.RENDER_TYPE_WEBGL,
      sprites: scene.getComponentsInChildren(cc.Sprite).length,
      graphics: scene.getComponentsInChildren(cc.Graphics).length,
      systemLabels: scene.getComponentsInChildren(cc.Label)
        .filter((label) => !(label.font instanceof cc.BitmapFont)).length,
      vectorMasks: scene.getComponentsInChildren(cc.Mask)
        .filter((mask) => mask.type !== cc.Mask.Type.IMAGE_STENCIL).length,
      canvasTextDraws: window.canvasTextDraws,
      canvasTextSamples: window.canvasTextSamples,
    };
  });
  assert.equal(proof.webgl, true);
  assert.ok(proof.sprites > 0);
  assert.equal(proof.graphics, 0);
  assert.equal(proof.systemLabels, 0);
  assert.equal(proof.vectorMasks, 0);
  assert.equal(proof.canvasTextDraws, 0, JSON.stringify(proof.canvasTextSamples));
  return proof;
}

async function verifyAssetState(page, demo, initial) {
  const proof = await page.evaluate(() => {
    const { cc } = window;
    const { presenter, view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const cached = (path, type) => Boolean(cc.resources.get(path, type));
    return {
      packs: presenter.levels.map(({ pack }) => pack),
      boardPrefab: view.board.root._prefab.asset.name,
      tilePrefabs: [...new Set([...view.board.tiles.values()].map(({ element }) => element._prefab.asset.name))],
      hasFrozenTiles: presenter.board.cells.some((tile) => tile && tile.freeze > 0),
      completionPrefab: view.completion.root._prefab.asset.name,
      feedback: cached('vfx/feedback', cc.Texture2D),
      completion: cached('vfx/completion', cc.Texture2D),
      ice: cached('vfx/ice', cc.Texture2D),
      music: cached('audio/background-music', cc.AudioClip),
    };
  });
  assert.ok(proof.packs.length >= 2 && proof.packs.every((pack) => /^levels\/\d+$/.test(pack)));
  assert.equal(proof.boardPrefab, 'board');
  assert.equal(proof.completionPrefab, 'completion');
  assert.equal(proof.feedback, !initial);
  assert.equal(proof.completion, !initial);
  assert.equal(proof.ice, !initial && demo === 'freeze');
  assert.equal(proof.music, !initial);
  if (initial) {
    assert.ok(proof.tilePrefabs.includes('tile'));
    assert.equal(proof.tilePrefabs.includes('blocker'), proof.hasFrozenTiles);
  }
  return proof;
}

async function screenPoints(page) {
  return page.evaluate(() => {
    const { cc, document } = window;
    const game = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const { view, presenter } = game;
    const canvas = document.querySelector('canvas');
    const bounds = canvas.getBoundingClientRect();
    const v = cc.view.getViewportRect();
    const project = ({ x, y }) => ({
      x: bounds.left + (v.x + x * cc.view.getScaleX()) * bounds.width / canvas.width,
      y: bounds.bottom - (v.y + y * cc.view.getScaleY()) * bounds.height / canvas.height,
    });
    return {
      cells: presenter.board.cells.map((_, index) => project(
        view.board.root.convertToWorldSpaceAR(view.board.positionFor(index)))),
      settings: project(view.settings.convertToWorldSpaceAR(cc.v2())),
      next: project(view.completion.button.convertToWorldSpaceAR(cc.v2())),
    };
  });
}

async function changeViewport(page, size) {
  await page.setViewportSize(size);
  await page.waitForFunction(({ width, height }) => {
    const frame = window.cc.view.getFrameSize();
    return frame.width === width && frame.height === height;
  }, size);
}

async function verifySettings(page, send, viewport) {
  const read = () => page.evaluate(() => {
    const { cc } = window;
    const game = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const { view, audio } = game;
    const { settings } = view;
    const badge = settings.getChildByName('Muted badge');
    return {
      iconOpacity: settings.getChildByName('Control icon').opacity,
      enabled: settings.getComponent(cc.Button).interactable,
      badge: badge?.activeInHierarchy ? badge.getChildByName('Muted label').getComponent(cc.Label).string : null,
      muted: audio.muted,
      volume: audio.musicId === null ? null : cc.audioEngine.getVolume(audio.musicId),
      dragging: Boolean(game.presenter.board.drag),
    };
  });
  const proof = [];
  assert.deepEqual(await read(), {
    iconOpacity: 255, enabled: true, badge: null, muted: false, volume: null, dragging: false,
  });
  for (const size of [viewport, { width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await changeViewport(page, size);
    const { settings } = await screenPoints(page);
    const tap = async () => {
      await send('touchStart', settings);
      await send('touchEnd');
    };
    await tap();
    const muted = await read();
    assert.deepEqual(muted, {
      iconOpacity: 255, enabled: true, badge: 'MUTED', muted: true,
      volume: proof.length === 0 ? null : 0, dragging: false,
    });
    await tap();
    await page.waitForFunction(gamePath + '.audio.musicId !== null');
    const restored = await read();
    assert.ok(restored.volume > 0);
    assert.deepEqual(restored, {
      iconOpacity: 255, enabled: true, badge: null, muted: false, volume: restored.volume, dragging: false,
    });
    proof.push({ viewport: size, muted, restored });
  }
  await changeViewport(page, viewport);
  return proof;
}

async function verifyTouchAssist(page, send, viewport) {
  const compact = { width: 320, height: 568 };
  await changeViewport(page, compact);
  const pick = await page.evaluate(() => {
    const game = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
    const { board } = game.presenter;
    const { cellSize, cellHeight, minPickSize } = game.view.board;
    for (let index = 0; index < board.cells.length; index += 1) {
      if (!board.canPick(index)) continue;
      for (let next = 0; next < board.cells.length; next += 1) {
        if (!board.isPlayable(next) || board.tileAt(next)) continue;
        const dx = Math.abs(index % board.columns - next % board.columns);
        const dy = Math.abs(Math.floor(index / board.columns) - Math.floor(next / board.columns));
        if (dx + dy !== 1) continue;
        const spacing = dx ? cellSize : cellHeight;
        const limit = Math.min(1, minPickSize / spacing / 2);
        if (limit > 0.5) {
          return { index, next, mix: (0.5 + limit) / 2, tileId: board.tileAt(index).id };
        }
      }
    }
    return null;
  });
  assert.ok(pick, 'No empty cell beside a movable tile with touch assistance enabled');
  const { cells } = await screenPoints(page);
  const start = cells[pick.index];
  const end = cells[pick.next];
  const point = { x: start.x + (end.x - start.x) * pick.mix, y: start.y + (end.y - start.y) * pick.mix };
  await send('touchStart', point);
  await page.waitForFunction(gamePath + '.presenter.board.drag?.start === ' + pick.index);
  await send('touchEnd');
  await page.waitForFunction('!' + gamePath + '.presenter.board.drag');
  assert.equal(await page.evaluate(gamePath + '.presenter.board.tileAt(' + pick.index + ').id'), pick.tileId);
  await changeViewport(page, viewport);
  return { viewport: compact, pickedFromAdjacentEmptyCell: true, tileStayedInPlaceOnTap: true };
}

async function audit(browser, demo) {
  const { width, height } = JSON.parse(readFileSync(
    resolve(__dirname, '../.worktrees', demo, 'docs/screenshots/video/manifest.json'), 'utf8'));
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true });
  await context.addInitScript(() => {
    window.canvasTextDraws = 0;
    window.canvasTextSamples = [];
    const canvas = window.CanvasRenderingContext2D.prototype;
    for (const name of ['fillText', 'strokeText']) {
      const draw = canvas[name];
      canvas[name] = function (...args) {
        window.canvasTextDraws += 1;
        if (window.canvasTextSamples.length < 3) {
          window.canvasTextSamples.push({ text: args[0], stack: new Error().stack.split('\n').slice(2, 5) });
        }
        return draw.apply(this, args);
      };
    }
  });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const folder = join(output, demo);
  mkdirSync(folder, { recursive: true });
  const result = { demo, transport: new URL(base).origin };
  const save = () => writeFileSync(join(folder, 'audit.json'), JSON.stringify(result, null, 2) + '\n');
  try {
    if (process.env.VFX_DIRECT_FILES === '1') {
      const root = resolve(__dirname, '../.worktrees', demo, 'build/web-mobile');
      const prefix = base + '/' + demo + '/';
      await page.route((url) => url.href.startsWith(prefix), async (route) => {
        const suffix = decodeURIComponent(new URL(route.request().url()).pathname
          .slice(new URL(prefix).pathname.length)) || 'index.html';
        const file = resolve(root, suffix);
        if (file.startsWith(root + sep) && statSync(file, { throwIfNoEntry: false })?.isFile()) {
          await route.fulfill({ path: file });
        } else {
          await route.fulfill({ status: 404, body: 'Missing Web Mobile asset' });
        }
      });
      result.transport = 'local Web Mobile files';
    }
    const iceDelay = Number(process.env.VFX_DELAY_ICE_MS || 0);
    if (demo === 'freeze' && iceDelay > 0) {
      const { uuid } = JSON.parse(readFileSync(resolve(__dirname,
        '../.worktrees/freeze/assets/resources/vfx/ice.png.meta'), 'utf8'));
      await page.route('**/' + uuid + '.png', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, iceDelay));
        await route.fallback();
      });
    }
    await page.goto(base + '/' + demo + '/', { waitUntil: 'commit', timeout: 45000 });
    await page.waitForFunction(gamePath + '?.presenter?.phase === "playing"', undefined, { timeout: 75000 });
    result.rendering = { board: await verifyRendering(page) };
    result.assetLoading = { firstBoard: await verifyAssetState(page, demo, true) };
    const session = await context.newCDPSession(page);
    const send = (type, point) => session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
    await observe(page, demo);
    result.settings = await verifySettings(page, send, { width, height });
    result.touchAssist = await verifyTouchAssist(page, send, { width, height });
    await page.evaluate(() => {
      window.vfxAudit.seen = {};
      window.vfxAudit.images = {};
    });
    const setup = demos[demo];
    const initialScore = await page.evaluate(gamePath + '.presenter.score');
    const { cells } = await screenPoints(page);
    await send('touchStart', cells[setup.blocked]);
    await send('touchEnd');
    if (setup.group !== undefined) {
      await send('touchStart', cells[setup.group]);
      await page.waitForFunction(gamePath + '.presenter.board.drag?.members.length === 2');
      const scales = await page.evaluate(async () => {
        for (let frame = 0; frame < 7; frame += 1) {
          await new Promise((resolve) => window.requestAnimationFrame(resolve));
        }
        const { presenter, view } = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
        return presenter.board.drag.members.map(({ tile }) => view.board.tiles.get(tile.id).element.scale);
      });
      assert.deepEqual(scales, [1, 1]);
      result.groupScales = scales;
      await send('touchCancel');
    }
    await page.evaluate(() => {
      const { view, presenter } = window.cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      const word = presenter.board.remainingWords[0];
      view.showFeedback('combo', { tiles: [{ index: word.anchorIndex }], color: word.color, combo: 2 });
    });
    for (const [first, ...steps] of setup.drags) {
      await page.waitForFunction(gamePath + '.presenter.phase === "playing"');
      await send('touchStart', cells[first]);
      for (const target of steps) await send('touchMove', cells[target]);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      await send('touchEnd');
    }
    await page.waitForFunction(gamePath + '.presenter.phase === "complete"', undefined, { timeout: 30000 });
    result.words = await page.evaluate(gamePath + '.presenter.board.solvedWords.map(({text}) => text)');
    assert.deepEqual(result.words, setup.words);
    result.rendering.completion = await verifyRendering(page);
    result.audio = await verifyAudio(page);
    result.assetLoading.win = await verifyAssetState(page, demo, false);
    result.flights = await verifyFlights(page, demo, initialScore);
    if (demo === 'freeze') {
      result.thaw = await verifyFreezeThaw(page);
    }
    result.win = demo === 'basic' ? await verifyBasicWin(page) : await verifyChallengeWin(page, demo);
    const points = await screenPoints(page);
    const score = await page.evaluate(gamePath + '.presenter.score');
    const topLayer = await page.evaluate(() => {
      const { cc } = window;
      const { view } = cc.director.getScene().getChildByName('Game').getComponent('puzzle-game');
      const { button, card, sparks, title } = view.completion;
      const center = sparks.convertToNodeSpaceAR(button.convertToWorldSpaceAR(cc.v2()));
      view.ui.sprite(sparks, 'Input overlap check', 'star', center.x, center.y, 42, 42, '#FFFFFF');
      return [button, card, title].every((node) => node.getSiblingIndex() < sparks.getSiblingIndex());
    });
    assert.equal(topLayer, true);
    await send('touchStart', points.next);
    await send('touchEnd');
    await page.waitForFunction(gamePath + '.presenter.levelIndex === 1');
    assert.equal(await page.evaluate(gamePath + '.presenter.score'), score + 10);
    if (demo === 'blocks') {
      const next = await verifyAssetState(page, demo, false);
      assert.equal(next.tilePrefabs.includes('blocker'), next.hasFrozenTiles);
      assert.ok(next.hasFrozenTiles);
      result.assetLoading.nextBoard = next;
    }
    result.continueWithOverlaidStar = true;
    await page.waitForFunction(() => Boolean(window.vfxAudit.seen.score));

    const { seen } = await page.evaluate(() => window.vfxAudit);
    result.events = seen;
    const required = ['pick', 'drag', 'matchPreview', 'trayPreview', 'snap', 'blocked', 'combo', 'flight', 'landing',
      'title', 'sparks', 'card', 'score'];
    if (demo === 'freeze') required.push('shards');
    for (const name of required) assert.ok(name in seen, name + ' never drew');
    assert.ok(seen.title <= seen.sparks && seen.sparks < seen.card, 'Expected title, stars, then reward');
    assert.deepEqual(problems, []);
    result.passed = true;
  } catch (error) {
    result.passed = false;
    result.error = error.stack;
    result.scene = await page.evaluate(() => {
      const scene = window.cc?.director?.getScene();
      const node = scene?.getChildByName('Game');
      const loader = node?.getComponent('puzzle-loading');
      const presenter = node?.getComponent('puzzle-game')?.presenter;
      return { name: scene?.name, progress: loader?.fill?.fillRange, attempt: loader?.attempt,
        phase: presenter?.phase, level: presenter?.levelIndex };
    }).catch(() => null);
    process.exitCode = 1;
  } finally {
    const evidence = await page.evaluate(() => window.vfxAudit).catch(() => null);
    if (evidence) {
      result.events = evidence.seen;
      if (!result.audio) result.audio = { cues: evidence.cues, playback: evidence.playback, bufferStarts: evidence.bufferStarts };
      for (const [name, value] of Object.entries(evidence.images)) {
        writeFileSync(join(folder, name + '.png'), value, 'base64');
      }
    }
    result.pageErrors = problems;
    save();
    console.log(demo, JSON.stringify(result));
    await context.close();
  }
}

(async () => {
  const args = ['--no-proxy-server'];
  if (process.env.VFX_HARDWARE_GL !== '1') {
    args.push('--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader');
  }
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args });
  try { for (const demo of requested) await audit(browser, demo); }
  finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
