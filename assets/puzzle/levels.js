module.exports = [
  {
    number: 4,
    startingScore: 420,
    topic: 'NUMBER',
    board: [
      ['O', null, 'E'],
      [null, 'N', 'W'],
      ['T', null, 'O'],
    ],
    words: [
      { text: 'ONE', anchor: [0, 0], color: 'pink' },
      { text: 'TWO', anchor: [2, 0], color: 'green' },
    ],
  },
  {
    number: 5,
    topic: 'FARM',
    board: [
      ['P', null, 'C'],
      [null, 'O', null],
      ['G', 'I', 'W'],
    ],
    words: [
      { text: 'PIG', anchor: [0, 0], color: 'blue' },
      { text: 'COW', anchor: [0, 2], color: 'pink' },
    ],
  },
  {
    number: 6,
    topic: 'MUSIC',
    board: [
      ['P', null, 'P'],
      ['R', 'O', 'P'],
      [null, 'A', null],
    ],
    words: [
      { text: 'POP', anchor: [0, 0], color: 'purple' },
      { text: 'RAP', anchor: [1, 0], color: 'pink' },
    ],
  },
  {
    number: 7,
    topic: 'FOOD',
    board: [
      ['C', 'A', null],
      ['R', 'E', 'K'],
      ['I', 'E', 'C'],
    ],
    words: [
      { text: 'CAKE', anchor: [0, 0], color: 'pink' },
      { text: 'RICE', anchor: [1, 0], color: 'teal' },
    ],
  },
];
