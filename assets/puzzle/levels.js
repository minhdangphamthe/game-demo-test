module.exports = [
  {
    number: 33,
    startingScore: 340,
    topic: 'COLORS',
    solved: [{ text: 'RED', color: 'mint' }],
    board: [
      ['#', '#', 'N', 'O', '#', '#'],
      ['#', '#', 'B', 'W', '#', '#'],
      [null, 'B', null, null, null, 'P'],
      [null, null, null, null, 'R', 'E'],
      ['#', 'U', 'I', 'L', '#', '#'],
      ['#', '#', 'N', 'K', '#', '#'],
    ],
    blocks: [
      { cells: [[0, 3], [1, 3]] },
      { cells: [[4, 2], [5, 2], [5, 3]] },
    ],
    words: [
      { text: 'BLUE', anchor: [2, 1], color: 'blue' },
      { text: 'PINK', anchor: [2, 5], color: 'pink' },
      { text: 'BROWN', anchor: [1, 2], color: 'teal' },
    ],
  },
  {
    number: 34,
    topic: 'COAST',
    board: [
      ['S', null, 'A', '#', '#'],
      [null, 'E', null, null, null],
      ['W', null, null, 'A', 'E'],
      ['C', null, null, 'V', 'R'],
      ['O', null, null, 'L', 'A'],
    ],
    blocks: [
      { cells: [[2, 3], [3, 3]], freeze: 1 },
      { cells: [[3, 4], [4, 4], [4, 3]], freeze: 2 },
    ],
    words: [
      { text: 'SEA', anchor: [0, 0], color: 'amber' },
      { text: 'WAVE', anchor: [2, 0], color: 'mint' },
      { text: 'CORAL', anchor: [3, 0], color: 'coral' },
    ],
  },
];
