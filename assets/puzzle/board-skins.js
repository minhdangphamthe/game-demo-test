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

module.exports = { cellSkin };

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
  let shape;
  if (block.ids.length === 2) {
    shape = width === 2 ? 'pairH' : 'pairV';
  } else if (width === 2 && height === 2) {
    const filled = block.ids.map(local);
    shape = ['elBottomRight', 'elBottomLeft', 'elTopRight', 'elTopLeft']
      .find((_, index) => !filled.includes(index));
  }

  return shape ? (freeze > 0 ? 'ice-' : 'block-') + shape + '-' + local(id) : null;
}

module.exports.blockSkin = blockSkin;
