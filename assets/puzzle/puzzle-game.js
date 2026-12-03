const PuzzleAudio = require('./puzzle-audio');
const PuzzlePresenter = require('./puzzle-presenter');
const PuzzleView = require('./puzzle-view');
const config = require('./puzzle-config');

module.exports = cc.Class({
  extends: cc.Component,

  onLoad() {
    const view = new PuzzleView(this.node, config, {
      reset: () => this.presenter.reset(),
      advance: () => this.presenter.advance(),
    });
    this.audio = new PuzzleAudio(config.sounds);
    this.presenter = new PuzzlePresenter(config, view, this.audio);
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
  },

  onResize() {
    this.cancelDrag();
    this.presenter.view.fitViewport();
  },

  onTouchStart(event) {
    this.presenter.beginDrag(event.getID(), event.getLocation());
  },

  onTouchMove(event) {
    this.presenter.moveDrag(event.getID(), event.getLocation());
  },

  onTouchEnd(event) {
    this.onTouchMove(event);
    this.presenter.endDrag(event.getID());
  },

  onTouchCancel(event) {
    this.presenter.endDrag(event.getID(), true);
  },

  cancelDrag() {
    this.presenter.endDrag(this.presenter.pointerId, true);
  },
});
