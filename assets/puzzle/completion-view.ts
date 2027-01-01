// @ts-nocheck
import { Tween, tween } from 'cc';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const SPARK_GROUPS = [
  { texture: 'win-star', count: 7, first: 0.19, span: 0.96, speed: [0.64, 0.88], size: [36, 66] },
  { texture: 'glint', count: 13, first: 0.20, span: 1.04, speed: [0.65, 0.92], size: [7, 19] },
  { texture: 'win-ember', count: 16, first: 0.25, span: 1.40, speed: [0.51, 0.76], size: [27, 59] },
];

class CompletionView {
  constructor(parent, layout, colors, motion, onContinue, ui) {
    this.ui = ui;
    this.root = ui.prefab('completion', 'Completion', parent);
    this.root.active = false;
    this.layout = layout.completion;
    this.motion = motion;
    this.designHeight = layout.height;

    this.shade = ui.bindSprite(this.root.getChildByName('Completion backdrop'), 'shade',
      layout.width, layout.height, '#000000');
    this.shade.opacity = 207;

    const { cardWidth, cardHeight, glowSize } = this.layout;
    this.title = this.root.getChildByName('Title');
    ui.bindSprite(this.title.getChildByName('Title rule'), 'shade', 310, 1, '#A58F91');
    const title = ui.bindLabel(this.title.getChildByName('Completion title'), 'LEVEL COMPLETED', 34, colors.white);
    title.node.scaleX = 1.06;

    this.card = ui.bindSprite(this.root.getChildByName('Reward card'), 'reward-card', cardWidth, cardHeight, colors.white);
    this.badge = this.card.getChildByName('Reward badge');
    this.rewardLight = ui.sprite(this.badge, 'Reward glow', 'reward-light', 0, 0, glowSize, glowSize, colors.white);
    for (const [x, y, size, angle] of [[-25, 16, 57, -9], [24, 0, 53, -4], [-17, -14, 61, 8]]) {
      const icon = ui.sprite(this.badge, 'Reward icon', 'reward-crystal', x, y, size, size, colors.white);
      icon.angle = angle;
    }
    const points = ui.sprite(this.card, 'Reward amount', 'reward-amount',
      0, -cardHeight * 0.30, 134, 35, colors.white);
    ui.sprite(points, 'Reward currency', 'reward-crystal', -45, 0, 40, 40, colors.white);
    this.reward = ui.text(points, 'Awarded points', '', 7, 0, 34, colors.white, ui.displayFont);

    ui.bindSprite(this.card.getChildByName('Reward heading'), 'reward-title', 294, 62, colors.white);
    const heading = ui.bindLabel(this.card.getChildByName('Reward label'), 'YOU EARNED', 40, colors.white, ui.displayFont);
    heading.node.scaleX = 0.88;

    this.button = ui.bindSprite(this.root.getChildByName('Continue'), 'continue-button', 296, 83, colors.white);
    ui.bindLabel(this.button.getChildByName('Continue label'), 'CONTINUE', 39, colors.white, ui.displayFont);
    this.continueButton = ui.action(this.button, onContinue);
    this.continueButton.disabledColor = this.continueButton.normalColor;
    this.sparks = ui.node('Completion sparks', this.root);
    this.positions = [this.title.y, this.card.y, this.button.y];
  }

  fitViewport(height, width) {
    const { titleYRatio, cardYRatio, buttonYRatio } = this.layout;
    this.shade.setContentSize(width, height);
    const extra = height - this.designHeight;
    this.title.y = this.positions[0] + titleYRatio * extra;
    this.card.y = this.positions[1] + cardYRatio * extra;
    this.button.y = this.positions[2] + buttonYRatio * extra;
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

    tween(this.title).to(panelSeconds, { opacity: 255, scale: 1 }, { easing: 'backOut' }).start();
    this.emitSparks(levelIndex);
    const reveal = () => tween().parallel(
      tween().to(0.09, { opacity: 255 }, { easing: 'quadOut' }),
      tween().to(panelSeconds, { scale: rewardPopScale }, { easing: 'cubicOut' }),
    );
    tween(this.rewardLight)
      .repeatForever(tween().to(360 / glowDegreesPerSecond, { angle: -360 }).set({ angle: 0 }))
      .start();
    tween(this.card).delay(completionDelay).then(reveal())
      .call(() => {
        this.ui.pulse(this.badge, this.motion.rewardPulseSeconds, 1.07);
        if (!hasNext) {
          onReady();
        }
      })
      .to(rewardSettleSeconds, { scale: 1 }, { easing: 'quadOut' }).start();
    if (hasNext) {
      tween(this.button).delay(completionDelay).call(() => {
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
      Tween.stopAllByTarget(node);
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
        const rise = tween().to(travel, {
          x: startX + drift, y: height / 2 + size / 2, angle: spark.angle + vary(-75, 75),
        });
        const fadeOut = 0.28;
        const fade = tween().to(0.08, { opacity: vary(183, 255) })
          .delay(travel - 0.08 - fadeOut)
          .to(fadeOut, { opacity: 0, scale: 0.78 }, { easing: 'quadIn' });
        tween(spark).delay(delay).parallel(rise, fade).call(() => spark.destroy()).start();
      }
    }
  }
}

module.exports = CompletionView;

export default module.exports;
