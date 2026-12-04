const PuzzleUi = require('./puzzle-ui');
const { mechanics } = require('./puzzle-config');
const { loadCatalog, preparePrefabs } = require('./level-catalog');

const GAME_SCENE = 'basic-gameplay';
const WIDTH = 480;
const HEIGHT = 856;
const BAR_WIDTH = 224;
const PROGRESS_PER_SECOND = 6;

module.exports = cc.Class({
  extends: cc.Component,

  properties: {
    font: cc.BitmapFont,
  },

  onLoad() {
    if (cc.game.renderType !== cc.game.RENDER_TYPE_WEBGL) {
      throw new Error('Word Puzzle requires WebGL.');
    }
    cc.view.setDesignResolutionSize(WIDTH, HEIGHT, cc.ResolutionPolicy.SHOW_ALL);
    this.node.setContentSize(WIDTH, HEIGHT);
    this.node.setPosition(WIDTH / 2, HEIGHT / 2);

    this.pixel = new cc.SpriteFrame(this.font.spriteFrame.getTexture(), cc.rect(0, 0, 2, 2));
    this.logo = this.text('WORD PUZZLE', 42, 42, '#F1F8F3');
    this.logo.node.name = 'Word Puzzle Logo';
    this.bar('Loading track', '#36555A');
    this.fill = this.bar('Loading fill', '#8EE4BF');
    this.fill.type = cc.Sprite.Type.FILLED;
    this.fill.fillType = cc.Sprite.FillType.HORIZONTAL;
    this.fill.fillStart = 0;
    this.fill.fillRange = 0;
    this.status = this.text('LOADING... 0%', 22, -54, '#F1F8F3');
    this.status.node.name = 'Loading status';

    this.node.on(cc.Node.EventType.TOUCH_END, () => {
      if (this.failed) {
        this.loadGame();
      }
    }, this);
  },

  start() {
    this.loadGame();
  },

  loadGame() {
    const attempt = (this.attempt || 0) + 1;
    this.attempt = attempt;
    const current = () => cc.isValid(this, true) && this.attempt === attempt;
    this.failed = false;
    this.progress = 0;
    this.targetProgress = 0;
    this.readyScene = null;
    this.fill.fillRange = 0;
    this.status.string = 'LOADING... 0%';

    const bundle = cc.assetManager.getBundle('main');
    if (!bundle) {
      this.showRetry();
      return;
    }

    const scene = new Promise((resolve, reject) => {
      bundle.loadScene(GAME_SCENE, {}, (done, total) => {
        if (current() && total > 0) {
          this.targetProgress = Math.max(this.targetProgress, Math.min(0.99, done / total));
        }
      }, (error, loaded) => error ? reject(error) : resolve(loaded));
    });
    const level = loadCatalog(mechanics).then(([first]) =>
      Promise.all([preparePrefabs(first, true), PuzzleUi.prepareSkins(first)]));
    Promise.all([scene, level]).then(([loaded]) => {
      if (current()) {
        this.readyScene = loaded;
        this.targetProgress = 1;
      }
    }).catch(() => {
      if (current()) {
        this.showRetry();
      }
    });
  },

  update(dt) {
    if (this.failed || this.progress >= this.targetProgress) {
      return;
    }

    this.progress = Math.min(this.targetProgress, this.progress + dt * PROGRESS_PER_SECOND);
    this.fill.fillRange = this.progress;
    this.status.string = `LOADING... ${Math.floor(this.progress * 100)}%`;
    if (this.progress === 1 && this.readyScene) {
      cc.director.runScene(this.readyScene);
      this.readyScene = null;
    }
  },

  showRetry() {
    this.failed = true;
    this.status.string = 'TAP TO RETRY';
  },

  bar(name, color) {
    const node = new cc.Node(name);
    node.setPosition(0, -23);
    this.node.addChild(node);
    node.color = cc.color().fromHEX(color);
    const sprite = node.addComponent(cc.Sprite);
    sprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
    sprite.spriteFrame = this.pixel;
    node.setContentSize(BAR_WIDTH, 8);
    return sprite;
  },

  text(value, size, y, color) {
    const node = new cc.Node();
    node.y = y;
    node.color = cc.color().fromHEX(color);
    const label = node.addComponent(cc.Label);
    label.font = this.font;
    label.fontSize = size;
    label.lineHeight = Math.ceil(size * 1.18);
    label.string = value;
    this.node.addChild(node);
    return label;
  },

  onDestroy() {
    this.pixel.destroy();
  },
});
