// @ts-nocheck
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const wordFlight = { hold: 0.122, travel: 0.155, stagger: 0.10, easing: 'quadOut' };

module.exports = {
  levelVersion: 1,
  mechanics: 0,
  reward: 10,
  layout: {
    width: 486,
    height: 868,
    backdrop: 'galaxy',
    coverViewport: true,
    stage: { settingsX: -204, x: -148, y: 389, width: 47, height: 50, font: 25 },
    score: { x: 168, y: 389, width: 115, height: 39, iconX: -40, textX: 16,
      icon: 'reward-crystal', iconHeight: 39 },
    tray: { x: -2, y: 258, viewportOffset: 0.35, width: 372, height: 131, topicWidth: 128 },
    board: { minTouchTarget: 44, x: -2, y: 7, cellSize: 62, aspect: 1.05, maxWidth: 371, maxHeight: 293,
      gap: 5, padding: 5, font: 29, badge: 12 },
    result: { x: -44, tileSize: 31, tileGap: 3, baseline: 245, rowGap: 38 },
    completion: {
      titleYRatio: 0.32, cardYRatio: 0.005, cardWidth: 418, cardHeight: 299, buttonYRatio: -0.30,
      rewardStartScale: 0.55, rewardPopScale: 1.045, rewardSettleSeconds: 0.34,
      glowSize: 326, glowDegreesPerSecond: 9,
    },
  },
  colors: {
    hud: '#17123E',
    hudBorder: '#312067',
    hudInk: '#FFFFFF',
    iconInk: '#2879E9',
    border: '#5233AD',
    rim: '#52C1E9',
    panel: '#151130',
    well: '#6E5BFF',
    tile: '#FFFFFF',
    ink: '#2D5EB1',
    topic: '#FFFFFF',
    white: '#FFFFFF',
    coral: { face: '#EF7463', shadow: '#A6534A' },
    mint: { face: '#38BE75', shadow: '#288C59' },
    blue: { face: '#2867FF', shadow: '#174899' },
    amber: { face: '#FA8200', shadow: '#BA5420' },
    pink: { face: '#F332B8', shadow: '#AF2088' },
    green: { face: '#73E02D', shadow: '#44AC1C' },
    teal: { face: '#46D7D7', shadow: '#279D9F' },
    purple: { face: '#9639E7', shadow: '#63239B' },
  },
  motion: {
    tileLift: 1.08,
    snapSeconds: 0.11,
    slideSeconds: 0.07,
    wordFlight,
    lastWordFlight: { ...wordFlight, settleDelay: 0.213 },
    completionDelay: 1.42,
    levelSeconds: 0.18,
    panelSeconds: 0.28,
    pressSeconds: 0.24,
    comboSeconds: 0.23,
    rewardPulseSeconds: 0.38,
    buttonTransitionSeconds: 0.075,
    buttonFlashSeconds: 0.26,
  },
  music: { asset: 'audio/background-music', volume: 0.12 },
  sounds: {
    touch: { asset: 'audio/tile-pick', volume: 0.22 },
    snap: { asset: 'audio/tile-place', volume: 0.32 },
    fly: { asset: 'audio/word-fly', volume: 0.18 },
    tray: { asset: 'audio/tray-land', volume: 0.21 },
    word: { asset: 'audio/word-found', volume: 0.46 },
    combo: { asset: 'audio/combo', volume: 0.44 },
    complete: { asset: 'audio/level-complete', volume: 0.46 },
    button: { asset: 'audio/button-click', volume: 0.36 },
  },
};

export default module.exports;
const _export_levelVersion = module.exports.levelVersion;
const _export_mechanics = module.exports.mechanics;
const _export_reward = module.exports.reward;
const _export_layout = module.exports.layout;
const _export_colors = module.exports.colors;
const _export_motion = module.exports.motion;
const _export_music = module.exports.music;
const _export_sounds = module.exports.sounds;
export { _export_levelVersion as levelVersion, _export_mechanics as mechanics, _export_reward as reward, _export_layout as layout, _export_colors as colors, _export_motion as motion, _export_music as music, _export_sounds as sounds };
