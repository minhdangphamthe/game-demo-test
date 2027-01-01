// @ts-nocheck
import { Tween, tween } from 'cc';
import * as __req_curved_label from './curved-label';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const CurvedLabel = ((__req_curved_label as any).default ?? __req_curved_label);

const SPARK_COLORS = {
  warm: '#FFE878',
  cyan: '#76E9FA',
  blue: '#2D64D7',
  white: '#FFFFFF',
};

class CompletionView {
  constructor(parent, layout, colors, motion, onContinue, ui) {
    this.ui = ui;
    this.root = ui.prefab('completion', 'Completion', parent);
    this.root.active = false;
    this.layout = layout.completion;
    this.motion = motion;
    this.designHeight = layout.height;

    this.shade = ui.bindSprite(this.root.getChildByName('Completion backdrop'), 'night',
      layout.width, layout.height, colors.white);
    const { cardWidth, cardHeight, titleRise } = this.layout;
    this.title = this.root.getChildByName('Title');
    ui.bindSprite(this.title.getChildByName('Banner'), 'banner', 320, 68, colors.white);
    const titleSlot = this.title.getChildByName('Completion title');
    const titleText = titleSlot.addComponent(CurvedLabel);
    titleText.setText('LEVEL COMPLETED', ui.displayFont, ui.displayMetrics, 23, titleRise, '#F3F6D6');

    this.card = ui.bindPanel(this.root.getChildByName('Reward card'), cardWidth, cardHeight, colors.hud, colors.border);
    ui.bindSprite(this.card.getChildByName('Reward heading'), 'reward-title', 240, 62, colors.white);
    ui.bindLabel(this.card.getChildByName('Reward label'), 'YOU EARNED', 29, colors.white);
    this.badge = this.card.getChildByName('Reward badge');
    for (const [x, y, size] of [[-17, -13, 38], [13, 16, 44], [21, -19, 34], [-22, 16, 43]]) {
      ui.sprite(this.badge, 'Reward icon', 'coin', x, y, size, size, colors.white);
    }
    const points = ui.panel(this.card, 'Reward amount', 0, -cardHeight * 0.30, 134, 35, colors.hudBorder);
    ui.sprite(points, 'Reward currency', 'coin', -42, 0, 34, 34, colors.white);
    this.reward = ui.text(points, 'Awarded points', '', 7, 0, 23, colors.white);

    this.button = ui.bindSprite(this.root.getChildByName('Continue'), 'rounded', 295, 83, '#443A4E');
    ui.bindSprite(this.button.getChildByName('Rim'), 'rounded', 284, 73, '#EFF7E9');
    ui.bindSprite(this.button.getChildByName('Fill'), 'button', 278, 69, '#36C793');
    ui.bindLabel(this.button.getChildByName('Continue label'), 'CONTINUE', 32, colors.white);
    this.continueButton = ui.action(this.button, onContinue);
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
    const { completionDelay, panelSeconds, continueRevealDelay } = this.motion;
    this.root.active = true;
    this.title.scale = 0.12;
    this.card.opacity = 0;
    this.card.scale = 0.90;
    this.button.active = false;
    this.continueButton.interactable = false;
    this.reward.string = `+${reward}`;

    tween(this.title)
      .to(0.45, { scale: 1.075 }, { easing: 'quadOut' })
      .to(0.32, { scale: 1 }, { easing: 'quadOut' }).start();
    this.emitSparks(levelIndex);

    const rewardSequence = tween(this.card).delay(completionDelay)
      .to(panelSeconds, { opacity: 255, scale: 1 }, { easing: 'cubicOut' })
      .call(() => this.ui.pulse(this.badge, this.motion.rewardPulseSeconds, 1.12));
    if (hasNext) {
      rewardSequence.delay(continueRevealDelay).call(() => {
        this.button.active = true;
        this.button.opacity = 0;
        tween(this.button).to(panelSeconds, { opacity: 255 }, { easing: 'cubicOut' })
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
    for (const node of [this.title, this.card, this.badge, this.button, ...this.sparks.children]) {
      Tween.stopAllByTarget(node);
    }
    this.sparks.destroyAllChildren();
  }

  emitSparks(levelIndex) {
    const { lead, waves, seed } = this.layout.sparks;
    let state = seed + levelIndex;
    const random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    const vary = (min, max) => min + (max - min) * random();
    for (const particle of lead) {
      this.launch(particle);
    }
    for (const wave of waves) {
      for (let i = 0; i < wave.count; i += 1) {
        const style = wave.styles[i % wave.styles.length];
        this.launch({
          ...style,
          at: wave.at + wave.span * (i + random()) / wave.count,
          x: vary(0.015, 0.985),
          edge: vary(...style.edge),
          speed: vary(...wave.speed),
          drift: vary(-48, 48),
          spin: vary(-75, 75),
          angle: vary(-30, 30),
        });
      }
    }
  }

  launch({ at, x, edge, speed, drift = 0, spin = 0, angle = 0, shape, color, rim = false }) {
    const { width, height } = this.shade;
    const texture = shape === 'glint' ? 'win-glint' : 'win-star';
    const startX = (x - 0.5) * width;
    const startY = -(height + edge) / 2;
    const travel = (height + edge) / speed;
    const star = this.ui.node('Spark', this.sparks, startX, startY, edge, edge);
    if (rim) {
      this.ui.sprite(star, 'Spark rim', texture + '-rim', 0, 0, edge, edge, '#FFFFFF');
    }
    this.ui.sprite(star, 'Spark core', texture, 0, 0, edge, edge, SPARK_COLORS[color]);
    star.angle = angle;
    star.opacity = 0;
    const rise = tween().to(travel, { x: startX + drift * travel, y: -startY, angle: angle + spin });
    const fade = tween().to(0.08, { opacity: 255 })
      .delay(travel - 0.29)
      .to(0.21, { scale: 0.88, opacity: 0 }, { easing: 'quadIn' });
    tween(star).delay(at).parallel(rise, fade).call(() => star.destroy()).start();
  }
}

module.exports = CompletionView;

export default module.exports;
