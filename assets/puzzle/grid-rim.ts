// @ts-nocheck
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const CORNER_HALF = 14;

function addGridRim(view, board, frame, fill) {
  const { ui, cellSize, cellHeight, colors } = view;
  const { rows, columns } = board;
  if (fill) {
    board.cells.forEach((_, index) => {
      if (board.isPlayable(index)) {
        const { x, y } = view.positionFor(index);
        ui.sprite(frame, 'Board fill', 'pixel', x, y, cellSize, cellHeight, fill);
      }
    });
  }

  const playable = (row, column) => row >= 0 && row < rows && column >= 0 && column < columns
    && board.isPlayable(row * columns + column);
  const span = CORNER_HALF * 2;
  for (let row = 0; row <= rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      const x = (column - columns / 2) * cellSize;
      const y = (rows / 2 - row) * cellHeight;
      const nw = playable(row - 1, column - 1);
      const ne = playable(row - 1, column);
      const se = playable(row, column);
      const sw = playable(row, column - 1);
      const corner = Number(nw) + 2 * Number(ne) + 4 * Number(se) + 8 * Number(sw);
      if (corner && corner !== 15) {
        ui.sprite(frame, 'Board rim corner', 'grid-rim-' + corner, x, y, span, span, colors.white);
      }
      if (column < columns && ne !== se) {
        ui.sprite(frame, 'Board rim edge', 'grid-rim-h', x + cellSize / 2, y,
          cellSize - span, span, colors.white);
      }
      if (row < rows && sw !== se) {
        ui.sprite(frame, 'Board rim edge', 'grid-rim-v', x, y - cellHeight / 2,
          span, cellHeight - span, colors.white);
      }
    }
  }
}

module.exports = addGridRim;

export default module.exports;
