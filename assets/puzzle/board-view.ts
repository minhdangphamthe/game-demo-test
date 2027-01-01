// @ts-nocheck
import { Tween, tween, v2 } from 'cc';
import * as __req_board_skins from './board-skins';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const skin = ((__req_board_skins as any).default ?? __req_board_skins);

class BoardView {
  constructor(parent, layout, colors, motion, ui) {
    this.ui = ui;
    this.layer = ui.node('Board layer', parent, layout.x, layout.y);
    this.layout = layout;
    this.colors = colors;
    this.motion = motion;
    this.tiles = new Map();
  }

  show(board, pack) {
    if (this.root) {
      this.root.removeFromParent(false);
      this.root.destroy();
    }
    this.pack = pack;
    this.root = this.ui.prefab('board', 'Board', this.layer, 0, 0, undefined, undefined, pack);
    this.tiles.clear();
    this.rows = board.rows;
    this.columns = board.columns;

    const { cellSize, aspect, maxWidth, maxHeight, gap } = this.layout;
    this.cellSize = Math.min(cellSize, maxWidth / this.columns, maxHeight / (this.rows * aspect));
    this.cellHeight = this.cellSize * aspect;
    this.width = this.columns * this.cellSize;
    this.height = this.rows * this.cellHeight;
    const edge = this.cellSize - gap;
    const height = this.cellHeight - gap;

    const drawWell = skin.makeFrame(this, board);
    board.cells.forEach((tile, index) => {
      if (!board.isPlayable(index)) {
        return;
      }

      const { x, y } = this.positionFor(index);
      drawWell(index, x, y, edge, height);
      if (tile) {
        this.createTile(tile, x, y, edge, height);
      }
    });
  }

  createTile(tile, x, y, edge, height) {
    const { ui, colors } = this;
    const kind = tile.freeze > 0 ? 'blocker' : 'tile';
    const element = ui.prefab(kind, `Tile ${tile.id}`, this.root, x, y, edge, height, this.pack);
    const scale = this.cellSize / this.layout.cellSize;
    const face = ui.bindSprite(element.getChildByName('Tile face'),
      kind === 'blocker' ? 'ice' : 'tile-face', edge, height, colors.tile, 'tile-face');
    const letter = ui.bindLabel(element.getChildByName('Letter'), tile.letter, this.layout.font * scale, colors.ink);
    const length = element.getChildByName('Length');
    if (tile.word) {
      length.x += edge * 0.31;
      length.y -= height * 0.26;
      ui.bindLabel(length, String(tile.word.text.length), this.layout.badge * scale, colors.white);
    }
    length.active = Boolean(tile.word);
    const freeze = element.getChildByName('Freeze counter');
    const counter = tile.freeze > 0 && (!tile.block || tile.block.ids[0] === tile.id)
      ? ui.bindLabel(freeze, '', this.layout.font * 0.86 * scale, '#163775')
      : null;
    if (freeze) {
      freeze.active = Boolean(counter);
    }
    const visual = { tile, element, face, letter, counter, edge, height };

    this.tiles.set(tile.id, visual);
    this.paint(visual);
  }

  cell(parent, x, y, width, height, color) {
    const element = this.ui.prefab('cell', 'Cell well', parent, x, y, width, height, this.pack);
    return this.ui.bindSprite(element, 'well', width, height, color);
  }

  paint(visual, previewColor, separateGroup) {
    const { tile, face, letter } = visual;
    const name = previewColor || (tile.word && tile.word.color);
    const color = this.colors[name];

    const frozen = tile.freeze > 0;
    if (visual.wasFrozen && !frozen && skin.breakIce) {
      skin.breakIce(this, visual);
    }
    visual.wasFrozen = frozen;
    if (visual.counter) {
      visual.counter.string = String(tile.freeze);
      visual.counter.node.active = frozen;
    }
    letter.node.active = !frozen || !visual.counter;

    const groupSkin = !separateGroup && skin.blockSkin && skin.blockSkin(tile, this.columns);
    this.ui.setFrame(face, groupSkin || (frozen ? 'ice' : 'tile-face'), 'tile-face');
    const gap = groupSkin ? this.layout.gap : 0;
    face.setContentSize(visual.edge + gap, visual.height + gap);

    this.ui.tint(face, frozen ? this.colors.white : color ? color.face : this.colors.tile);
    this.ui.tint(letter.node, color ? this.colors.white : this.colors.ink);
  }

  updateTiles(colorsByTile, matchingTiles) {
    this.tiles.forEach((visual, tileId) =>
      this.paint(visual, colorsByTile.get(tileId), matchingTiles && matchingTiles.has(tileId)));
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
    return v2((column + 0.5) * cellSize - this.width / 2,
      this.height / 2 - (row + 0.5) * this.cellHeight);
  }

  lift(tileId) {
    const { tile, element } = this.tiles.get(tileId);
    element.setSiblingIndex(this.root.children.length - 1);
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
    const open = board.canTranslate(drag, step, horizontal);
    for (const { tile, index } of drag.members) {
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
      Tween.stopAllByTarget(element);
      element.setPosition(position);
      element.scale = 1;
      return;
    }

    Tween.stopAllByTarget(element);
    const { x, y } = position;
    const { snapSeconds } = this.motion;
    const scale = 1 + Math.max(0, element.scale - 1) * 0.16;
    tween(element).to(snapSeconds * 0.72, { x, y, scale }, { easing: 'quadOut' })
      .to(snapSeconds * 0.28, { scale: 1 }, { easing: 'quadOut' }).start();
  }

  slideTo(element, { x, y }, duration, scale) {
    Tween.stopAllByTarget(element);
    tween(element).to(duration, { x, y, scale }, { easing: 'quadOut' }).start();
  }

  takeTile(tileId, index, parent, color) {
    const { element, edge, height, face, letter } = this.tiles.get(tileId);
    this.ui.setFrame(face, 'tile-face');
    face.setContentSize(edge, height);
    if (color) {
      this.ui.tint(face, this.colors[color].face);
      this.ui.tint(letter.node, this.colors.white);
    }
    Tween.stopAllByTarget(element);
    const start = parent.convertToNodeSpaceAR(element.convertToWorldSpaceAR(v2()));
    const cell = parent.convertToNodeSpaceAR(this.root.convertToWorldSpaceAR(this.positionFor(index)));
    element.parent = parent;
    element.setPosition(start);
    this.tiles.delete(tileId);
    return { element, edge, cell };
  }
}

module.exports = BoardView;

export default module.exports;
