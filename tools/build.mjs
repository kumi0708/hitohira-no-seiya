// すべてを1つの index.html にまとめる
import { build } from 'esbuild'; import fs from 'fs';
export async function bundle(min = false, file = 'index.html') { const o = { bundle: true, write: false, format: 'iife', minify: min, target: 'es2022', charset: 'utf8', legalComments: 'eof' };
  const w = (await build({ ...o, minify: true, entryPoints: ['src/audio-worker.js'] })).outputFiles[0].text; const r = await build({ ...o, entryPoints: ['src/main.js'], define: { __WORKER__: JSON.stringify(w) } }); const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  fs.writeFileSync(file, fs.readFileSync('src/index.html', 'utf8').replace('/*BUNDLE*/', () => js)); return file; }
if (process.argv[1].endsWith('build.mjs')) { await bundle(process.argv.includes('--min')); console.log('built', fs.statSync('index.html').size); }
