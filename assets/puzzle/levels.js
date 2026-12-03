module.exports = [
  {
    number: 8,
    startingScore: 360,
    topic: 'PLANT',
    board: [
      ['Y', null, 'P', 'A'],
      ['L', 'E', 'L', null],
      ['#', { letter: 'I', freeze: 1 }, null, '#'],
    ],
    words: [
      { text: 'PEA', anchor: [0, 2], color: 'amber' },
      { text: 'LILY', anchor: [1, 0], color: 'teal' },
    ],
  },
  {
    number: 9,
    topic: 'SPACE',
    board: [
      ['#', 'S', null, 'N', '#'],
      ['S', 'U', null, 'Y', null],
      ['K', null, null, { letter: 'O', freeze: 1 }, 'N'],
      ['#', 'M', { letter: 'O', freeze: 2 }, null, null],
    ],
    words: [
      { text: 'SUN', anchor: [0, 1], color: 'amber' },
      { text: 'SKY', anchor: [1, 0], color: 'blue' },
      { text: 'MOON', anchor: [3, 1], color: 'coral' },
    ],
  },
];
