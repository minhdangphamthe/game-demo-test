class PuzzleUi {
  constructor(frames, font) {
    this.frames = new Map(frames.map((frame) => [frame.name, frame]));
    this.font = font;
  }

  node(name, parent, x = 0, y = 0, width = 0, height = 0) {
    const element = new cc.Node(name);
    element.setPosition(x, y);
    element.setContentSize(width, height);
    parent.addChild(element);
    return element;
  }

  sprite(parent, name, texture, x, y, width, height, fill) {
    const element = this.node(name, parent, x, y);
    const sprite = element.addComponent(cc.Sprite);
    sprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
    sprite.spriteFrame = this.frames.get(texture);
    sprite.type = texture === 'rounded' ? cc.Sprite.Type.SLICED : cc.Sprite.Type.SIMPLE;
    element.setContentSize(width, height);
    this.tint(element, fill);
    return element;
  }

  tint(element, fill) {
    element.color = cc.color().fromHEX(fill);
  }

  panel(parent, name, x, y, width, height, fill, border) {
    if (!border) {
      return this.sprite(parent, name, 'rounded', x, y, width, height, fill);
    }

    const panel = this.sprite(parent, name, 'rounded', x, y, width, height, border);
    this.sprite(panel, 'Fill', 'rounded', 0, 0, width - 3, height - 3, fill);
    return panel;
  }

  text(parent, name, value, x, y, size, fill) {
    const element = this.node(name, parent, x, y);
    this.tint(element, fill);
    const label = element.addComponent(cc.Label);
    label.font = this.font;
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

  action(element, invoke) {
    const button = element.addComponent(cc.Button);
    button.transition = cc.Button.Transition.SCALE;
    button.target = element;
    button.zoomScale = 0.94;
    element.on('click', invoke);
    return button;
  }
}

module.exports = PuzzleUi;
