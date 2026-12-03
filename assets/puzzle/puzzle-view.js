const BoardView = require('./board-view');
const CompletionView = require('./completion-view');
const PuzzleEffects = require('./puzzle-effects');

class PuzzleView {
  constructor(root, config, actions, ui) {
    const { layout, colors, motion } = config;
    this.root = root;
    this.ui = ui;
    this.layout = layout;
    this.colors = colors;
    this.motion = motion;
    this.backdrop = ui.sprite(root, 'Backdrop', 'pixel', 0, 0, layout.width, layout.height, colors.background);
    this.stars = ui.sprite(this.backdrop, 'Stars', 'background', 0, 0, layout.width, layout.height, '#0A1B23');
    this.game = ui.node('Gameplay', root);
    ui.sprite(this.game, 'Orbits', 'orbits', 0, -71, 560, 420, colors.orbit);
    this.makeTray();

    this.board = new BoardView(this.game, layout.board, colors, motion, ui);
    this.flying = ui.node('Flying letters', this.game);
    this.effects = new PuzzleEffects(this.game, ui, colors, motion);
    this.completion = new CompletionView(root, layout, colors, motion, actions.advance, ui);

    this.reset = ui.panel(this.game, 'Reset', layout.stage.x, layout.stage.y,
      layout.stage.width, layout.stage.height, colors.panel, colors.border, 'button');
    ui.sprite(this.reset, 'Reset icon', 'reset', 0, 0, 28, 28, colors.white);
    this.resetButton = ui.action(this.reset, actions.reset);

    this.stage = ui.text(this.game, 'Level', '', 0, layout.stage.y, 21, colors.white);
    this.scoreBadge = ui.panel(root, 'Score', layout.score.x, layout.score.y,
      layout.score.width, layout.score.height, colors.panel, colors.border);
    ui.sprite(this.scoreBadge, 'Score icon', 'diamond', -27, 0, 14.4, 20, colors.amber.face);
    this.score = ui.text(this.scoreBadge, 'Score label', '', 10, 0, 18, colors.white);
    this.buttonFeedback = ui.node('Button feedback', root);
    this.fitViewport();
  }

  fitViewport() {
    const { width, height, stage, score, tray } = this.layout;
    const frame = cc.view.getFrameSize();
    const isTall = frame.height * width > frame.width * height;
    const policy = isTall ? cc.ResolutionPolicy.FIXED_WIDTH : cc.ResolutionPolicy.SHOW_ALL;
    cc.view.setDesignResolutionSize(width, height, policy);

    const visibleHeight = isTall ? cc.view.getVisibleSize().height : height;
    const extraHeight = Math.max(0, visibleHeight - height);
    this.root.setContentSize(width, visibleHeight);
    this.root.setPosition(width / 2, visibleHeight / 2);
    const hudOffset = extraHeight / 2;
    this.reset.y = stage.y + hudOffset;
    this.stage.node.y = stage.y + hudOffset;
    this.scoreBadge.y = score.y + hudOffset;
    const trayOffset = Math.min(extraHeight * tray.viewportOffset, height / 3);
    this.tray.y = tray.y + trayOffset;
    this.flying.y = trayOffset;
    this.completion.fitViewport(visibleHeight);
    this.backdrop.setContentSize(width, visibleHeight);
    this.stars.setContentSize(width, visibleHeight);
  }

  makeTray() {
    const { ui } = this;
    const { y, width, height, topicWidth } = this.layout.tray;
    const { panel, border, white } = this.colors;
    this.tray = ui.node('Tray', this.game, 0, y);
    ui.panel(this.tray, 'Solved word tray', 0, 0, width, height, panel, border);
    const badge = ui.panel(this.tray, 'Topic', 0, -height / 2,
      topicWidth, 35, this.colors.well, border);
    this.topic = ui.text(badge, 'Topic label', '', 0, 0, 16, white);
  }

