module.exports = [
  {
    topic: 'PETS',
    board: [
      ['C', null, 'T'],
      [null, 'A', 'G'],
      ['D', null, 'O'],
    ],
    words: [
      { text: 'CAT', anchor: [0, 0], color: 'coral' },
      { text: 'DOG', anchor: [2, 0], color: 'mint' },
    ],
  },
  {
    topic: 'SKY',
    board: [
      ['S', null, 'O'],
      [null, null, 'N'],
      ['F', 'U', 'G'],
    ],
    words: [
      { text: 'SUN', anchor: [0, 0], color: 'amber' },
      { text: 'FOG', anchor: [2, 0], color: 'blue' },
    ],
  },
  {
    topic: 'TREES',
    board: [
      ['O', null, 'K', '#'],
      ['P', 'A', null, 'E'],
      ['#', { letter: 'I', freeze: 1 }, null, 'N'],
    ],
    words: [
      { text: 'OAK', anchor: [0, 0], color: 'amber' },
      { text: 'PINE', anchor: [1, 0], color: 'mint' },
    ],
  },
  {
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
