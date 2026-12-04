const { drawGridOutline } = require('./board-skins');

class BoardView {
  constructor(parent, layout, colors, motion, ui) {
    this.ui = ui;
    this.root = ui.node('Board', parent, layout.x, layout.y);
    this.layout = layout;
    this.colors = colors;
    this.motion = motion;
    this.tiles = new Map();
  }

  show(board) {
    this.root.destroyAllChildren();
    this.tiles.clear();
    this.rows = board.rows;
    this.columns = board.columns;

    const { ui, colors } = this;
    const { cellSize, aspect, maxWidth, maxHeight, padding, gap } = this.layout;
    this.cellSize = Math.min(cellSize, maxWidth / this.columns, maxHeight / (this.rows * aspect));
    this.cellHeight = this.cellSize * aspect;
    this.width = this.columns * this.cellSize;
    this.height = this.rows * this.cellHeight;
    const edge = this.cellSize - gap;
    const height = this.cellHeight - gap;

    const frame = ui.node('Board frame', this.root);
    const cutout = board.cells.some((_, index) => !board.isPlayable(index));
    if (cutout) {
      drawGridOutline(frame, board, this.cellSize, this.cellHeight, colors.panel);
    } else {
      ui.panel(frame, 'Outline', 0, 0, this.width + padding * 2, this.height + padding * 2,
        colors.panel, colors.border);
    }
    board.cells.forEach((tile, index) => {
      if (!board.isPlayable(index)) {
        return;
      }

      const { x, y } = this.positionFor(index);
      ui.sprite(frame, 'Cell well', 'well', x, y, edge - 2, height - 3, colors.well);
      if (tile) {
        this.createTile(tile, x, y, edge, height);
      }
    });
  }

  createTile(tile, x, y, edge, height) {
    const { ui, colors } = this;
    const element = ui.node(`Tile ${tile.id}`, this.root, x, y, edge, height);
    const scale = this.cellSize / this.layout.cellSize;
    const face = ui.sprite(element, 'Tile face', 'tile-face', 0, 0, edge, height, colors.tile);
    const letter = ui.text(element, 'Letter', tile.letter, 0, 3, this.layout.font * scale, colors.ink);
    if (tile.word) {
      ui.text(element, 'Length', String(tile.word.text.length), edge * 0.31, -height * 0.26,
        this.layout.badge * scale, colors.white);
    }
    const counter = tile.freeze > 0
      ? ui.text(element, 'Freeze counter', '', 0, 0, this.layout.font * 0.86 * scale, '#163775')
      : null;
    const visual = { tile, element, face, letter, counter, edge, height };

    this.tiles.set(tile.id, visual);
    this.paint(visual);
  }

  paint(visual, previewColor) {
    const { tile, face, letter } = visual;
    const name = previewColor || (tile.word && tile.word.color);
    const color = this.colors[name];

    const frozen = tile.freeze > 0;
    if (visual.wasFrozen && !frozen) {
      this.breakIce(visual);
    }
    visual.wasFrozen = frozen;
    if (visual.counter) {
      visual.counter.string = String(tile.freeze);
      visual.counter.node.active = frozen;
    }
    letter.node.active = !frozen || !visual.counter;

    this.ui.setFrame(face, frozen ? 'ice' : 'tile-face', 'tile-face');

    this.ui.tint(face, frozen ? this.colors.white : color ? color.face : this.colors.tile);
    this.ui.tint(letter.node, color ? this.colors.white : this.colors.ink);
  }

  breakIce({ element, edge }) {
    for (let index = 0; index < 8; index += 1) {
      const angle = index * Math.PI / 4;
      const size = 7 + index % 3 * 2;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const x = element.x + dx * edge * 0.18;
      const y = element.y + dy * edge * 0.18;
      const name = 'ice-shard-' + index % 3;
      const shard = this.ui.sprite(this.root, 'Ice shard', name, x, y, size, size, this.colors.white);
      shard.angle = index * 29;
      cc.tween(shard)
        .to(0.14, { x: x + dx * edge * 0.43, y: y + dy * edge * 0.46, angle: shard.angle + 40 },
          { easing: 'quadOut' })
        .to(0.56 + index % 2 * 0.08, {
          x: x + dx * edge * 0.61,
          y: y + dy * edge * 0.39 - edge * 0.53,
          angle: shard.angle + 112,
          opacity: 0,
        }, { easing: 'quadIn' }).call(() => shard.destroy()).start();
    }
  }

  updateTiles(colorsByTile) {
    this.tiles.forEach((visual, tileId) => this.paint(visual, colorsByTile.get(tileId)));
  }

  indexAt(point) {
    const local = this.root.convertToNodeSpaceAR(point);
    const column = Math.floor((local.x + this.width / 2) / this.cellSize);
    const row = Math.floor((this.height / 2 - local.y) / this.cellHeight);

    if (row < 0 || row >= this.rows || column < 0 || column >= this.columns) {
      return -1;
    }
    return row * this.columns + column;
  }

