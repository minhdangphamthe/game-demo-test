const regions = require('./sprite-regions');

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
    this.loading = new Set();
    this.font = font;
    this.displayFont = displayFont || font;
    this.displayMetrics = displayMetrics;
    this.motion = motion;
    this.addSheet(texture, regions.ui);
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

  preloadLevel(level) {
    PuzzleUi.levelSkins(level).forEach((name) => this.preloadSkin(name));
  }

  preloadSkin(name) {
    if (this.loading.has(name) || !regions[name]) {
      return;
    }

    this.loading.add(name);
    const path = 'skins/' + name;
    const cached = cc.resources.get(path, cc.Texture2D);
    if (cached) {
      this.addSheet(cached, regions[name]);
      return;
    }
    cc.resources.load(path, cc.Texture2D, (error, texture) => {
      if (error) {
        this.loading.delete(name);
        return;
      }
      this.addSheet(texture, regions[name]);
    });
  }

  setFrame(element, name, fallback) {
    const sprite = element.getComponent(cc.Sprite);
    const frame = this.frames.get(name);
    sprite.spriteFrame = frame || this.frames.get(fallback);
    if (!frame && fallback) {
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

  sprite(parent, name, texture, x, y, width, height, fill, fallback) {
    const element = this.node(name, parent, x, y);
    const sprite = element.addComponent(cc.Sprite);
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
    if (!border) {
      return this.sprite(parent, name, texture, x, y, width, height, fill);
    }

    const panel = this.sprite(parent, name, 'rounded', x, y, width, height, border);
    this.sprite(panel, 'Fill', texture, 0, 0, width - 3, height - 3, fill);
    return panel;
  }

  text(parent, name, value, x, y, size, fill, font = this.font) {
    const element = new cc.Node(name);
    element.setPosition(x, y);
    this.tint(element, fill);
    const label = element.addComponent(cc.Label);
    label.font = font;
    label.fontSize = size;
    label.lineHeight = Math.ceil(size * 1.18);
    label.string = value;
    parent.addChild(element);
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
