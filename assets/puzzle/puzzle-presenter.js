const PuzzleBoard = require('./puzzle-board');

class PuzzlePresenter {
  constructor(config, view, audio) {
    this.config = config;
    this.view = view;
    this.audio = audio;
    this.score = 0;
    this.loadLevel(0);
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.board = new PuzzleBoard(this.config.levels[index]);
    this.pointerId = null;
    this.phase = 'playing';
    this.view.showLevel(this.config.levels[index], index, this.board, this.score);
  }

  beginDrag(pointerId, point) {
    if (this.phase !== 'playing' || this.pointerId !== null) {
      return;
    }

    const index = this.view.board.indexAt(point);
    if (this.board.beginDrag(index)) {
      this.pointerId = pointerId;
      for (const { tile } of this.board.drag.members) {
        this.view.board.lift(tile.id);
      }
    }
  }

  moveDrag(pointerId, point) {
    if (this.pointerId !== pointerId) {
      return;
    }

    const movements = this.board.moveDrag(this.view.board.indexAt(point));
    if (movements) {
      for (const movement of movements) {
        this.view.board.move(movement);
      }
      this.view.board.updateTiles(this.board.previewColors());
    }
  }

  endDrag(pointerId, cancelled = false) {
    if (this.pointerId !== pointerId || pointerId === null) {
      return;
    }

    this.pointerId = null;
    const { tiles, changed } = this.board.endDrag(cancelled);
    for (const { tileId, index } of tiles) {
      this.view.board.settle(tileId, index, cancelled);
    }
    this.view.board.updateTiles(this.board.previewColors());
    if (changed && !this.resolveNextWord()) {
      this.audio.play('place');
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
    const tiles = this.board.clearMatch(match);
    this.audio.play('word');
    this.view.animateWord(tiles, () => {
      if (this.board.complete) {
        this.showCompletion();
      } else {
        this.resolveNextWord();
      }
    });
    this.view.board.updateTiles(this.board.previewColors());
    return true;
  }

  showCompletion() {
    this.phase = 'rewarding';
    const { reward } = this.config;
    const hasNext = this.hasNextLevel;
    this.audio.play('complete');
    this.view.showCompletion(reward, hasNext, () => {
      if (!hasNext) {
        this.score += reward;
        this.view.setScore(this.score);
      }
      this.phase = 'complete';
    });
  }

  reset() {
    if (this.phase === 'playing' && this.pointerId === null) {
      this.audio.play('button');
      this.loadLevel(this.levelIndex);
    }
  }

  advance() {
    if (this.phase === 'complete' && this.hasNextLevel) {
      this.audio.play('button');
      this.score += this.config.reward;
      this.loadLevel(this.levelIndex + 1);
    }
  }

  get hasNextLevel() {
    return this.levelIndex + 1 < this.config.levels.length;
  }
}

module.exports = PuzzlePresenter;
