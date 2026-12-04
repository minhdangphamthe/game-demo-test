const regions = require('./sprite-regions');
const assets = require('./puzzle-assets');
const { instantiatePrefab } = require('./level-catalog');

const insets = {
  rounded: [12, 12, 12],
  button: [12, 12, 12],
  'continue-button': [27, 27, 27],
  'tray-light': [38, 18, 18],
  'tray-dark': [18, 18, 18],
  'board-dark': [11, 11, 11],
};

class PuzzleUi {
  constructor(texture, font, motion, displayFont, displayMetrics) {
    this.frames = new Map();
    this.pending = new Map();
    this.sheets = new Map();
    this.authoredFrames = new WeakMap();
    this.font = font;
    this.displayFont = displayFont || font;
    this.displayMetrics = displayMetrics;
    this.motion = motion;
    const effects = regions.effects || {};
    const deferred = new Set(Object.values(effects).flatMap((frames) => Object.keys(frames)));
    this.addSheet(texture, Object.fromEntries(Object.entries(regions.ui).filter(([name]) => !deferred.has(name))));
  }

  addSheet(texture, entries) {
    for (const [name, [x, y, width, height]] of Object.entries(entries)) {
      const frame = new cc.SpriteFrame(texture, cc.rect(x, y, width, height), false, cc.v2(), cc.size(width, height));
      if (insets[name]) {
        const [top, bottom, sides] = insets[name];
        frame.insetTop = top;
        frame.insetBottom = bottom;
        frame.insetLeft = frame.insetRight = sides;
      }
      this.frames.set(name, frame);
    }
    for (const [sprite, name] of this.pending) {
      const frame = this.frames.get(name);
      if (!cc.isValid(sprite, true)) {
        this.pending.delete(sprite);
      } else if (frame) {
        sprite.spriteFrame = frame;
        this.pending.delete(sprite);
      }
    }
  }

  static levelSkins(level) {
    const result = [];
    if (level && regions.ice && level.board.some((row) => row.some((cell) => cell === '#' || (cell && cell.freeze)))) {
      result.push('ice');
    }
    if (level && regions.blocks && level.blocks && level.blocks.length) {
      result.push('blocks');
    }
    return result;
  }

  static prepareSkins(level) {
    return Promise.all(PuzzleUi.levelSkins(level).map((name) =>
      assets.load('skins/' + name, cc.Texture2D)));
  }

  prepareLevel(level) {
    const iceEffects = new Set(Object.keys((regions.effects && regions.effects.ice) || {}));
    return Promise.all(PuzzleUi.levelSkins(level).map((name) => {
      const entries = Object.fromEntries(Object.entries(regions[name]).filter(([key]) => !iceEffects.has(key)));
      return this.loadSheet('skins/' + name, entries);
    }));
  }

  loadSheet(path, entries) {
    if (!this.sheets.has(path)) {
      const cached = assets.get(path, cc.Texture2D);
      const ready = cached ? Promise.resolve(this.addSheet(cached, entries)) :
        assets.load(path, cc.Texture2D).then((texture) => this.addSheet(texture, entries));
      this.sheets.set(path, ready.catch((error) => {
        this.sheets.delete(path);
        throw error;
      }));
    }
    return this.sheets.get(path);
  }

  prepareEffect(group) {
    const entries = regions.effects && regions.effects[group];
    return entries ? this.loadSheet('vfx/' + group, entries) : Promise.resolve();
  }

  setFrame(element, name, fallback) {
    const sprite = element.getComponent(cc.Sprite);
    const authored = this.authoredFrames.get(sprite);
    const frame = authored && authored.name === name ? authored.frame : this.frames.get(name);
    sprite.spriteFrame = frame || this.frames.get(fallback);
    if (!frame) {
      this.pending.set(sprite, name);
    } else {
      this.pending.delete(sprite);
    }
  }

  node(name, parent, x = 0, y = 0, width = 0, height = 0) {
    const element = new cc.Node(name);
    element.setPosition(x, y);
    element.setContentSize(width, height);
    parent.addChild(element);
    return element;
  }

