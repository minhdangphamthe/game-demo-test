const PuzzleAudio = require('./puzzle-audio');
const PuzzlePresenter = require('./puzzle-presenter');
const PuzzleView = require('./puzzle-view');
const PuzzleUi = require('./puzzle-ui');
const config = require('./puzzle-config');
const { loadCatalog, preparePrefabs } = require('./level-catalog');
const { loadLevelUpdate } = require('./level-update');

module.exports = cc.Class({
  extends: cc.Component,

  properties: {
    texture: cc.Texture2D,
    levelUpdateUrl: '',
    font: cc.BitmapFont,
    displayFont: cc.BitmapFont,
    displayMetrics: cc.JsonAsset,
  },

  onLoad() {
    if (cc.game.renderType === cc.game.RENDER_TYPE_CANVAS) {
      throw new Error('Word Puzzle requires WebGL.');
    }

    this.audio = new PuzzleAudio(config.sounds, config.music);
    loadCatalog(config.mechanics).then(async (levels) => {
      await Promise.all([preparePrefabs(levels[0], true), PuzzleUi.prepareSkins(levels[0])]);
      if (!cc.isValid(this, true)) {
        return;
      }
      this.openBoard({ ...config, levels });
    }).catch((error) => {
      cc.error(error);
      if (cc.isValid(this, true)) {
        cc.director.loadScene('loading');
      }
    });
  },

  openBoard(settings) {
    const displayMetrics = this.displayMetrics && this.displayMetrics.json;
    const ui = new PuzzleUi(this.texture, this.font, config.motion, this.displayFont, displayMetrics);
    this.view = new PuzzleView(this.node, settings, {
      reset: () => this.presenter.reset(),
      advance: () => this.presenter.advance(),
      toggleSound: () => this.audio.toggle(),
    }, ui);
    this.presenter = new PuzzlePresenter(settings, this.view, (cue, details) => {
      if (cue === 'button') {
        this.audio.startMusic();
      }
      this.view.showFeedback(cue, details);
      this.audio.play(cue);
    });
    this.scheduleOnce(() => {
      loadLevelUpdate(this.levelUpdateUrl, settings, (levels, version) => {
        if (cc.isValid(this, true)) {
          this.presenter.updateLevels(levels, version);
        }
      });
    });
  },

  onEnable() {
    const { TOUCH_START, TOUCH_MOVE, TOUCH_END, TOUCH_CANCEL } = cc.Node.EventType;
    this.node.on(TOUCH_START, this.onTouchStart, this);
    this.node.on(TOUCH_MOVE, this.onTouchMove, this);
    this.node.on(TOUCH_END, this.onTouchEnd, this);
    this.node.on(TOUCH_CANCEL, this.onTouchCancel, this);
    cc.game.on(cc.game.EVENT_HIDE, this.cancelDrag, this);
    cc.view.on('canvas-resize', this.onResize, this);
  },

  onDisable() {
    const { TOUCH_START, TOUCH_MOVE, TOUCH_END, TOUCH_CANCEL } = cc.Node.EventType;
    this.node.off(TOUCH_START, this.onTouchStart, this);
    this.node.off(TOUCH_MOVE, this.onTouchMove, this);
    this.node.off(TOUCH_END, this.onTouchEnd, this);
    this.node.off(TOUCH_CANCEL, this.onTouchCancel, this);
    cc.game.off(cc.game.EVENT_HIDE, this.cancelDrag, this);
    cc.view.off('canvas-resize', this.onResize, this);
    this.cancelDrag();
  },

  onDestroy() {
    this.audio.dispose();
    if (this.presenter) {
      this.presenter.phase = 'disposed';
    }
  },

  onResize() {
    this.cancelDrag();
    if (this.view) {
      this.view.fitViewport();
    }
  },

  onTouchStart(event) {
    if (!this.presenter) {
      return;
    }
    this.audio.startMusic();
    this.presenter.beginDrag(event.getID(), event.getLocation());
  },

  onTouchMove(event) {
    if (this.presenter) {
      this.presenter.moveDrag(event.getID(), event.getLocation());
    }
  },

  onTouchEnd(event) {
    if (!this.presenter) {
      return;
    }
    this.onTouchMove(event);
    this.presenter.endDrag(event.getID(), false, event.getLocation());
  },

  onTouchCancel(event) {
    if (this.presenter) {
      this.presenter.endDrag(event.getID(), true);
    }
  },

  cancelDrag() {
    if (this.presenter) {
      this.presenter.cancelDrag();
    }
  },
});
