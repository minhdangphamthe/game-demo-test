const { readdirSync } = require('node:fs');
const { resolve, join } = require('node:path');

const packs = resolve(__dirname, '../../assets/resources/levels');
module.exports = readdirSync(packs, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && /^\d{1,4}$/.test(entry.name))
  .sort((left, right) => Number(left.name) - Number(right.name))
  .map(({ name }) => require(join(packs, name, 'level.json')));
