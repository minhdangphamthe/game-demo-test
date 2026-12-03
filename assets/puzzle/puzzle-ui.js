class PuzzleUi {
  constructor(frames, font, motion) {
    this.frames = new Map(frames.map((frame) => [frame.name, frame]));
    this.font = font;
    this.motion = motion;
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
