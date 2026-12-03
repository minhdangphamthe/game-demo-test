function node(name, parent, x = 0, y = 0, width = 0, height = 0) {
  const element = new cc.Node(name);
  element.setPosition(x, y);
  element.setContentSize(width, height);
  parent.addChild(element);
  return element;
}

function color(hex) {
  return cc.color().fromHEX(hex);
}

function roundRect(graphics, x, y, width, height, radius, fill, stroke) {
  if (stroke) {
    const borderWidth = 1.5;
    graphics.roundRect(x, y, width, height, radius);
    graphics.fillColor = color(stroke);
    graphics.fill();
    graphics.roundRect(x + borderWidth, y + borderWidth, width - borderWidth * 2,
      height - borderWidth * 2, Math.max(0, radius - borderWidth));
  } else {
    graphics.roundRect(x, y, width, height, radius);
  }
  graphics.fillColor = color(fill);
  graphics.fill();
}

function panel(parent, name, x, y, width, height, radius, fill, stroke) {
  const element = node(name, parent, x, y, width, height);
  const graphics = element.addComponent(cc.Graphics);
  roundRect(graphics, -width / 2, -height / 2, width, height, radius, fill, stroke);
  return element;
}

function text(parent, name, value, x, y, size, fill) {
  const element = node(name, parent, x, y);
  element.color = color(fill);
  const label = element.addComponent(cc.Label);
  label.fontFamily = 'Arial';
  label.fontSize = size;
  label.lineHeight = Math.ceil(size * 1.18);
  label.enableBold = true;
  label.string = value;
  return label;
}

function action(element, invoke) {
  const button = element.addComponent(cc.Button);
  button.transition = cc.Button.Transition.SCALE;
  button.target = element;
  button.zoomScale = 0.94;
  element.on('click', invoke);
  return button;
}

function diamond(graphics, x, y, radius, fill) {
  graphics.moveTo(x, y + radius);
  graphics.lineTo(x + radius * 0.72, y);
  graphics.lineTo(x, y - radius);
  graphics.lineTo(x - radius * 0.72, y);
  graphics.close();
  graphics.fillColor = color(fill);
  graphics.fill();
}

module.exports = { action, color, diamond, node, panel, roundRect, text };