  pick(point, board) {
    const index = this.indexAt(point);
    if (board.tileAt(index) || (index >= 0 && !board.isPlayable(index)) ||
        this.minPickSize <= Math.min(this.cellSize, this.cellHeight)) {
      return { index, offset: null };
    }

    const local = this.root.convertToNodeSpaceAR(point);
    const radius = (size) => Math.min(size, Math.max(size, this.minPickSize) / 2);
    const radiusX = radius(this.cellSize);
    const radiusY = radius(this.cellHeight);
    let nearest = index;
    let distance = Infinity;
    for (let cell = 0; cell < board.cells.length; cell += 1) {
      if (!board.canPick(cell)) {
        continue;
      }
      const center = this.positionFor(cell);
      const gap = Math.hypot((center.x - local.x) / radiusX, (center.y - local.y) / radiusY);
      if (gap <= 1 && gap < distance) {
        nearest = cell;
        distance = gap;
      } else if (gap === distance) {
        nearest = index;
      }
    }

    if (nearest === index) {
      return { index, offset: null };
    }
    const center = this.root.convertToWorldSpaceAR(this.positionFor(nearest));
    return { index: nearest, offset: { x: point.x - center.x, y: point.y - center.y } };
  }

  positionFor(index) {
    const { cellSize } = this;
    const column = index % this.columns;
    const row = Math.floor(index / this.columns);
    return cc.v2((column + 0.5) * cellSize - this.width / 2,
      this.height / 2 - (row + 0.5) * this.cellHeight);
  }

  lift(tileId) {
    const { tile, element } = this.tiles.get(tileId);
    element.setSiblingIndex(this.root.childrenCount - 1);
    this.slideTo(element, element, this.motion.slideSeconds, this.liftScale(tile));
  }

  liftScale(tile) {
    return tile.block ? 1 : this.motion.tileLift;
  }

  move({ tileId, fromIndex, toIndex }) {
    const { tile, element } = this.tiles.get(tileId);
    const from = this.positionFor(fromIndex);
    const to = this.positionFor(toIndex);
    if (from.x === to.x) {
      element.x = from.x;
    } else {
      element.y = from.y;
    }

    this.slideTo(element, to, this.motion.slideSeconds, this.liftScale(tile));
  }

  follow(board, point) {
    const { drag, columns } = board;
    const center = this.positionFor(drag.index);
    const local = this.root.convertToNodeSpaceAR(point);
    const dx = local.x - center.x;
    const dy = local.y - center.y;
    const horizontal = Math.abs(dx / this.cellSize) >= Math.abs(dy / this.cellHeight);
    const step = horizontal ? Math.sign(dx) : -Math.sign(dy) * columns;
    const next = drag.index + step;
    const sameRow = Math.floor(next / columns) === Math.floor(drag.index / columns);
    let open = false;
    if (!horizontal || sameRow) {
      open = board.canTranslate ? board.canTranslate(drag, step, horizontal)
        : next >= 0 && next < board.cells.length && (!board.isPlayable || board.isPlayable(next)) && !board.tileAt(next);
    }
    const members = drag.members || [{ tile: drag.tile, index: drag.start }];
    for (const { tile, index } of members) {
      const position = this.positionFor(index + drag.index - drag.start);
      position.x += open && horizontal ? dx : 0;
      position.y += open && !horizontal ? dy : 0;
      this.slideTo(this.tiles.get(tile.id).element, position, this.motion.slideSeconds, this.liftScale(tile));
    }
  }

  settle(tileId, index, cancelled) {
    const { element } = this.tiles.get(tileId);
    const position = this.positionFor(index);
    if (cancelled) {
      cc.Tween.stopAllByTarget(element);
      element.setPosition(position);
      element.scale = 1;
      return;
    }

    cc.Tween.stopAllByTarget(element);
    const { x, y } = position;
    const { snapSeconds } = this.motion;
    const scale = 1 + Math.max(0, element.scale - 1) * 0.16;
    cc.tween(element).to(snapSeconds * 0.72, { x, y, scale }, { easing: 'quadOut' })
      .to(snapSeconds * 0.28, { scale: 1 }, { easing: 'quadOut' }).start();
  }

  slideTo(element, { x, y }, duration, scale) {
    cc.Tween.stopAllByTarget(element);
    cc.tween(element).to(duration, { x, y, scale }, { easing: 'quadOut' }).start();
  }

  takeTile(tileId, index, parent) {
    const { element, edge, height, face } = this.tiles.get(tileId);
    this.ui.setFrame(face, 'tile-face');
    face.setContentSize(edge, height);
    cc.Tween.stopAllByTarget(element);
    const start = parent.convertToNodeSpaceAR(element.convertToWorldSpaceAR(cc.v2()));
    const cell = parent.convertToNodeSpaceAR(this.root.convertToWorldSpaceAR(this.positionFor(index)));
    element.parent = parent;
    element.setPosition(start);
    this.tiles.delete(tileId);
    return { element, edge, cell };
  }
}

module.exports = BoardView;
