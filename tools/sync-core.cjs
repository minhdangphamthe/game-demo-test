const { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const source = join(root, 'shared', 'puzzle');
const challenge = join(root, 'shared', 'challenge');
const vfx = join(root, 'shared', 'vfx');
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
  files.push(['bake_win_art.py', vfx, join(project, 'docs')]);
  files.push(['rounded-star-mask.png', vfx, join(project, 'docs', 'vfx-art')]);
  if (demo !== 'basic') {
    files.push(...challengeFiles.map(([file, directory]) => [file, challenge, join(project, directory)]));
  }
  for (const [file, from, target] of files) {
    const path = join(target, file);
    const read = file.endsWith('.png') ? readFileSync :
      (name) => Buffer.from(readFileSync(name, 'utf8').replace(/\r\n/g, '\n'));
    const contents = read(join(from, file));
    if (existsSync(path) && contents.equals(read(path))) {
      continue;
    }
    stale.push(demo + '/' + file);
    if (mode !== '--check') {
      mkdirSync(target, { recursive: true });
      writeFileSync(path, contents);
    }
  }
}

if (mode === '--check' && stale.length) {
  console.error('Outdated core copies:\n' + stale.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`${modules.length} core modules across ${demos.length} demos, ${challengeFiles.length} shared Challenge files; ${stale.length} updated`);
}
