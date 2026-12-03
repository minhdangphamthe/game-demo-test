const GAME_SCENE = 'basic-gameplay';
const WIDTH = 480;
const HEIGHT = 856;

module.exports = cc.Class({
  extends: cc.Component,

  onLoad() {
    cc.view.setDesignResolutionSize(WIDTH, HEIGHT, cc.ResolutionPolicy.SHOW_ALL);
    this.node.setContentSize(WIDTH, HEIGHT);
    this.node.setPosition(WIDTH / 2, HEIGHT / 2);

    this.texture = new cc.Texture2D();
    this.texture.initWithData(new Uint8Array([255, 255, 255, 255]), cc.Texture2D.PixelFormat.RGBA8888, 1, 1);
    this.pixel = new cc.SpriteFrame(this.texture);
    this.text('WORD PUZZLE', 40, 42, '#F1F8F3');
    this.rect(0, -24, 208, 6, '#36555A');
    this.fill = this.rect(-104, -24, 0, 6, '#8EE4BF');
    this.fill.anchorX = 0;
    this.status = this.text('LOADING', 15, -53, '#B4CBC3');

    this.node.on(cc.Node.EventType.TOUCH_END, () => {
      if (this.failed) {
        this.loadGame();
      }
    }, this);
  },

  start() {
    this.scheduleOnce(this.loadGame);
  },

  loadGame() {
    this.failed = false;
    this.fill.width = 0;
    this.status.string = 'LOADING';
    const started = cc.director.preloadScene(GAME_SCENE, (done, total) => {
      if (cc.isValid(this, true) && total) {
        this.fill.width = Math.max(this.fill.width, 208 * done / total);
      }
    }, (error) => {
      if (!cc.isValid(this, true)) {
        return;
      }
      if (error) {
        this.showRetry();
        return;
      }

      this.fill.width = 208;
      if (!cc.director.loadScene(GAME_SCENE, (loadError) => {
        if (loadError && cc.isValid(this, true)) {
          this.showRetry();
        }
      })) {
        this.showRetry();
      }
    });
    if (started === null) {
      this.showRetry();
    }
  },

  showRetry() {
    this.failed = true;
    this.status.string = 'TAP TO RETRY';
  },

  rect(x, y, width, height, color) {
    const node = new cc.Node();
    node.setPosition(x, y);
    this.node.addChild(node);
    node.color = cc.color().fromHEX(color);
    const sprite = node.addComponent(cc.Sprite);
    sprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
    sprite.spriteFrame = this.pixel;
    node.setContentSize(width, height);
    return node;
  },

  text(value, size, y, color) {
    const node = new cc.Node();
    node.y = y;
    node.color = cc.color().fromHEX(color);
    this.node.addChild(node);
    const label = node.addComponent(cc.Label);
    label.fontSize = size;
    label.lineHeight = size + 5;
    label.string = value;
    return label;
  },

  onDestroy() {
    this.pixel.destroy();
    this.texture.destroy();
  },
});
