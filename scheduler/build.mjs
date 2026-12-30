import { cp, mkdir, copyFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

for (const file of ['app.js', 'fix.js', 'demo/demo.js']) {
  const check = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (check.status !== 0) process.exit(check.status || 1);
}

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'app.js', 'fix.js', 'style.css']) await copyFile(file, 'dist/' + file);
await cp('public', 'dist', { recursive: true });
await cp('demo', 'dist/demo', { recursive: true });
console.log('DUM3 S#!T PWA build complete.');
