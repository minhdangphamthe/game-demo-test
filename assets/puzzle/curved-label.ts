// @migrator-preserve
import { Component, Label, Node, _decorator, color as cc_color } from 'cc';
import '../default-assets-2d/scripts/legacy-node-compat';
const { ccclass, property } = _decorator;

@ccclass('curved-label')
export default class CurvedLabel extends Component {
    // 2.x cc.Class instances accepted ad-hoc fields; keep that flexibility while porting.
    [key: string]: any;

    setText (text: string, font, metrics, size, rise, color) {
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
          const glyph = new Node('Glyph');
          glyph.setPosition(x, rise * (1 - relative * relative));
          glyph.angle = Math.atan(-2 * rise * relative / halfWidth) * 180 / Math.PI;
          glyph.color = cc_color().fromHEX(color);
          const label = glyph.addComponent(Label);
          label.font = font;
          label.fontSize = size;
          label.lineHeight = Math.ceil(size * 1.18);
          label.string = character;
          this.node.addChild(glyph);
        }
        left += width;
      }
    }
}
