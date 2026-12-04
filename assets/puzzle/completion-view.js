const CurvedLabel = require('./curved-label');

class CompletionView {
  constructor(parent, layout, colors, motion, onContinue, ui) {
    this.ui = ui;
    this.root = ui.node('Completion', parent);
    this.root.active = false;
    this.layout = layout.completion;
    this.motion = motion;
    this.colors = colors;

    this.daylight = layout.backdrop === 'sky';
    this.centerX = layout.tray.x;
    this.shade = ui.sprite(this.root, 'Completion backdrop', this.daylight ? 'night' : 'pixel',
      0, 0, layout.width, layout.height, this.daylight ? colors.white : '#000000');
    if (!this.daylight) {
      this.shade.opacity = 207;
    }

    const { cardWidth, cardHeight } = this.layout;
    this.title = ui.node('Title', this.root);
    if (this.daylight) {
      ui.sprite(this.title, 'Banner', 'banner', 0, 0, 316, 64, colors.white);
    } else {
      ui.sprite(this.title, 'Title rule', 'pixel', 0, -26, 310, 1, '#A58F91');
    }
    const titleText = ui.node('Completion title', this.title, 0, 4).addComponent(CurvedLabel);
    titleText.setText('LEVEL COMPLETED', ui.displayFont, ui.displayMetrics, 24, this.layout.titleRise, colors.white);

    this.card = ui.panel(this.root, 'Reward card', 0, 0, cardWidth, cardHeight,
      this.daylight ? colors.hud : '#141131', this.daylight ? colors.border : '#8D82DE');
    ui.sprite(this.card, 'Reward heading', 'reward-title', 0, cardHeight / 2,
      this.daylight ? 240 : 294, 62, colors.white);
    ui.text(this.card, 'Reward label', 'YOU EARNED', 0, cardHeight / 2, 29, colors.white);
    if (!this.daylight) {
      this.rewardLight = ui.sprite(this.card, 'Reward glow', 'reward-light', 0, 20, 390, 299, colors.white);
    }
    this.badge = ui.node('Reward badge', this.card, 0, 10);
    for (const [x, y, size] of [[-17, -13, 38], [13, 16, 44], [21, -19, 34], [-22, 16, 43]]) {
      ui.sprite(this.badge, 'Reward icon', this.daylight ? 'coin' : 'crystal',
        x, y, size, size, colors.white);
    }
    const points = ui.panel(this.card, 'Reward amount', 0, -cardHeight * 0.30, 134, 35,
      this.daylight ? colors.hudBorder : '#27145B');
    ui.sprite(points, 'Reward currency', this.daylight ? 'coin' : 'crystal', -42, 0, 33, 35, colors.white);
    this.reward = ui.text(points, 'Awarded points', '', 7, 0, 23, colors.white);

    this.button = ui.sprite(this.root, 'Continue', 'rounded', 0, 0, 295, 83, '#443A4E');
    ui.sprite(this.button, 'Rim', 'rounded', 0, 0, 284, 73, '#EFF7E9');
    ui.sprite(this.button, 'Fill', 'button', 0, 0, 278, 69, '#36C793');
    ui.text(this.button, 'Continue label', 'CONTINUE', 0, 2, 32, colors.white);
    this.continueButton = ui.action(this.button, onContinue);
    this.sparks = ui.node('Completion sparks', this.root);
  }

  fitViewport(height) {
    const { titleYRatio, cardYRatio, buttonYRatio } = this.layout;
    this.shade.height = height;
    this.title.setPosition(this.centerX, titleYRatio * height);
    this.card.setPosition(this.centerX, cardYRatio * height);
    this.button.setPosition(this.centerX, buttonYRatio * height);
  }

  show(reward, hasNext, onReady, levelIndex) {
    const { completionDelay, panelSeconds, continueRevealDelay } = this.motion;
    this.root.active = true;
    this.title.scale = this.layout.titleStartScale || 0.86;
    this.card.opacity = 0;
    this.card.scale = 0.90;
    this.button.active = false;
    this.button.opacity = 0;
    this.continueButton.interactable = false;
    this.reward.string = `+${reward}`;

    this.title.opacity = 255;
    cc.tween(this.title).delay(this.layout.titlePause || 0)
      .to(panelSeconds, { scale: 1 }, { easing: 'quadOut' }).start();
    this.emitSparks(levelIndex);
    if (this.rewardLight) {
      this.rewardLight.opacity = 0;
      cc.tween(this.rewardLight).delay(completionDelay)
        .to(panelSeconds, { opacity: 255 }, { easing: 'cubicOut' }).start();
    }
    const rewardSequence = cc.tween(this.card).delay(completionDelay)
      .to(panelSeconds, { opacity: 255, scale: 1 }, { easing: 'cubicOut' })
      .call(() => this.ui.pulse(this.badge, this.motion.rewardPulseSeconds, 1.12));

    if (hasNext) {
      rewardSequence.delay(continueRevealDelay).call(() => {
        this.button.active = true;
        cc.tween(this.button).to(panelSeconds, { opacity: 255 }, { easing: 'cubicOut' })
          .call(() => {
            this.continueButton.interactable = true;
            onReady();
          }).start();
      });
    } else {
      rewardSequence.call(onReady);
    }
    rewardSequence.start();
  }

  hide() {
    this.root.active = false;
    for (const node of [this.title, this.card, this.badge, this.button, this.rewardLight]) {
      if (node) {
        cc.Tween.stopAllByTarget(node);
      }
    }
    this.sparks.children.forEach((spark) => cc.Tween.stopAllByTarget(spark));
    this.sparks.destroyAllChildren();
  }

  emitSparks(levelIndex) {
    const { bursts } = this.layout;
    const waves = bursts[Math.min(bursts.length - 1, levelIndex)];
    const palette = { warm: this.daylight ? '#FFE879' : '#FFAA73', blue: '#76DAFF', white: '#FFFFFF' };
    for (const { at, start = 0, hold, points } of waves) {
      points.forEach(([x, y, size, color, halo], index) => {
        const targetX = x - this.shade.width / 2;
        const targetY = this.shade.height / 2 - y;
        const originY = -this.shade.height / 2 - size;
        const travel = Math.min(at - start, (targetY - originY) / (this.shade.height * 0.62));
        const delay = at - travel;
        const drift = (index % 2 === 0 ? -1 : 1) * travel * 31;
        const shape = color === 'white' && size <= 25 ? 'glint' : 'star';
        const star = halo ? this.ui.node('Spark', this.sparks, targetX - drift, originY, size, size)
          : this.ui.sprite(this.sparks, 'Spark', shape, targetX - drift, originY, size, size, palette[color]);
        if (halo) {
          this.ui.sprite(star, 'Halo', shape, 0, 0, size * 1.36, size * 1.36, '#92979E').opacity = 150;
          this.ui.sprite(star, 'Spark core', shape, 0, 0, size, size, palette[color]);
        }
        star.opacity = 0;
        const flight = cc.tween().to(travel, { x: targetX, y: targetY, angle: 15 - index % 7 * 5 });
        const fadeIn = cc.tween().to(Math.min(travel, 0.07), { opacity: 255 });
        cc.tween(star).delay(delay).parallel(flight, fadeIn)
          .delay(hold).to(0.17, { y: targetY + 58, scale: 0.68, opacity: 0 }, { easing: 'quadIn' })
          .call(() => star.destroy()).start();
      });
    }
  }
}

module.exports = CompletionView;
