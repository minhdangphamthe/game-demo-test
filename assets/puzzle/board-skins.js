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
