function makeFrame(view) {
  const { ui, root, width, height, colors } = view;
  const { padding } = view.layout;
  const frame = ui.sprite(root, 'Board frame', 'board-dark', 0, 0,
    width + padding * 2, height + padding * 3, colors.white);
  return (_, x, y, edge, cellHeight) => {
    ui.sprite(frame, 'Cell well', 'well', x, y, edge, cellHeight, colors.well).opacity = 57;
  };
}

module.exports = { makeFrame };
