// @ts-nocheck
import { Mask, ResolutionPolicy, Tween, screen, tween as cc_tween, view } from 'cc';
import * as __req_board_view from './board-view';
import * as __req_completion_view from './completion-view';
import * as __req_puzzle_effects from './puzzle-effects';
import * as __req_level_catalog from './level-catalog';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const BoardView = ((__req_board_view as any).default ?? __req_board_view);
const CompletionView = ((__req_completion_view as any).default ?? __req_completion_view);
const PuzzleEffects = ((__req_puzzle_effects as any).default ?? __req_puzzle_effects);
const { preparePrefabs } = ((__req_level_catalog as any).default ?? __req_level_catalog);

const CONTROL_GAP_PX = 4;
const MAX_CONTROL_GAP = 15;

class PuzzleView {
  constructor(root, config, actions, ui) {
    const { layout, colors, motion } = config;
    this.root = root;
    this.ui = ui;
    this.layout = layout;
    this.colors = colors;
    this.motion = motion;
    this.daylight = layout.backdrop === 'sky';
    this.backdrop = ui.sprite(root, 'Backdrop', layout.backdrop, 0, 0, layout.width, layout.height, colors.white);
    this.game = ui.node('Gameplay', root);
    this.board = new BoardView(this.game, layout.board, colors, motion, ui);
    this.flying = ui.node('Flying letters', this.game, layout.tray.x);
    this.makeTray();
    const { x, y, width, height } = layout.tray;
    this.trayOffset = this.daylight ? -18 : 0;
    this.trayTiles = ui.node('Solved letters', this.game, x, y + this.trayOffset,
      width - 6, height - (this.daylight ? 39 : 8));
    this.trayTiles.active = false;
    const stencil = this.trayTiles.addComponent(Mask);
    stencil.type = Mask.Type.SPRITE_STENCIL;
    stencil.spriteFrame = ui.frames.get('pixel');
    this.trayTiles.setContentSize(width - 6, height - (this.daylight ? 39 : 8));
    this.trayTiles.active = true;
    if (!motion.revealWordTogether) {
      this.tray.setSiblingIndex(0);
      this.trayTiles.setSiblingIndex(1);
    }

    this.effects = new PuzzleEffects(this.game, ui, colors, motion);
    this.board.effectsLayer = this.effects.root;
    this.completion = new CompletionView(root, layout, colors, motion, actions.advance, ui);

    const { stage, score } = layout;
    this.hud = ui.prefab('hud', 'HUD', this.game);
    this.settings = this.makeControl('Settings', stage.settingsX, 'gear');
    const muteBadge = ui.panel(this.settings, 'Muted badge', 0, -stage.height / 2 - 12,
      58, 22, colors.hud, colors.hudBorder);
    ui.text(muteBadge, 'Muted label', 'MUTED', 0, 0, 13, colors.hudInk);
    muteBadge.active = false;
    ui.action(this.settings, () => {
      muteBadge.active = !actions.toggleSound();
    });
    this.reset = this.makeControl('Reset', stage.x, 'reset');
    this.resetButton = ui.action(this.reset, actions.reset);

    this.stageBadge = this.hud.getChildByName('Stage');
    this.stageBadge.x += layout.tray.x;
    this.stageBadge.y += stage.y;
    if (this.daylight) {
      ui.sprite(this.stageBadge, 'Stage plate', 'metal-stage', 0, 0, 146, 49, colors.white).setSiblingIndex(0);
    }
    this.stage = ui.bindLabel(this.stageBadge.getChildByName('Level'), '', stage.font, colors.white);
    this.stage.node.y += 1;
    this.scoreBadge = ui.panel(root, 'Score', score.x, score.y, score.width, score.height,
      colors.hud, colors.hudBorder);
    const scoreIcon = score.icon || (this.daylight ? 'coin' : 'crystal');
    ui.sprite(this.scoreBadge, 'Score icon', scoreIcon, score.iconX, 0, 39, score.iconHeight || 41, colors.white);
    this.score = ui.text(this.scoreBadge, 'Score label', '', score.textX, 0, 24, colors.hudInk);
    if (!this.daylight) {
      this.stage.node.scaleX = 0.84;
      this.score.node.scaleX = 0.90;
    }
    this.buttonFeedback = ui.node('Button feedback', root);
    this.hudPositions = [this.settings, this.reset, this.stageBadge].map(({ x, y }) => ({ x, y }));
    this.trayBaseY = this.tray.y;
    this.fitViewport();
  }

  makeControl(name, x, icon) {
    const { ui, colors } = this;
    const { y, width, height } = this.layout.stage;
    const control = this.hud.getChildByName(name);
    control.setPosition(control.x + x, control.y + y);
    ui.bindSprite(control, this.daylight ? 'button-blue' : 'button-paper', width, height, colors.white);
    ui.bindSprite(control.getChildByName('Control icon'), icon, 30, 31, colors.iconInk);
    return control;
  }