  showLevel(level, index, board, score) {
    this.preloadLevel(level);
    this.completion.hide();
    this.game.active = true;
    if (this.levelIndex !== undefined && this.levelIndex !== index) {
      this.game.opacity = 232;
      cc.tween(this.game).to(this.motion.levelSeconds, { opacity: 255 }, { easing: 'quadOut' }).start();
    }
    this.levelIndex = index;
    this.resetButton.interactable = true;
    this.flying.destroyAllChildren();
    this.effects.clear();
    this.stage.string = `LEVEL ${index + 1}`;
    this.topic.string = level.topic;

    const { tray, result } = this.layout;
    const top = tray.y + tray.height / 2 - result.tileSize / 2 - result.tileGap;
    this.trayRowGap = Math.min(result.rowGap, (top - result.baseline) / Math.max(1, level.words.length - 1));
    this.trayTileSize = Math.min(result.tileSize, this.trayRowGap - result.tileGap);
    this.setScore(score);
    this.board.show(board);
    this.board.updateTiles(board.previewColors());
  }

  preloadLevel(level) {
    if (!level) {
      return;
    }
    if (level.board.some((row) => row.some((cell) => cell === '#' || (cell && cell.freeze > 0)))) {
      this.ui.preloadSkin('ice');
    }
    if (level.blocks && level.blocks.length) {
      this.ui.preloadSkin('blocks');
    }
  }

  setScore(score) {
    this.score.string = String(score);
  }

  boardPosition(index) {
    const { x, y } = this.board.positionFor(index);
    return { x: x + this.board.root.x, y: y + this.board.root.y };
  }

  showFeedback(cue, details) {
    switch (cue) {
      case 'touch':
      case 'blocked':
      case 'snap':
        this.effects.pulseCell(this.boardPosition(details.index), this.board.cellSize, cue);
        break;
      case 'word':
      case 'combo': {
        const points = details.tiles.map(({ index }) => this.boardPosition(index));
        this.effects.match(points, this.colors[details.color].face);
        if (cue === 'combo') {
          this.effects.combo(details.combo, this.board.root.y - this.board.height / 2 - 35);
        }
        break;
      }
      case 'button': {
        const button = details.action === 'reset' ? this.reset : this.completion.button;
        this.ui.flashButton(button, this.buttonFeedback, this.colors.white);
        break;
      }
      case 'reward':
        this.ui.pulse(this.scoreBadge, this.motion.rewardPulseSeconds, 1.18);
        break;
      default:
        break;
    }
  }

  animateWord(tiles, onFinished) {
    this.resetButton.interactable = false;
    const { tileGap, baseline } = this.layout.result;
    const tileSize = this.trayTileSize;
    const { wordHoldSeconds, wordSeconds, letterDelay } = this.motion;
    for (const letter of this.flying.children) {
      cc.tween(letter).delay(wordHoldSeconds)
        .to(wordSeconds, { y: letter.y + this.trayRowGap }, { easing: 'cubicOut' }).start();
    }

    tiles.forEach(({ tile, index }, letterIndex) => {
      const { element, edge } = this.board.takeTile(tile.id, index, this.flying);
      const x = (letterIndex - (tiles.length - 1) / 2) * (tileSize + tileGap);
      const scale = tileSize / edge;
      const tween = cc.tween(element).delay(wordHoldSeconds + letterIndex * letterDelay)
        .to(wordSeconds * 0.62, { x, y: baseline + 16, scale: scale * 1.12 }, { easing: 'cubicOut' })
        .to(wordSeconds * 0.38, { y: baseline, scale }, { easing: 'quadIn' });
      if (letterIndex === tiles.length - 1) {
        tween.call(() => {
          this.resetButton.interactable = true;
          onFinished();
        });
      }
      tween.start();
    });
  }

  showCompletion(reward, hasNext, onReady) {
    this.game.active = false;
    this.completion.show(reward, hasNext, onReady);
  }
}

module.exports = PuzzleView;
