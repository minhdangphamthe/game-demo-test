// @ts-nocheck
import * as __req_grid_rim from './grid-rim';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const addGridRim = ((__req_grid_rim as any).default ?? __req_grid_rim);

function cellSkin(board, index) {
  const { columns } = board;
  const column = index % columns;
  const vertical = !board.isPlayable(index - columns) ? 'Top'
    : !board.isPlayable(index + columns) ? 'Bot' : '';
  const horizontal = column === 0 || !board.isPlayable(index - 1) ? 'Left'
    : column === columns - 1 || !board.isPlayable(index + 1) ? 'Right' : '';

  if (vertical && horizontal) {
    return 'BG_Corner_' + vertical + horizontal;
  }

  return vertical || horizontal ? 'BG_Edge_' + (vertical || horizontal) : 'BG_Center';
}

function makeFrame(view, board) {
  const { ui, root, width, height, cellSize, cellHeight, colors } = view;
  const { padding } = view.layout;
  const frame = ui.node('Board frame', root);
  const cutout = board.cells.some((_, index) => !board.isPlayable(index));
  if (cutout) {
    addGridRim(view, board, frame);
  } else {
    ui.panel(frame, 'Outline', 0, 0, width + padding * 2, height + padding * 2, colors.panel, colors.border);
  }
  return (index, x, y, edge, tileHeight) => {
    if (cutout) {
      ui.sprite(frame, 'Grid skin', cellSkin(board, index), x, y, cellSize, cellHeight, colors.white, 'well');
    }
    view.cell(frame, x, y, edge - 2, tileHeight - 3, colors.well);
  };
}

function blockSkin({ block, id, freeze }, columns) {
  if (!block) {
    return null;
  }

  const rows = block.ids.map((i) => Math.floor(i / columns));
  const cols = block.ids.map((i) => i % columns);
  const top = Math.min(...rows);
  const left = Math.min(...cols);
  const width = Math.max(...cols) - left + 1;
  const height = Math.max(...rows) - top + 1;
  const local = (i) => (Math.floor(i / columns) - top) * width + i % columns - left;
  const prefix = freeze > 0 ? 'ice-' : 'block-';
  const segment = local(id);
  if (block.ids.length === 3 && (width === 1 || height === 1)) {
    const orientation = width === 1 ? 'pairV' : 'pairH';
    return prefix + orientation + '-' + [0, 'middle', 1][segment];
  }

  let shape;
  if (block.ids.length === 2) {
    shape = width === 2 ? 'pairH' : 'pairV';
  } else if (width === 2 && height === 2) {
    const filled = block.ids.map(local);
    shape = ['elBottomRight', 'elBottomLeft', 'elTopRight', 'elTopLeft']
      .find((_, index) => !filled.includes(index));
  }

  return shape ? prefix + shape + '-' + segment : null;
}

module.exports = { makeFrame, blockSkin };

export default module.exports;
const _export_makeFrame = module.exports.makeFrame;
const _export_blockSkin = module.exports.blockSkin;
export { _export_makeFrame as makeFrame, _export_blockSkin as blockSkin };
