// @ts-nocheck
import * as __req_puzzle_board from './puzzle-board';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const PuzzleBoard = ((__req_puzzle_board as any).default ?? __req_puzzle_board);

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
      for (const { tile } of this.board.drag.members) {
        this.view.board.lift(tile.id);
      }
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
    const movements = this.board.moveDrag(index);
    if (movements) {
      for (const movement of movements) {
        this.view.board.move(movement);
      }
      const preview = this.board.findMatch();
      const matchingTiles = preview && new Set(preview.path.map((cell) => this.board.tileAt(cell).id));
      this.view.board.updateTiles(this.board.previewColors(), matchingTiles);
      if (preview && this.willThaw() && this.view.preloadThaw) {
        this.view.preloadThaw();
      }
      if (this.view.previewTray) {
        this.view.previewTray(Boolean(preview));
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
    const { tiles, changed } = this.board.endDrag(cancelled);
    for (const { tileId, index } of tiles) {
      this.view.board.settle(tileId, index, cancelled);
    }
    this.refreshBoard();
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

  refreshBoard() {
    this.view.board.updateTiles(this.board.previewColors());
  }

  resolveNextWord() {
    const match = this.board.findMatch();
    if (!match) {
      this.phase = 'playing';
      return false;
    }

    this.phase = 'resolving';
    const thawing = this.willThaw();
    const pending = thawing && this.view.preloadThaw && this.view.preloadThaw();
    if (pending) {
      const board = this.board;
      pending.then(() => {
        if (this.board === board && this.phase === 'resolving') {
          this.commitMatch(match, thawing);
        }
      });
    } else {
      this.commitMatch(match, thawing);
    }
    return true;
  }

  commitMatch(match, thawing) {
    const tiles = this.board.clearMatch(match);
    const lastWord = this.board.complete;
    if (lastWord && this.view.preloadCompletion) {
      this.view.preloadCompletion();
    }
    this.combo += 1;
    this.notify(this.combo > 1 ? 'combo' : 'word', { tiles, color: match.word.color, combo: this.combo });
    this.view.animateWord(tiles, {
      color: match.word.color,
      thawing,
      lastWord,
      refreshBoard: () => this.refreshBoard(),
      onFlight: () => this.notify('fly'),
      onFinished: () => {
        this.notify('tray');
        if (lastWord) {
          this.showCompletion();
        } else if (!this.resolveNextWord()) {
          this.refreshBoard();
        }
      },
    });
  }

  willThaw() {
    return this.board.cells.some((tile) => tile && tile.freeze === 1);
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
    if (this.phase !== 'complete' || !this.hasNextLevel) {
      return;
    }
    const next = this.levelIndex + 1;
    if (!this.view.prepareLevel) {
      this.enterNextLevel(next);
      return;
    }
    this.phase = 'preparing';
    const level = this.levels[next];
    this.view.prepareLevel(level).then(() => {
      if (this.phase !== 'preparing') {
        return;
      }
      if (this.levels[next] === level) {
        this.enterNextLevel(next);
      } else {
        this.phase = 'complete';
        this.advance();
      }
    }).catch(() => {
      if (this.phase === 'preparing') {
        this.phase = 'complete';
      }
    });
  }

  enterNextLevel(index) {
    this.notify('button', { action: 'continue' });
    this.score += this.config.reward;
    this.loadLevel(index);
    this.notify('reward');
  }

  get hasNextLevel() {
    return this.levelIndex + 1 < this.levels.length;
  }
}

module.exports = PuzzlePresenter;

export default module.exports;
