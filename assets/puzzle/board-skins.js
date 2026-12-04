function drawGridOutline(node, board, width, height, fill) {
  const { columns, rows } = board;
  const background = new cc.Node('Board fill');
  const frame = new cc.Node('Board outline');
  node.addChild(background);
  node.addChild(frame);
  const backing = background.addComponent(cc.Graphics);
  const outline = frame.addComponent(cc.Graphics);
  const xAt = (x) => (x - columns / 2) * width;
  const yAt = (y) => (rows / 2 - y) * height;
  const edges = [];
  const add = (x0, y0, x1, y1) => edges.push({ x0, y0, x1, y1 });
  board.cells.forEach((_, index) => {
    if (!board.isPlayable(index)) {
      return;
    }
    const x = index % columns;
    const y = Math.floor(index / columns);
    backing.rect(xAt(x), yAt(y + 1), width, height);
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
  backing.fillColor = cc.color().fromHEX(fill);
  backing.fill();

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
    paths.push(path.slice(0, -1));
  }

  const radius = Math.min(width, height) * 0.14;
  outline.lineJoin = cc.Graphics.LineJoin.ROUND;
  for (const [lineWidth, color, drop] of [[21, '#7D502F', 2], [21, '#DD9345', 0],
    [15, '#FFE1A4', 0], [10, '#A85D29', 0], [5, '#C77D41', 0]]) {
    outline.lineWidth = lineWidth;
    outline.strokeColor = cc.color().fromHEX(color);
    for (const path of paths) {
      path.forEach(([x, y], index) => {
        const [beforeX, beforeY] = path[(index + path.length - 1) % path.length];
        const [afterX, afterY] = path[(index + 1) % path.length];
        const pointX = xAt(x);
        const pointY = yAt(y) - drop;
        const entryX = pointX + Math.sign(beforeX - x) * radius;
        const entryY = pointY + Math.sign(y - beforeY) * radius;
        if (index === 0) {
          outline.moveTo(entryX, entryY);
        } else {
          outline.lineTo(entryX, entryY);
        }
        outline.quadraticCurveTo(pointX, pointY, pointX + Math.sign(afterX - x) * radius,
          pointY + Math.sign(y - afterY) * radius);
      });
      outline.close();
    }
    outline.stroke();
  }
}

module.exports = { drawGridOutline };
