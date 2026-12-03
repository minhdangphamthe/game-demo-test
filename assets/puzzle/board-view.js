const { cellSkin, blockSkin } = require('./board-skins');

class BoardView {
  constructor(parent, layout, colors, motion, ui) {
    this.ui = ui;
    this.root = ui.node('Board', parent, 0, layout.y);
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

    const { ui } = this;
    const { cellSize, maxWidth, maxHeight, padding, gap } = this.layout;
    this.cellSize = Math.min(cellSize, maxWidth / this.columns, maxHeight / this.rows);
    this.width = this.columns * this.cellSize;
    this.height = this.rows * this.cellSize;

    const irregular = board.cells.some((_, index) => !board.isPlayable(index));
    const frame = irregular
      ? ui.node('Board frame', this.root)
      : ui.panel(this.root, 'Board frame', 0, 0,
        this.width + padding * 2, this.height + padding * 2,
        this.colors.panel, this.colors.border);

    const edge = this.cellSize - gap;
    board.cells.forEach((tile, index) => {
      if (!board.isPlayable(index)) {
        return;
      }

      const { x, y } = this.positionFor(index);
      if (irregular) {
        ui.panel(frame, 'Cell outline', x, y, this.cellSize, this.cellSize,
          this.colors.panel, this.colors.border);
        ui.sprite(frame, 'Grid skin', cellSkin(board, index), x, y, this.cellSize, this.cellSize,
          this.colors.well, 'well').opacity = 85;
      }
      ui.sprite(frame, 'Cell well', 'well', x, y, edge, edge, this.colors.well);
      if (tile) {
        this.createTile(tile, x, y, edge);
      }
    });
  }

  createTile(tile, x, y, edge) {
    const { ui } = this;
    const element = ui.node(`Tile ${tile.id}`, this.root, x, y, edge, edge);
    const shadow = ui.sprite(element, 'Tile depth', 'tile-depth', 0, 0, edge, edge, this.colors.tileShadow);
    const links = [];
    if (tile.block) {
      const { ids } = tile.block;
      const right = (tile.id + 1) % this.columns !== 0 && ids.includes(tile.id + 1);
      const below = ids.includes(tile.id + this.columns);
      const gap = this.layout.gap;
      if (right) {
        links.push(ui.sprite(element, 'Link right', 'rounded', this.cellSize / 2, 0,
          gap * 3, edge * 0.32, this.colors.link));
      }
      if (below) {
        links.push(ui.sprite(element, 'Link down', 'rounded', 0, -this.cellSize / 2,
          edge * 0.32, gap * 3, this.colors.link));
      }
    }
    const face = ui.sprite(element, 'Tile face', 'tile-face', 0, 2, edge, edge - 4, this.colors.tile);
    const scale = this.cellSize / this.layout.cellSize;
    const letter = ui.text(element, 'Letter', tile.letter, 0, 2, 27 * scale, this.colors.ink);
    if (tile.word) {
      ui.text(element, 'Length', String(tile.word.text.length), edge * 0.31, -edge * 0.28,
        12 * scale, this.colors.ink);
    }

    const counter = tile.freeze > 0 && (!tile.block || tile.block.ids[0] === tile.id)
      ? ui.text(element, 'Freeze counter', '', edge * 0.30, edge * 0.28, 15 * scale, this.colors.ink)
      : null;
    const visual = { tile, element, face, shadow, letter, counter, edge, links };
    this.tiles.set(tile.id, visual);
    this.paint(visual);
  }

  paint(visual, previewColor) {
    const { tile, face, shadow, letter, counter, links } = visual;
    const colorName = previewColor || (tile.word && tile.word.color);
    if (visual.colorName === colorName && visual.freeze === tile.freeze) {
      return;
    }

    visual.colorName = colorName;
    visual.freeze = tile.freeze;
    const frozen = tile.freeze > 0;
    if (counter) {
      counter.string = String(tile.freeze);
      counter.node.active = frozen;
    }

    letter.node.opacity = frozen ? 150 : 255;
    for (const link of links) {
      this.ui.tint(link, frozen ? this.colors.ice.shadow : this.colors.link);
    }

    const palette = frozen ? this.colors.ice : this.colors[colorName];
    this.ui.tint(shadow, palette ? palette.shadow : this.colors.tileShadow);
    this.ui.tint(face, palette ? palette.face : this.colors.tile);
    this.ui.setFrame(face, blockSkin(tile, this.columns) || (frozen ? 'ice' : 'tile-face'), 'tile-face');
  }

  updateTiles(colorsByTile) {
    this.tiles.forEach((visual, tileId) => this.paint(visual, colorsByTile.get(tileId)));
  }

  indexAt(point) {
    const local = this.root.convertToNodeSpaceAR(point);
    const column = Math.floor((local.x + this.width / 2) / this.cellSize);
    const row = Math.floor((this.height / 2 - local.y) / this.cellSize);

    if (row < 0 || row >= this.rows || column < 0 || column >= this.columns) {
      return -1;
    }
    return row * this.columns + column;
  }

  positionFor(index) {
    const { cellSize } = this;
    const column = index % this.columns;
    const row = Math.floor(index / this.columns);
    return cc.v2((column + 0.5) * cellSize - this.width / 2,
      this.height / 2 - (row + 0.5) * cellSize);
  }

  lift(tileId) {
    const { element } = this.tiles.get(tileId);
    cc.Tween.stopAllByTarget(element);
    element.setSiblingIndex(this.root.childrenCount - 1);
    element.scale = this.motion.tileLift;
  }

  move({ tileId, fromIndex, toIndex }) {
    const { element } = this.tiles.get(tileId);
    const from = this.positionFor(fromIndex);
    const to = this.positionFor(toIndex);
    if (from.x === to.x) {
      element.x = from.x;
    } else {
      element.y = from.y;
    }

    this.slideTo(element, to, this.motion.slideSeconds, this.motion.tileLift);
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

    this.slideTo(element, position, this.motion.snapSeconds, 1);
  }

  slideTo(element, { x, y }, duration, scale) {
    cc.Tween.stopAllByTarget(element);
    cc.tween(element).to(duration, { x, y, scale }, { easing: 'quadOut' }).start();
  }

  takeTile(tileId, index, parent) {
    const { element, edge, links, face } = this.tiles.get(tileId);
    this.ui.setFrame(face, 'tile-face');
    for (const link of links) {
      link.active = false;
    }
    cc.Tween.stopAllByTarget(element);
    const point = this.root.convertToWorldSpaceAR(this.positionFor(index));
    element.parent = parent;
    element.setPosition(parent.convertToNodeSpaceAR(point));
    this.tiles.delete(tileId);
    return { element, edge };
  }
}

module.exports = BoardView;
