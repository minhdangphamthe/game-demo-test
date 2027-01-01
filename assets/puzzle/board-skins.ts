// @ts-nocheck
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

function makeFrame(view) {
  const { ui, root, width, height, colors } = view;
  const { padding } = view.layout;
  const frame = ui.sprite(root, 'Board frame', 'board-dark', 0, 0,
    width + padding * 2, height + padding * 3, colors.white);
  return (_, x, y, edge, cellHeight) => {
    view.cell(frame, x, y, edge, cellHeight, colors.well).opacity = 57;
  };
}

module.exports = { makeFrame };

export default module.exports;
const _export_makeFrame = module.exports.makeFrame;
export { _export_makeFrame as makeFrame };
