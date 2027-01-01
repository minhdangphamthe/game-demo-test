// @ts-nocheck
import { tween, v2 } from 'cc';
import * as __req_grid_rim from './grid-rim';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const addGridRim = ((__req_grid_rim as any).default ?? __req_grid_rim);

const ICE_CHIPS = [
  { x: -0.46, y: 0.17, size: 0.51, drift: -0.27, lift: 0.20, angle: 61, spin: -99 },
  { x: -0.32, y: -0.04, size: 0.45, drift: -0.21, lift: 0.11, angle: 119, spin: -71 },
  { x: -0.12, y: -0.07, size: 0.73, drift: -0.02, lift: 0.14, angle: -24, spin: 75 },
  { x: 0.08, y: 0.15, size: 0.57, drift: 0.12, lift: 0.32, angle: -28, spin: 68 },
  { x: 0.27, y: -0.05, size: 0.62, drift: 0.10, lift: 0.12, angle: 39, spin: 79 },
  { x: 0.01, y: -0.25, size: 0.46, drift: -0.16, lift: 0.22, angle: 91, spin: -102 },
  { x: 0.46, y: -0.16, size: 0.47, drift: 0.25, lift: 0.07, angle: 24, spin: 108 },
  { x: 0.33, y: -0.33, size: 0.37, drift: 0.13, lift: 0.13, angle: -26, spin: 65 },
  { x: -0.21, y: 0.29, size: 0.22, drift: -0.09, lift: 0.18, angle: 70, spin: -81 },
  { x: 0.39, y: 0.21, size: 0.24, drift: 0.22, lift: 0.30, angle: -88, spin: 63 },
  { x: -0.59, y: 0.04, size: 0.25, drift: -0.15, lift: 0.16, angle: 32, spin: 94 },
  { x: 0.06, y: 0.35, size: 0.23, drift: 0.17, lift: 0.28, angle: 142, spin: -108 },
];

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

function scatterIce(view, origin, edge, height) {
  ICE_CHIPS.forEach(({ x, y, size, drift, lift, angle, spin }, index) => {
    const name = 'ice-shard-' + index % 3;
    const chipSize = size * edge;
    const startX = origin.x + x * edge;
    const startY = origin.y + y * height;
    const apexY = startY + lift * height;
    const sideTravel = drift * edge;
    const shard = view.ui.sprite(view.effectsLayer, 'Ice shard', name,
      startX, startY, chipSize, chipSize, view.colors.white);
    shard.angle = angle;
    tween(shard)
      .to(0.23, { x: startX + sideTravel * 0.68, y: apexY, angle: angle + spin * 0.32, scale: 0.82 },
        { easing: 'quadOut' })
      .to(0.20, { x: startX + sideTravel * 0.84, y: apexY - height * 0.09,
        angle: angle + spin * 0.54, scale: 0.68, opacity: 225 })
      .to(0.39 + index % 3 * 0.022, { x: startX + sideTravel, y: startY - height * 0.91,
        angle: angle + spin, scale: 0.30, opacity: 0 }, { easing: 'quadIn' })
      .call(() => shard.destroy()).start();
  });
}

function breakIce(view, { element, edge, height }) {
  if (!view.ui.frames.has('ice-shard-0')) {
    return;
  }
  const layer = view.effectsLayer;
  const origin = layer.convertToNodeSpaceAR(element.convertToWorldSpaceAR(v2(0, height * 0.50)));
  scatterIce(view, origin, edge, height);
}

module.exports = { makeFrame, breakIce };

export default module.exports;
const _export_makeFrame = module.exports.makeFrame;
const _export_breakIce = module.exports.breakIce;
export { _export_makeFrame as makeFrame, _export_breakIce as breakIce };