  fitViewport() {
    const { width, height, stage, score, tray, coverViewport } = this.layout;
    const frame = screen.windowSize;
    const isTall = frame.height * width > frame.width * height;
    const widePolicy = coverViewport ? ResolutionPolicy.FIXED_HEIGHT : ResolutionPolicy.SHOW_ALL;
    const policy = isTall ? ResolutionPolicy.FIXED_WIDTH : widePolicy;
    view.setDesignResolutionSize(width, height, policy);

    const visible = view.getVisibleSize();
    const visibleWidth = coverViewport ? visible.width : width;
    const visibleHeight = isTall ? visible.height : height;
    const extraHeight = Math.max(0, visibleHeight - height);
    this.root.setContentSize(visibleWidth, visibleHeight);
    this.root.setPosition(visibleWidth / 2, visibleHeight / 2);
    const hudOffset = extraHeight / 2;
    const [settings, reset, badge] = this.hudPositions;
    this.settings.y = settings.y + hudOffset;
    this.reset.y = reset.y + hudOffset;
    const scale = Math.min(frame.width / width, frame.height / height);
    this.board.minPickSize = this.layout.board.minTouchTarget / scale;
    const gap = Math.min(MAX_CONTROL_GAP, CONTROL_GAP_PX / scale);
    this.reset.x = Math.max(reset.x, settings.x + stage.width + gap);
    this.stageBadge.y = badge.y + hudOffset;
    this.scoreBadge.y = score.y + hudOffset;
    const trayOffset = Math.min(extraHeight * tray.viewportOffset, height / 3);
    this.tray.y = this.trayBaseY + trayOffset;
    this.flying.y = trayOffset;
    this.trayTiles.y = this.tray.y + this.trayOffset;
    this.completion.fitViewport(visibleHeight, visibleWidth);
    if (coverViewport && !this.daylight) {
      const cover = Math.max(visibleWidth / width, visibleHeight / height);
      this.backdrop.setContentSize(width * cover, height * cover);
    } else {
      this.backdrop.setContentSize(visibleWidth, visibleHeight);
    }
  }

  makeTray() {
    const { ui, colors } = this;
    const { x, y, width, height, topicWidth } = this.layout.tray;
    this.tray = ui.prefab('tray', 'Tray', this.game, x, y);
    const body = this.tray.getChildByName('Solved word tray');
    ui.bindSprite(body, this.daylight ? 'tray-light' : 'tray-dark', width, height, colors.white);
    const heading = this.daylight ? body :
      ui.panel(body, 'Topic', 0, -height / 2, topicWidth, 28, colors.hud, colors.rim);
    this.topic = ui.text(heading, 'Topic label', '', 0, this.daylight ? height / 2 - 18 : 0,
      this.daylight ? 21 : 16, colors.topic);
    if (!this.daylight) {
      this.topic.node.scaleX = 0.86;
    }
  }

  showLevel(level, index, board, score) {
    this.preloadLevel(level);
    this.completion.hide();
    this.game.active = true;
    if (this.levelIndex !== undefined && this.levelIndex !== index) {
      this.game.opacity = 232;
      cc_tween(this.game).to(this.motion.levelSeconds, { opacity: 255 }, { easing: 'quadOut' }).start();
    }
    this.levelIndex = index;
    this.resetButton.interactable = true;
    this.flying.destroyAllChildren();
    this.trayTiles.destroyAllChildren();
    this.trayPreview = false;
    this.effects.clear();
    this.stage.string = `LEVEL ${level.number || index + 1}`;
    this.topic.string = level.topic;

    const { result } = this.layout;
    this.trayTileSize = result.tileSize;
    this.trayRowGap = result.rowGap;
    this.setScore(score);
    this.board.show(board, level.pack);
    this.board.updateTiles(board.previewColors());
    this.renderSolvedWords(level.solved || []);
  }

  resultX(index, length) {
    const { tileGap, x } = this.layout.result;
    const pitch = this.trayTileSize + tileGap;
    const lastStart = (this.trayTiles.width - this.trayTileSize) / 2 - (length - 1) * pitch;
    return Math.min(x, lastStart) + index * pitch;
  }

  resultY() {
    return this.layout.result.baseline + this.flying.y - this.trayTiles.y;
  }

  renderSolvedWords(words) {
    const { ui, colors } = this;
    const size = this.trayTileSize;
    words.forEach(({ text, color }, row) => {
      text.split('').forEach((letter, index) => {
        const x = this.resultX(index, text.length);
        const y = this.resultY() + (words.length - row - 1) * this.trayRowGap;
        const tile = ui.sprite(this.trayTiles, 'Solved letter', 'tile-face', x, y,
          size, size * 1.10, colors[color].face);
        ui.text(tile, 'Letter', letter, 0, 2, size * 0.65, colors.white);
        if (index === 0) {
          ui.text(tile, 'Length', String(text.length), size * 0.30, -size * 0.25, 8, colors.white);
        }
      });
    });
  }

