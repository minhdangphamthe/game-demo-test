const PuzzleBoard = require('./puzzle-board');

class PuzzlePresenter {
  constructor(config, view, notify) {
    this.config = config;
    this.view = view;
    this.levels = config.levels;
    this.levelVersion = config.levelVersion;
    this.notify = notify;
    this.score = this.levels[0].startingScore || 0;
    this.loadLevel(0);
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.board = new PuzzleBoard(this.levels[index]);
    this.pointerId = null;
    this.dragOffset = null;
    this.phase = 'playing';
    this.combo = 0;
    this.view.showLevel(this.levels[index], index, this.board, this.score);
    if (this.view.preloadLevel) {
      this.view.preloadLevel(this.levels[index + 1]);
    }
  }

  updateLevels(levels, version) {
    if (version !== undefined && (!Number.isInteger(version) || version <= this.levelVersion)) {
      return false;
    }
    const next = this.levelIndex + 1;
    if (levels.length <= next || (!this.hasNextLevel && this.phase !== 'playing')) {
      return false;
    }
    this.levels = this.levels.slice(0, next).concat(levels.slice(next));
    if (version !== undefined) {
      this.levelVersion = version;
    }
    if (this.view.preloadLevel) {
      this.view.preloadLevel(this.levels[next]);
    }
    return true;
  }

  beginDrag(pointerId, point) {
    if (this.phase !== 'playing' || this.pointerId !== null) {
      return;
    }

    const { index, offset } = this.view.board.pick(point, this.board);
    if (this.board.beginDrag(index)) {
      this.pointerId = pointerId;
      this.dragOffset = offset;
      this.notify('touch', { index });
      this.view.board.lift(this.board.tileAt(index).id);
    } else if (this.board.tileAt(index)) {
      this.notify('blocked', { index });
    }
  }

  dragPosition(point) {
    const offset = this.dragOffset;
    return offset ? { x: point.x - offset.x, y: point.y - offset.y } : point;
  }

  moveDrag(pointerId, point) {
    if (this.pointerId !== pointerId) {
      return;
    }

    const position = this.dragPosition(point);
    const index = this.view.board.indexAt(position);
    const movement = this.board.moveDrag(index);
    if (movement) {
      this.view.board.move(movement);
      this.view.board.updateTiles(this.board.previewColors());
      if (this.view.previewTray) {
        this.view.previewTray(Boolean(this.board.findMatch()));
      }
    } else if (index === this.board.drag.index && this.view.board.follow) {
      this.view.board.follow(this.board, position);
    }
  }

  endDrag(pointerId, cancelled = false, releasePoint = null) {
    if (this.pointerId !== pointerId || pointerId === null) {
      return;
    }

    const { start, index: destination } = this.board.drag;
    const position = releasePoint === null ? null : this.dragPosition(releasePoint);
    this.pointerId = null;
    this.dragOffset = null;
    const { tileId, index, changed } = this.board.endDrag(cancelled);
    this.view.board.settle(tileId, index, cancelled);
    this.view.board.updateTiles(this.board.previewColors());
    if (changed) {
      this.notify('snap', { index: destination });
      if (this.resolveNextWord()) {
        return;
      }
      this.combo = 0;
    } else if (!cancelled && position !== null && this.view.board.indexAt(position) !== start) {
      this.notify('blocked', { index: start });
    }
    if (this.view.previewTray) {
      this.view.previewTray(false);
    }
  }

  cancelDrag() {
    this.endDrag(this.pointerId, true);
  }

  resolveNextWord() {
    const match = this.board.findMatch();
    if (!match) {
      this.phase = 'playing';
      return false;
    }

    this.phase = 'resolving';
    const thawing = this.board.cells.some((tile) => tile && tile.freeze === 1);
    const tiles = this.board.clearMatch(match);
    this.combo += 1;
    this.notify(this.combo > 1 ? 'combo' : 'word', { tiles, color: match.word.color, combo: this.combo });
    this.view.animateWord(tiles, {
      thawing,
      onFlight: () => this.notify('fly'),
      onFinished: () => {
        this.notify('tray');
        if (this.board.complete) {
          this.showCompletion();
        } else {
          this.resolveNextWord();
        }
      },
    });
    this.view.board.updateTiles(this.board.previewColors());
    return true;
  }

  showCompletion() {
    this.phase = 'rewarding';
    const { reward } = this.config;
    const hasNext = this.hasNextLevel;
    this.notify('complete');
    this.view.showCompletion(reward, hasNext, () => {
      if (!hasNext) {
        this.score += reward;
        this.view.setScore(this.score);
        this.notify('reward');
      }
      this.phase = 'complete';
    });
  }

  reset() {
    if (this.phase === 'playing' && this.pointerId === null) {
      this.notify('button', { action: 'reset' });
      this.loadLevel(this.levelIndex);
    }
  }

  advance() {
    if (this.phase === 'complete' && this.hasNextLevel) {
      this.notify('button', { action: 'continue' });
      this.score += this.config.reward;
      this.loadLevel(this.levelIndex + 1);
      this.notify('reward');
    }
  }

  get hasNextLevel() {
    return this.levelIndex + 1 < this.levels.length;
  }
}

module.exports = PuzzlePresenter;
