class PuzzleEffects {
  constructor(parent, ui, colors, motion) {
    this.ui = ui;
    this.colors = colors;
    this.motion = motion;
    this.root = ui.node('Gameplay effects', parent);
  }

  clear() {
    this.root.destroyAllChildren();
  }

  pulseCell({ x, y }, size, cue) {
    const { white, mint, coral } = this.colors;
    const pulses = {
      touch: ['Touch pulse', white],
      blocked: ['Blocked pulse', coral.face],
      snap: ['Drop pulse', mint.face],
    };
    const [name, color] = pulses[cue];
    const ring = this.ui.sprite(this.root, name, 'pulse', x, y, size, size, color);
    ring.scale = 0.96;
    ring.opacity = 245;
    cc.tween(ring).to(this.motion.pressSeconds, { scale: 1.30, opacity: 0 }, { easing: 'quadOut' })
      .call(() => ring.destroy()).start();
  }

  match(points, color) {
    const center = points.reduce((sum, { x, y }) => ({ x: sum.x + x, y: sum.y + y }), { x: 0, y: 0 });
    center.x /= points.length;
    center.y /= points.length;

    for (let index = 0; index < this.motion.matchSparkCount; index += 1) {
      const angle = index * Math.PI * 2 / this.motion.matchSparkCount;
      const distance = this.motion.matchSparkDistance * (index % 2 === 0 ? 1 : 0.68);
      const tint = index % 3 === 0 ? this.colors.white : color;
      const spark = this.ui.sprite(this.root, 'Match spark', 'diamond', center.x, center.y, 12, 16, tint);
      spark.angle = index * 26;
      cc.tween(spark).to(this.motion.matchSparkSeconds, {
        x: center.x + Math.cos(angle) * distance,
        y: center.y + Math.sin(angle) * distance,
        opacity: 0,
        scale: 0.55,
      }, { easing: 'quadOut' }).call(() => spark.destroy()).start();
    }
  }

  combo(count, y) {
    const label = this.ui.text(this.root, 'Combo label', 'COMBO x' + count, 0, y,
      27, this.colors.amber.face).node;
    label.scale = 0.76;
    const { comboSeconds } = this.motion;
    cc.tween(label)
      .to(comboSeconds * 0.22, { scale: 1 }, { easing: 'backOut' })
      .delay(comboSeconds * 0.43)
      .to(comboSeconds * 0.35, { y: y + 32, opacity: 0 }, { easing: 'quadIn' })
      .call(() => label.destroy()).start();
  }
}

module.exports = PuzzleEffects;
