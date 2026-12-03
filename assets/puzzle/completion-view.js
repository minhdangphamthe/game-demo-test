const SPARK_COUNT = 22;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

class CompletionView {
  constructor(parent, layout, colors, motion, onContinue, ui) {
    this.ui = ui;
    this.root = ui.node('Completion', parent);
    this.root.active = false;
    this.layout = layout.completion;
    this.motion = motion;
    this.colors = colors;

    this.sparks = ui.node('Completion sparks', this.root);
    const { cardWidth, cardHeight } = this.layout;
    this.title = ui.text(this.root, 'Completion title', 'LEVEL COMPLETE', 0, 0,
      33, colors.white).node;
    this.card = ui.panel(this.root, 'Reward card', 0, 0, cardWidth, cardHeight,
      colors.panel, colors.border);
    ui.text(this.card, 'Reward label', 'REWARD', 0, 71, 18, colors.subdued);

    this.badge = ui.panel(this.card, 'Reward badge', 0, 3, 70, 70, colors.well, colors.border);
    ui.sprite(this.badge, 'Reward icon', 'diamond', 0, 0, 33.12, 46, colors.amber.face);
    this.reward = ui.text(this.card, 'Awarded points', '', 0, -64, 29, colors.amber.face);

    this.button = ui.node('Continue', this.root, 0, 0, 260, 62);
    ui.sprite(this.button, 'Fill', 'button', 0, 0, 260, 62, colors.mint.face);
    ui.text(this.button, 'Continue label', 'CONTINUE', 0, 0, 21, colors.ink);
    this.continueButton = ui.action(this.button, onContinue);
  }

  fitViewport(height) {
    const { titleYRatio, cardYRatio, buttonYRatio } = this.layout;
    this.title.y = titleYRatio * height;
    this.card.y = cardYRatio * height;
    this.button.y = buttonYRatio * height;
  }

  show(reward, hasNext, onReady) {
    const { completionDelay, panelSeconds, continueRevealDelay } = this.motion;
    this.root.active = true;
    this.title.opacity = 0;
    this.title.scale = 0.86;
    this.card.opacity = 0;
    this.card.scale = 0.90;
    this.button.active = false;
    this.button.opacity = 0;
    this.continueButton.interactable = false;
    this.reward.string = `+${reward}`;

    cc.tween(this.title).to(panelSeconds, { opacity: 255, scale: 1 }, { easing: 'backOut' })
      .call(() => this.emitSparks()).start();
    const rewardSequence = cc.tween(this.card).delay(completionDelay)
      .to(panelSeconds, { opacity: 255, scale: 1 }, { easing: 'cubicOut' })
      .call(() => this.ui.pulse(this.badge, this.motion.rewardPulseSeconds, 1.18));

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
    this.sparks.destroyAllChildren();
  }

  emitSparks() {
    const palette = [this.colors.amber.face, this.colors.mint.face, this.colors.coral.face];
    for (let index = 0; index < SPARK_COUNT; index += 1) {
      const size = (3 + index % 5) * 2;
      const spark = this.ui.sprite(this.sparks, 'Spark', 'diamond', 0, 70, size * 0.72, size,
        palette[index % palette.length]);
      const angle = index * GOLDEN_ANGLE;
      const distance = 80 + index * 7;

      cc.tween(spark).delay((index % 5) * 0.035).to(this.motion.sparkSeconds, {
        x: Math.cos(angle) * distance,
        y: 70 + Math.sin(angle) * distance,
        angle: (index % 2 ? 1 : -1) * 100,
        opacity: 0,
      }, { easing: 'quadOut' }).call(() => spark.destroy()).start();
    }
  }
}

module.exports = CompletionView;
