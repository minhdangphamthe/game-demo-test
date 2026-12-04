const addGridRim = require('./grid-rim');

function makeFrame(view, board) {
  const { ui, root, width, height, colors } = view;
  const { padding } = view.layout;
  const frame = ui.node('Board frame', root);
  if (board.cells.some((_, index) => !board.isPlayable(index))) {
    addGridRim(view, board, frame, colors.panel);
  } else {
    ui.panel(frame, 'Outline', 0, 0, width + padding * 2, height + padding * 2, colors.panel, colors.border);
  }
  return (_, x, y, edge, tileHeight) => {
    view.cell(frame, x, y, edge - 2, tileHeight - 3, colors.well);
  };
}

function breakIce(view, { element, edge }) {
  view.ui.prepareEffect('ice').catch(() => {});
  for (let index = 0; index < 8; index += 1) {
    const angle = index * Math.PI / 4;
    const size = 7 + index % 3 * 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const x = element.x + dx * edge * 0.18;
    const y = element.y + dy * edge * 0.18;
    const name = 'ice-shard-' + index % 3;
    const shard = view.ui.sprite(view.root, 'Ice shard', name, x, y, size, size, view.colors.white);
    shard.angle = index * 29;
    cc.tween(shard)
      .to(0.14, { x: x + dx * edge * 0.43, y: y + dy * edge * 0.46, angle: shard.angle + 40 },
        { easing: 'quadOut' })
      .to(0.56 + index % 2 * 0.08, {
        x: x + dx * edge * 0.61,
        y: y + dy * edge * 0.39 - edge * 0.53,
        angle: shard.angle + 112,
        opacity: 0,
      }, { easing: 'quadIn' }).call(() => shard.destroy()).start();
  }
}

module.exports = { makeFrame, breakIce };
