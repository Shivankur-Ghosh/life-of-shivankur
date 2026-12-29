import { cp, mkdir, copyFile, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'app.js', 'fix.js', 'style.css']) await copyFile(file, 'dist/' + file);
await cp('public', 'dist', { recursive: true });
console.log('The House of DUM3 S#!T PWA build complete.');
