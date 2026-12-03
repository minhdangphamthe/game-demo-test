const ui = require('./puzzle-ui');

class BoardView {
  constructor(parent, layout, colors, motion) {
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

    const { cellSize, padding, radius, gap } = this.layout;
    this.width = this.columns * cellSize;
    this.height = this.rows * cellSize;
    const background = ui.panel(this.root, 'Board frame', 0, 0,
      this.width + padding * 2, this.height + padding * 2,
      radius, this.colors.panel, this.colors.border);

    const wells = background.getComponent(cc.Graphics);
    const edge = cellSize - gap;
    board.cells.forEach((tile, index) => {
      const { x, y } = this.positionFor(index);
      ui.roundRect(wells, x - edge / 2, y - edge / 2, edge, edge, 10, this.colors.well);
      if (tile) {
        this.createTile(tile, x, y, edge);
      }
    });
  }

  createTile(tile, x, y, edge) {
    const element = ui.node(`Tile ${tile.id}`, this.root, x, y, edge, edge);
    const graphics = element.addComponent(cc.Graphics);
    ui.text(element, 'Letter', tile.letter, 0, 2, 27, this.colors.ink);
    if (tile.word) {
      ui.text(element, 'Length', String(tile.word.text.length), edge * 0.31, -edge * 0.28,
        12, this.colors.ink);
    }

    const visual = { element, graphics, edge, colorName: undefined };
    this.tiles.set(tile.id, visual);
    this.paint(visual, tile.word && tile.word.color);
  }

  paint(visual, colorName) {
    if (visual.colorName === colorName) {
      return;
    }

    visual.colorName = colorName;
    const { edge, graphics } = visual;
    const palette = this.colors[colorName];
    const half = edge / 2;
    graphics.clear();
    ui.roundRect(graphics, -half, -half, edge, edge, 10,
      palette ? palette.shadow : this.colors.tileShadow);
    ui.roundRect(graphics, -half, -half + 4, edge, edge - 4, 10,
      palette ? palette.face : this.colors.tile);
  }

  applyColors(colorsByTile) {
    this.tiles.forEach((visual, tileId) => this.paint(visual, colorsByTile.get(tileId)));
  }

  indexAt(point) {
    const local = this.root.convertToNodeSpaceAR(point);
    const column = Math.floor((local.x + this.width / 2) / this.layout.cellSize);
    const row = Math.floor((this.height / 2 - local.y) / this.layout.cellSize);

    if (row < 0 || row >= this.rows || column < 0 || column >= this.columns) {
      return -1;
    }
    return row * this.columns + column;
  }

  positionFor(index) {
    const { cellSize } = this.layout;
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
    const { element, edge } = this.tiles.get(tileId);
    cc.Tween.stopAllByTarget(element);
    const point = this.root.convertToWorldSpaceAR(this.positionFor(index));
    element.parent = parent;
    element.setPosition(parent.convertToNodeSpaceAR(point));
    this.tiles.delete(tileId);
    return { element, edge };
  }
}

module.exports = BoardView;
