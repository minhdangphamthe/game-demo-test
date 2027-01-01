// @ts-nocheck
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

module.exports = {
  levelVersion: 1,
  mechanics: 1,
  reward: 10,
  layout: {
    width: 452,
    height: 812,
    backdrop: 'sky',
    coverViewport: true,
    stage: { settingsX: -192, x: -138, y: 363, width: 47, height: 51, font: 21 },
    score: { x: 167, y: 364, width: 99, height: 39, iconX: 35, textX: -15 },
    tray: { x: 0, y: 224, viewportOffset: 0.35, width: 321, height: 146, topicWidth: 0 },
    board: { minTouchTarget: 44, x: 1, y: 13, cellSize: 40, aspect: 1.12, maxWidth: 276, maxHeight: 267,
      gap: 2, padding: 5, font: 25, badge: 9 },
    result: { x: -53, tileSize: 28, tileGap: 1, baseline: 181, rowGap: 38 },
    completion: {
      titleYRatio: 0.359, titleRise: 5, cardYRatio: 0.01,
      cardWidth: 336, cardHeight: 260, buttonYRatio: -0.28,
      sparks: {
        seed: 17,
        lead: [
          { at: 0.16, x: 0.065, edge: 34, speed: 535, drift: -42, spin: -30, shape: 'star', color: 'warm' },
          { at: 0.14, x: 0.61, edge: 31, speed: 510, spin: 30, shape: 'glint', color: 'white' },
          { at: 0.27, x: 0.61, edge: 68, speed: 515, drift: 10, spin: -20, shape: 'star', color: 'warm', rim: true },
          { at: 0.35, x: 0.17, edge: 37, speed: 475, drift: 16, spin: 30, shape: 'star', color: 'white' },
          { at: 0.95, x: 0.36, edge: 36, speed: 485, drift: -12, spin: -35, shape: 'star', color: 'warm' },
        ],
        waves: [
          { at: 0.18, span: 0.63, count: 10, speed: [445, 585], styles: [
            { shape: 'glint', color: 'white', edge: [13, 29] },
            { shape: 'star', color: 'cyan', edge: [16, 27] },
            { shape: 'star', color: 'warm', edge: [12, 22] },
          ] },
          { at: 0.78, span: 0.78, count: 13, speed: [405, 555], styles: [
            { shape: 'glint', color: 'white', edge: [11, 26] },
            { shape: 'star', color: 'blue', edge: [16, 20] },
            { shape: 'star', color: 'cyan', edge: [18, 25] },
            { shape: 'glint', color: 'white', edge: [15, 26], rim: true },
          ] },
        ],
      },
    },
  },
  colors: {
    hud: '#FFFFFF',
    hudBorder: '#96B5DB',
    hudInk: '#245C9B',
    iconInk: '#FFFFFF',
    border: '#79B8EC',
    rim: '#E4F8FF',
    panel: '#BF7B43',
    well: '#A95B23',
    tile: '#7F8BAF',
    ink: '#FFFFFF',
    topic: '#2563A3',
    white: '#FFFFFF',
    coral: { face: '#EF7463', shadow: '#A6534A' },
    mint: { face: '#38BE75', shadow: '#288C59' },
    blue: { face: '#4831D5', shadow: '#21219E' },
    amber: { face: '#FA8200', shadow: '#BA5420' },
    pink: { face: '#F529B3', shadow: '#AF2088' },
    green: { face: '#78DF28', shadow: '#44AC1C' },
    teal: { face: '#46D7D7', shadow: '#279D9F' },
    purple: { face: '#9639E7', shadow: '#63239B' },
  },
  motion: {
    tileLift: 1.08,
    snapSeconds: 0.11,
    slideSeconds: 0.07,
    wordFlight: { hold: 0.18, travel: 0.34, stagger: 0.09, easing: 'quintOut' },
    thawFlight: { hold: 0.70, travel: 0.15, stagger: 0.082, easing: 'cubicOut' },
    completionDelay: 2.75,
    levelSeconds: 0.18,
    panelSeconds: 0.28,
    continueRevealDelay: 0.22,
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
