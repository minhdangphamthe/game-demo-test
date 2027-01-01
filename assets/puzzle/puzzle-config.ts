// @ts-nocheck
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

const linkedWordFlight = { hold: 0.13, travel: 0.15, stagger: 0.104, easing: 'quadOut', settleDelay: 0.16 };

module.exports = {
  levelVersion: 1,
  mechanics: 2,
  reward: 10,
  layout: {
    width: 452,
    height: 812,
    backdrop: 'sky',
    coverViewport: true,
    stage: { settingsX: -187, x: -135, y: 363, width: 47, height: 51, font: 21 },
    score: { x: 167, y: 364, width: 99, height: 39, iconX: 35, textX: -15 },
    tray: { x: 0, y: 228, viewportOffset: 0.35, width: 315, height: 146, topicWidth: 0 },
    board: { minTouchTarget: 44, x: 0, y: 22, cellSize: 33.5, aspect: 1.12, maxWidth: 276, maxHeight: 267,
      gap: 2, padding: 5, font: 22, badge: 9 },
    result: { x: -51, tileSize: 27, tileGap: 1, baseline: 185, rowGap: 36 },
    completion: {
      titleYRatio: 0.362, titleRise: 5, cardYRatio: 0.01,
      cardWidth: 336, cardHeight: 260, buttonYRatio: -0.28,
      sparks: {
        seed: 33,
        lead: [
          { at: 0.15, x: 0.385, edge: 36, speed: 630, drift: 45, spin: 22, shape: 'star', color: 'warm' },
          { at: 0.15, x: 0.46, edge: 50, speed: 393, drift: -10, spin: -30, shape: 'star', color: 'cyan', rim: true },
          { at: 0.19, x: 0.73, edge: 25, speed: 732, drift: 18, spin: 28, shape: 'glint', color: 'white' },
          { at: 0.20, x: 0.72, edge: 22, speed: 420, drift: -6, spin: -23, shape: 'star', color: 'blue' },
          { at: 0.69, x: 0.50, edge: 65, speed: 650, drift: 17, spin: -24, shape: 'star', color: 'warm', rim: true },
          { at: 0.68, x: 0.31, edge: 41, speed: 400, drift: 8, spin: 22, shape: 'star', color: 'white' },
          { at: 0.72, x: 0.78, edge: 28, speed: 490, drift: -12, spin: 35, shape: 'star', color: 'cyan' },
        ],
        waves: [
          { at: 0.09, span: 0.88, count: 15, speed: [410, 695], styles: [
            { shape: 'glint', color: 'white', edge: [9, 20] },
            { shape: 'glint', color: 'white', edge: [17, 23], rim: true },
            { shape: 'star', color: 'cyan', edge: [12, 23] },
            { shape: 'glint', color: 'white', edge: [9, 24] },
            { shape: 'star', color: 'blue', edge: [14, 21] },
          ] },
          { at: 0.83, span: 0.58, count: 7, speed: [430, 590], styles: [
            { shape: 'glint', color: 'white', edge: [10, 21] },
            { shape: 'star', color: 'warm', edge: [22, 37] },
            { shape: 'star', color: 'cyan', edge: [18, 25] },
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
    blue: { face: '#403CCD', shadow: '#21219E' },
    amber: { face: '#FA8200', shadow: '#BA5420' },
    pink: { face: '#F332B8', shadow: '#AF2088' },
    green: { face: '#78DF28', shadow: '#44AC1C' },
    teal: { face: '#40DBD5', shadow: '#279D9F' },
    purple: { face: '#9639E7', shadow: '#63239B' },
  },
  motion: {
    tileLift: 1.08,
    snapSeconds: 0.11,
    slideSeconds: 0.07,
    wordFlight: { ...linkedWordFlight, hold: 0.10, settleDelay: 0.19 },
    linkedWordFlight,
    lastWordFlight: { hold: 0, travel: 0.17, stagger: 0.102, easing: 'quadOut', settleDelay: 0.12 },
    revealWordTogether: true,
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
