// @ts-nocheck
import { Tween, tween } from 'cc';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const CELL_FEEDBACK = {
  touch: { name: 'Pick flash', from: 0.88, to: 1.03, opacity: 84, duration: 0.55 },
  blocked: { name: 'Blocked flash', from: 0.96, to: 1.02, opacity: 115, duration: 0.60 },
  snap: { name: 'Snap flash', from: 0.83, to: 1.13, opacity: 123, duration: 0.72 },
};

class PuzzleEffects {
  constructor(parent, ui, colors, motion) {
    this.ui = ui;
    this.colors = colors;
    this.motion = motion;
    this.root = ui.node('Gameplay effects', parent);
  }

  clear() {
    this.root.children.forEach((node) => Tween.stopAllByTarget(node));
    this.root.destroyAllChildren();
  }

  pulseCell({ x, y }, size, cue) {
    this.ui.prepareEffect('feedback').catch(() => {});
    const { white, mint, coral } = this.colors;
    const style = CELL_FEEDBACK[cue];
    const color = cue === 'blocked' ? coral.face : cue === 'snap' ? mint.face : white;
    const ring = this.ui.sprite(this.root, style.name, 'pulse', x, y, size, size, color);
    ring.scale = style.from;
    ring.opacity = style.opacity;
    tween(ring).to(this.motion.pressSeconds * style.duration, { scale: style.to, opacity: 0 },
      { easing: 'quadOut' }).call(() => ring.destroy()).start();
  }

  combo(points, size, color) {
    this.ui.prepareEffect('feedback').catch(() => {});
    const duration = this.motion.comboSeconds;
    points.forEach(({ x, y }, index) => {
      const offset = (index % 2 ? 1 : -1) * size * 0.28;
      const glint = this.ui.sprite(this.root, 'Combo glint', 'glint', x + offset, y + size * 0.22,
        size * 0.23, size * 0.23, color);
      glint.opacity = 0;
      glint.scale = 0.55;
      tween(glint).delay(Math.min(index, 3) * 0.015)
        .to(duration * 0.26, { scale: 1, opacity: 200 }, { easing: 'quadOut' })
        .to(duration * 0.74, { y: glint.y + size * 0.15, scale: 0.55, opacity: 0 }, { easing: 'quadIn' })
        .call(() => glint.destroy()).start();
    });
  }
}

module.exports = PuzzleEffects;

export default module.exports;