  prefab(kind, name, parent, x = 0, y = 0, width, height, pack) {
    const element = instantiatePrefab(kind, pack);
    element.name = name;
    element.setPosition(element.x + x, element.y + y);
    if (width !== undefined) {
      element.setContentSize(width, height);
    }
    parent.addChild(element);
    return element;
  }

  sprite(parent, name, texture, x, y, width, height, fill, fallback) {
    const element = this.node(name, parent, x, y);
    return this.bindSprite(element, texture, width, height, fill, fallback);
  }

  bindSprite(element, texture, width, height, fill, fallback) {
    const sprite = element.getComponent(cc.Sprite) || element.addComponent(cc.Sprite);
    if (sprite.spriteFrame) {this.authoredFrames.set(sprite, { name: texture, frame: sprite.spriteFrame });}
    sprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
    this.setFrame(element, texture, fallback);
    sprite.type = insets[texture]
      ? cc.Sprite.Type.SLICED : cc.Sprite.Type.SIMPLE;
    element.setContentSize(width, height);
    this.tint(element, fill);
    return element;
  }

  tint(element, fill) {
    element.color = cc.color().fromHEX(fill);
  }

  panel(parent, name, x, y, width, height, fill, border, texture = 'rounded') {
    return this.bindPanel(this.node(name, parent, x, y), width, height, fill, border, texture);
  }

  bindPanel(panel, width, height, fill, border, texture = 'rounded') {
    if (!border) {
      return this.bindSprite(panel, texture, width, height, fill);
    }

    this.bindSprite(panel, 'rounded', width, height, border);
    const inner = panel.getChildByName('Fill') || this.node('Fill', panel);
    this.bindSprite(inner, texture, width - 3, height - 3, fill);
    return panel;
  }

  text(parent, name, value, x, y, size, fill, font = this.font) {
    const element = new cc.Node(name);
    element.setPosition(x, y);
    const label = this.bindLabel(element, value, size, fill, font);
    parent.addChild(element);
    return label;
  }

  bindLabel(element, value, size, fill, font = this.font) {
    this.tint(element, fill);
    const label = element.getComponent(cc.Label) || element.addComponent(cc.Label);
    if (!(label.font instanceof cc.BitmapFont)) {
      label.font = font;
    }
    label.fontSize = size;
    label.lineHeight = Math.ceil(size * 1.18);
    label.string = value;
    return label;
  }

  pulse(element, duration, scale) {
    cc.Tween.stopAllByTarget(element);
    element.scale = 1;
    cc.tween(element).to(duration * 0.38, { scale }, { easing: 'quadOut' })
      .to(duration * 0.62, { scale: 1 }, { easing: 'backOut' }).start();
  }

  flashButton(button, layer, color) {
    const center = button.convertToWorldSpaceAR(cc.v2());
    const { x, y } = layer.convertToNodeSpaceAR(center);
    const flash = this.sprite(layer, button.name + ' confirmation', 'rounded', x, y, button.width, button.height, color);
    flash.opacity = 120;
    cc.tween(flash).to(this.motion.buttonFlashSeconds, { scale: 1.16, opacity: 0 }, { easing: 'quadOut' })
      .call(() => flash.destroy()).start();
  }

  action(element, invoke) {
    const button = element.addComponent(cc.Button);
    const target = element.getChildByName('Fill') || element;
    const normal = target.color.clone();
    button.target = target;
    button.duration = this.motion.buttonTransitionSeconds;
    button.normalColor = normal;
    button.hoverColor = normal.lerp(cc.Color.WHITE, 0.13);
    button.pressedColor = normal.lerp(cc.Color.BLACK, 0.26);
    button.disabledColor = normal.lerp(cc.Color.BLACK, 0.42);
    button.transition = cc.Button.Transition.COLOR;
    element.on('click', invoke);
    return button;
  }
}

module.exports = PuzzleUi;
