const SPARK_GROUPS = [
  { texture: 'win-star', count: 7, first: 0.19, span: 0.96, speed: [0.64, 0.88], size: [36, 66] },
  { texture: 'glint', count: 13, first: 0.20, span: 1.04, speed: [0.65, 0.92], size: [7, 19] },
  { texture: 'win-ember', count: 16, first: 0.25, span: 1.40, speed: [0.51, 0.76], size: [27, 59] },
];

class CompletionView {
  constructor(parent, layout, colors, motion, onContinue, ui) {
    this.ui = ui;
    this.root = ui.node('Completion', parent);
    this.root.active = false;
    this.layout = layout.completion;
    this.motion = motion;
    this.centerX = layout.tray.x;
    this.designHeight = layout.height;

    this.shade = ui.sprite(this.root, 'Completion backdrop', 'shade',
      0, 0, layout.width, layout.height, '#000000');
    this.shade.opacity = 207;

    const { cardWidth, cardHeight, glowSize } = this.layout;
    this.title = ui.node('Title', this.root);
    ui.sprite(this.title, 'Title rule', 'shade', 0, -26, 310, 1, '#A58F91');
    const title = ui.text(this.title, 'Completion title', 'LEVEL COMPLETED', 0, 0, 34, colors.white);
    title.node.scaleX = 1.06;

    this.card = ui.sprite(this.root, 'Reward card', 'reward-card', 0, 0, cardWidth, cardHeight, colors.white);
    this.badge = ui.node('Reward badge', this.card, 0, 10);
    this.rewardLight = ui.sprite(this.badge, 'Reward glow', 'reward-light', 0, 0, glowSize, glowSize, colors.white);
    for (const [x, y, size, angle] of [[-25, 16, 57, -9], [24, 0, 53, -4], [-17, -14, 61, 8]]) {
      const icon = ui.sprite(this.badge, 'Reward icon', 'reward-crystal', x, y, size, size, colors.white);
      icon.angle = angle;
    }
    const points = ui.sprite(this.card, 'Reward amount', 'reward-amount',
      0, -cardHeight * 0.30, 134, 35, colors.white);
    ui.sprite(points, 'Reward currency', 'reward-crystal', -45, 0, 40, 40, colors.white);
    this.reward = ui.text(points, 'Awarded points', '', 7, 0, 34, colors.white, ui.displayFont);

    ui.sprite(this.card, 'Reward heading', 'reward-title', 0, cardHeight / 2, 294, 62, colors.white);
    const heading = ui.text(this.card, 'Reward label', 'YOU EARNED', 0, cardHeight / 2, 40, colors.white, ui.displayFont);
    heading.node.scaleX = 0.88;

    this.button = ui.sprite(this.root, 'Continue', 'continue-button', 0, 0, 296, 83, colors.white);
    ui.text(this.button, 'Continue label', 'CONTINUE', 0, 2, 39, colors.white, ui.displayFont);
    this.continueButton = ui.action(this.button, onContinue);
    this.continueButton.disabledColor = this.continueButton.normalColor;
    this.sparks = ui.node('Completion sparks', this.root);
  }

  fitViewport(height, width) {
    const { titleYRatio, cardYRatio, buttonYRatio } = this.layout;
    this.shade.setContentSize(width, height);
    this.title.setPosition(this.centerX, titleYRatio * height);
    this.card.setPosition(this.centerX, cardYRatio * height);
    this.button.setPosition(this.centerX, buttonYRatio * height);
  }

  show(reward, hasNext, onReady, levelIndex) {
    const { completionDelay, panelSeconds } = this.motion;
    const { rewardStartScale, rewardPopScale, rewardSettleSeconds, glowDegreesPerSecond } = this.layout;
    this.root.active = true;
    this.title.opacity = 0;
    this.title.scale = 0.20;
    this.card.opacity = 0;
    this.card.scale = rewardStartScale;
    this.button.opacity = 0;
    this.button.scale = rewardStartScale;
    this.button.active = false;
    this.continueButton.interactable = false;
    this.reward.string = `+${reward}`;
    this.rewardLight.angle = 0;

    cc.tween(this.title).to(panelSeconds, { opacity: 255, scale: 1 }, { easing: 'backOut' }).start();
    this.emitSparks(levelIndex);
    const reveal = () => cc.tween().parallel(
      cc.tween().to(0.09, { opacity: 255 }, { easing: 'quadOut' }),
      cc.tween().to(panelSeconds, { scale: rewardPopScale }, { easing: 'cubicOut' }),
    );
    cc.tween(this.rewardLight)
      .repeatForever(cc.tween().to(360 / glowDegreesPerSecond, { angle: -360 }).set({ angle: 0 }))
      .start();
    cc.tween(this.card).delay(completionDelay).then(reveal())
      .call(() => {
        this.ui.pulse(this.badge, this.motion.rewardPulseSeconds, 1.07);
        if (!hasNext) {
          onReady();
        }
      })
      .to(rewardSettleSeconds, { scale: 1 }, { easing: 'quadOut' }).start();
    if (hasNext) {
      cc.tween(this.button).delay(completionDelay).call(() => {
        this.button.active = true;
        this.button.opacity = 0;
      }).then(reveal()).call(() => {
        this.continueButton.interactable = true;
        onReady();
      }).to(rewardSettleSeconds, { scale: 1 }, { easing: 'quadOut' }).start();
    }
  }

  hide() {
    this.root.active = false;
    for (const node of [this.title, this.card, this.badge, this.button, this.rewardLight, ...this.sparks.children]) {
      cc.Tween.stopAllByTarget(node);
    }
    this.sparks.destroyAllChildren();
  }

  emitSparks(levelIndex) {
    let seed = levelIndex + 1;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const vary = (min, max) => min + (max - min) * random();
    const { width, height } = this.shade;
    for (const group of SPARK_GROUPS) {
      for (let index = 0; index < group.count; index += 1) {
        const progress = (index + random()) / group.count;
        const delay = group.first + Math.pow(progress, 1.4) * group.span;
        const size = vary(...group.size);
        const startX = vary(-0.49, 0.49) * width;
        const startY = -height / 2 - size / 2;
        const travel = (height + size) / (this.designHeight * vary(...group.speed));
        const drift = travel * vary(-0.11, 0.15) * this.layout.cardWidth;
        const color = group.texture === 'win-star'
          ? (index % 3 === 1 ? '#FFF0C9' : '#FF774F') : '#FFFFFF';
        const spark = this.ui.sprite(this.sparks, 'Spark', group.texture, startX, startY, size, size, color);
        spark.opacity = 0;
        spark.angle = vary(-30, 30);
        const rise = cc.tween().to(travel, {
          x: startX + drift, y: height / 2 + size / 2, angle: spark.angle + vary(-75, 75),
        });
        const fadeOut = 0.28;
        const fade = cc.tween().to(0.08, { opacity: vary(183, 255) })
          .delay(travel - 0.08 - fadeOut)
          .to(fadeOut, { opacity: 0, scale: 0.78 }, { easing: 'quadIn' });
        cc.tween(spark).delay(delay).parallel(rise, fade).call(() => spark.destroy()).start();
      }
    }
  }
}

module.exports = CompletionView;
