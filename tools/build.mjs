// Copies the test into dist/ and stamps the release into the offline worker. No bundling: what runs is what you read in src/.
import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';
const version = (process.env.GITHUB_SHA || String(Date.now())).slice(0, 7), out = 'dist';
rmSync('dist', { recursive: true, force: true }); mkdirSync(out);
for (const f of ['index.html', 'sounds.html', 'manifest.webmanifest', 'sw.js', 'src', 'icons']) cpSync(f, join(out, f), { recursive: true });
const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(out).map(f => f.slice(out.length + 1)).filter(f => !['sw.js', 'index.html'].includes(f)), sw = join(out, 'sw.js');
writeFileSync(sw, readFileSync(sw, 'utf8').replace("VERSION = 'dev', FILES = []", `VERSION = '${version}', FILES = ${JSON.stringify(['./', ...files])}`));
console.log(`dist ready: ${files.length + 1} files, version ${version}`);
