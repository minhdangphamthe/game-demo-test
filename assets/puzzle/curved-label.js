module.exports = cc.Class({
  extends: cc.Component,

  setText(text, font, metrics, size, rise, color) {
    this.node.destroyAllChildren();
    const scale = size / font.fontSize;
    const glyphs = Array.from(text, (character) => ({
      character,
      width: (metrics[character] || metrics['?']) * scale,
    }));
    const halfWidth = glyphs.reduce((sum, { width }) => sum + width, 0) / 2;
    let left = -halfWidth;
    for (const { character, width } of glyphs) {
      if (character !== ' ') {
        const x = left + width / 2;
        const relative = x / halfWidth;
        const glyph = new cc.Node('Glyph');
        glyph.setPosition(x, rise * (1 - relative * relative));
        glyph.angle = Math.atan(-2 * rise * relative / halfWidth) * 180 / Math.PI;
        glyph.color = cc.color().fromHEX(color);
        const label = glyph.addComponent(cc.Label);
        label.font = font;
        label.fontSize = size;
        label.lineHeight = Math.ceil(size * 1.18);
        label.string = character;
        this.node.addChild(glyph);
      }
      left += width;
    }
  },
});
