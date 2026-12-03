const BoardView = require('./board-view');
const CompletionView = require('./completion-view');
const ui = require('./puzzle-ui');

class PuzzleView {
  constructor(root, config, actions) {
    const { layout, colors, motion } = config;
    this.root = root;
    this.layout = layout;
    this.colors = colors;
    this.motion = motion;
    this.backdrop = ui.node('Backdrop', root).addComponent(cc.Graphics);
    this.game = ui.node('Gameplay', root);
    this.drawBackground();
    this.makeTray();

    this.board = new BoardView(this.game, layout.board, colors, motion);
    this.flying = ui.node('Flying letters', this.game);
    this.completion = new CompletionView(root, layout, colors, motion, actions.advance);

    this.reset = ui.panel(this.game, 'Reset', layout.stage.x, layout.stage.y,
      layout.stage.width, layout.stage.height, 13, colors.panel, colors.border);
    this.drawResetIcon(this.reset.getComponent(cc.Graphics));
    ui.action(this.reset, actions.reset);

    this.stage = ui.text(this.game, 'Level', '', 0, layout.stage.y, 21, colors.white);
    this.scoreBadge = ui.panel(root, 'Score', layout.score.x, layout.score.y,
      layout.score.width, layout.score.height, 12, colors.panel, colors.border);
    ui.diamond(this.scoreBadge.getComponent(cc.Graphics), -27, 0, 10, colors.amber.face);
    this.score = ui.text(this.scoreBadge, 'Score label', '', 10, 0, 18, colors.white);
    this.fitViewport();
  }

  drawBackground() {
    const graphics = ui.node('Background orbits', this.game).addComponent(cc.Graphics);
    graphics.lineWidth = 1;
    graphics.strokeColor = ui.color(this.colors.orbit);
    for (let index = 0; index < 6; index += 1) {
      graphics.ellipse(0, -71, 143 + index * 23, 100 + index * 22);
      graphics.stroke();
    }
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
    const trayOffset = extraHeight * tray.viewportOffset;
    this.tray.y = tray.y + trayOffset;
    this.flying.y = trayOffset;
    this.completion.fitViewport(visibleHeight);
    this.backdrop.clear();
    ui.roundRect(this.backdrop, -width / 2, -visibleHeight / 2, width, visibleHeight,
      0, this.colors.background);
  }

  drawResetIcon(graphics) {
    graphics.moveTo(7, 7);
    graphics.bezierCurveTo(0, 15, -12, 9, -10, -3);
    graphics.bezierCurveTo(-8, -14, 10, -13, 10, -1);
    graphics.moveTo(4, -4);
    graphics.lineTo(10, 1);
    graphics.lineTo(14, -4);
    graphics.lineWidth = 2.6;
    graphics.strokeColor = ui.color(this.colors.white);
    graphics.stroke();
  }

  makeTray() {
    const { y, width, height, topicWidth } = this.layout.tray;
    const { panel, border, white } = this.colors;
    this.tray = ui.node('Tray', this.game, 0, y);
    ui.panel(this.tray, 'Solved word tray', 0, 0, width, height, 18, panel, border);
    const badge = ui.panel(this.tray, 'Topic', 0, -height / 2,
      topicWidth, 35, 12, this.colors.well, border);
    this.topic = ui.text(badge, 'Topic label', '', 0, 0, 16, white);
  }

  showLevel(level, index, board, score) {
    this.completion.hide();
    this.game.active = true;
    this.flying.destroyAllChildren();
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

  setScore(score) {
    this.score.string = String(score);
  }

  animateWord(tiles, onFinished) {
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
        tween.call(onFinished);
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
