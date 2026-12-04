const { existsSync, readFileSync, readdirSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const source = join(root, 'shared', 'puzzle');
const demos = ['basic', 'freeze', 'blocks'];
const mode = process.argv[2];

if (mode !== undefined && mode !== '--check') {
  throw new Error('Usage: node tools/sync-core.cjs [--check]');
}

const modules = readdirSync(source).filter((file) => file.endsWith('.js')).sort();
const stale = [];
for (const demo of demos) {
  const assets = join(root, '.worktrees', demo, 'assets', 'puzzle');
  if (!existsSync(assets)) {
    throw new Error('Missing Cocos worktree for ' + demo);
  }
  for (const file of modules) {
    const path = join(assets, file);
    const code = readFileSync(join(source, file), 'utf8').replace(/\r\n/g, '\n');
    if (existsSync(path) && readFileSync(path, 'utf8').replace(/\r\n/g, '\n') === code) {
      continue;
    }
    stale.push(demo + '/' + file);
    if (mode !== '--check') {
      writeFileSync(path, code);
    }
  }
}

if (mode === '--check' && stale.length) {
  console.error('Outdated core copies:\n' + stale.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`${modules.length} shared modules across ${demos.length} demos; ${stale.length} updated`);
}
