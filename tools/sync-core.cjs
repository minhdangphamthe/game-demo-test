const { existsSync, readFileSync, readdirSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const source = join(root, 'shared', 'puzzle');
const challenge = join(root, 'shared', 'challenge');
const demos = ['basic', 'freeze', 'blocks'];
const mode = process.argv[2];

if (mode !== undefined && mode !== '--check') {
  throw new Error('Usage: node tools/sync-core.cjs [--check]');
}

const modules = readdirSync(source).filter((file) => file.endsWith('.js')).sort();
const challengeFiles = [
  ['completion-view.js', 'assets/puzzle'],
  ['paint_challenge_win.py', 'docs'],
];
const stale = [];
for (const demo of demos) {
  const project = join(root, '.worktrees', demo);
  const assets = join(project, 'assets', 'puzzle');
  if (!existsSync(assets)) {
    throw new Error('Missing Cocos worktree for ' + demo);
  }
  const files = modules.map((file) => [file, source, assets]);
  files.push(['split_vfx_art.py', source, join(project, 'docs')]);
  if (demo !== 'basic') {
    files.push(...challengeFiles.map(([file, directory]) => [file, challenge, join(project, directory)]));
  }
  for (const [file, from, target] of files) {
    const path = join(target, file);
    const code = readFileSync(join(from, file), 'utf8').replace(/\r\n/g, '\n');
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
  console.log(`${modules.length} core modules across ${demos.length} demos, ${challengeFiles.length} shared Challenge files; ${stale.length} updated`);
}
