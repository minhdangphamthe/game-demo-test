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

function drawGridOutline(node, board, width, height) {
  const { columns, rows } = board;
  const edges = [];
  const add = (x0, y0, x1, y1) => edges.push({ x0, y0, x1, y1 });
  board.cells.forEach((_, index) => {
    if (!board.isPlayable(index)) {
      return;
    }
    const x = index % columns;
    const y = Math.floor(index / columns);
    if (!board.isPlayable(index - columns)) {
      add(x, y, x + 1, y);
    }
    if (x === columns - 1 || !board.isPlayable(index + 1)) {
      add(x + 1, y, x + 1, y + 1);
    }
    if (!board.isPlayable(index + columns)) {
      add(x + 1, y + 1, x, y + 1);
    }
    if (x === 0 || !board.isPlayable(index - 1)) {
      add(x, y + 1, x, y);
    }
  });

  const paths = [];
  while (edges.length) {
    const start = edges.pop();
    const path = [[start.x0, start.y0]];
    let edge = start;
    while (edge) {
      const { x1, y1 } = edge;
      path.push([x1, y1]);
      const index = edges.findIndex(({ x0, y0 }) => x0 === x1 && y0 === y1);
      edge = (x1 === start.x0 && y1 === start.y0) || index === -1 ? null : edges.splice(index, 1)[0];
    }
    paths.push(path);
  }

  const outline = node.addComponent(cc.Graphics);
  outline.lineJoin = cc.Graphics.LineJoin.ROUND;
  for (const [lineWidth, color, drop] of [[15, '#7D502F', 2], [15, '#DD9345', 0],
    [11, '#FFE1A4', 0], [7, '#A85D29', 0], [4, '#C77D41', 0]]) {
    outline.lineWidth = lineWidth;
    outline.strokeColor = cc.color().fromHEX(color);
    for (const path of paths) {
      path.forEach(([x, y], index) => {
        const pointX = (x - columns / 2) * width;
        const pointY = (rows / 2 - y) * height - drop;
        if (index === 0) {
          outline.moveTo(pointX, pointY);
        } else {
          outline.lineTo(pointX, pointY);
        }
      });
      outline.close();
    }
    outline.stroke();
  }
}

function makeFrame(view, board) {
  const { ui, root, width, height, cellSize, cellHeight, colors } = view;
  const { padding } = view.layout;
  const frame = ui.node('Board frame', root);
  const cutout = board.cells.some((_, index) => !board.isPlayable(index));
  if (cutout) {
    drawGridOutline(frame, board, cellSize, cellHeight);
  } else {
    ui.panel(frame, 'Outline', 0, 0, width + padding * 2, height + padding * 2, colors.panel, colors.border);
  }
  return (index, x, y, edge, tileHeight) => {
    if (cutout) {
      ui.sprite(frame, 'Grid skin', cellSkin(board, index), x, y, cellSize, cellHeight, colors.white, 'well');
    }
    ui.sprite(frame, 'Cell well', 'well', x, y, edge - 2, tileHeight - 3, colors.well);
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