  preloadLevel(level) {
    if (level) {this.prepareLevel(level).catch(() => {});}
  }

  prepareLevel(level) {
    return Promise.all([preparePrefabs(level), this.ui.prepareLevel(level)]);
  }

  preloadCompletion() {
    return this.ui.prepareEffect('completion').catch(() => {});
  }

  preloadThaw() {
    if (!this.motion.thawFlight || this.ui.frames.has('ice-shard-0')) {
      return null;
    }
    return this.ui.prepareEffect('ice').catch(() => {});
  }

  setScore(score) {
    this.score.string = String(score);
  }

  boardPosition(index) {
    const { x, y } = this.board.positionFor(index);
    return { x: x + this.board.root.x, y: y + this.board.root.y };
  }

  showFeedback(cue, details) {
    switch (cue) {
      case 'touch':
      case 'blocked':
      case 'snap':
        this.effects.pulseCell(this.boardPosition(details.index), this.board.cellSize, cue);
        break;
      case 'combo': {
        const points = details.tiles.map(({ index }) => this.boardPosition(index));
        this.effects.combo(points, this.board.cellSize, this.colors[details.color].face);
        break;
      }
      case 'button': {
        const button = details.action === 'reset' ? this.reset : this.completion.button;
        this.ui.flashButton(button, this.buttonFeedback, this.colors.white);
        break;
      }
      case 'reward': {
        const label = this.score.node;
        Tween.stopAllByTarget(label);
        const duration = this.motion.rewardPulseSeconds;
        cc_tween(label).to(duration * 0.24, { opacity: 180 }, { easing: 'quadOut' })
          .to(duration * 0.76, { opacity: 255 }, { easing: 'quadOut' }).start();
        break;
      }
      default:
        break;
    }
  }

  previewTray(raised) {
    if (raised === this.trayPreview) {
      return;
    }
    this.trayPreview = raised;
    const offset = raised ? this.trayRowGap : -this.trayRowGap;
    for (const tile of this.trayTiles.children) {
      tile.y += offset;
    }
  }

  animateWord(tiles, { color, thawing, lastWord, refreshBoard, onFlight, onFinished }) {
    this.resetButton.interactable = false;
    const { baseline } = this.layout.result;
    const { wordFlight, thawFlight, linkedWordFlight = wordFlight, lastWordFlight = wordFlight,
      revealWordTogether } = this.motion;
    let timing = tiles.some(({ tile }) => tile.block) ? linkedWordFlight : wordFlight;
    if (lastWord) {
      timing = lastWordFlight;
    }
    if (thawing && thawFlight) {
      timing = thawFlight;
    }
    const { hold, travel, stagger, easing, settleDelay = 0 } = timing;
    this.previewTray(true);
    this.trayPreview = false;

    const anticipation = Math.min(0.09, hold);
    const flights = tiles.map(({ tile, index }, letterIndex) => {
      const { element, edge, cell } = this.board.takeTile(tile.id, index, this.flying, color);
      return { element, edge, cell, tile, x: this.resultX(letterIndex, tiles.length) };
    });
    const land = ({ element, x }) => {
      element.parent = this.trayTiles;
      element.setPosition(x, this.resultY());
    };
    flights.forEach((flight, letterIndex) => {
      const { element, edge, cell, tile, x } = flight;
      const scale = this.trayTileSize / edge;
      const tween = cc_tween(element)
        .to(anticipation * 0.45, { x: cell.x, y: cell.y, scale: tile.block ? 1 : 1.06 }, { easing: 'quadOut' })
        .to(anticipation * 0.55, { scale: 1 }, { easing: 'quadIn' })
        .delay(hold - anticipation + letterIndex * stagger);
      if (letterIndex === 0) {
        tween.call(onFlight);
      }
      tween.to(travel, { x, y: baseline, scale }, { easing });
      if (!revealWordTogether) {
        tween.call(() => land(flight));
      }
      if (letterIndex === flights.length - 1) {
        if (settleDelay) {
          tween.delay(settleDelay);
        }
        tween.call(() => {
          if (revealWordTogether) {
            flights.forEach(land);
          }
          this.resetButton.interactable = true;
          onFinished();
        });
      }
      tween.start();
    });
    if (thawFlight) {
      refreshBoard();
    }
  }

  showCompletion(reward, hasNext, onReady) {
    this.preloadCompletion();
    this.game.active = false;
    this.completion.show(reward, hasNext, onReady, this.levelIndex);
  }
}

module.exports = PuzzleView;

export default module.exports;
