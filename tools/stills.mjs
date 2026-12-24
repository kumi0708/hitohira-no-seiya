// 書き出し済みの区間映像から静止画を抜き出す: node tools/stills.mjs 出力先 名前=秒 ...
import { chromium } from 'playwright-core'; import { build } from 'esbuild'; import fs from 'fs'; import { pathToFileURL } from 'url';
const [out, ...list] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const lib = (await build({ stdin: { contents: `import * as M from 'mediabunny'; window.MB = M;`, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife', minify: true })).outputFiles[0].text;
const segs = fs.readdirSync('out').map(f => /^seg_(\d+)_(\d+)\.mp4$/.exec(f)).filter(Boolean).map(m => ({ f: m[0], a: +m[1], b: +m[2] }));
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage(); fs.writeFileSync('out/blank.html', '<!DOCTYPE html><title>stills</title>'); await p.goto(pathToFileURL('out/blank.html').href); await p.addScriptTag({ content: lib });
for (const item of list) {
  const [name, t] = item.split('='), k = Math.round(+t * 30), s = segs.find(s => k >= s.a && k < s.b); if (!s) { console.log('未書き出し', name, t); continue; }
  const d = await p.evaluate(async ([d, t]) => { const u = Uint8Array.from(atob(d), c => c.charCodeAt(0)), i = new MB.Input({ formats: MB.ALL_FORMATS, source: new MB.BufferSource(u) }), sink = new MB.CanvasSink(await i.getPrimaryVideoTrack(), { width: 1280, height: 720, fit: 'fill' }); const r = await sink.getCanvas(t); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.getContext('2d').drawImage(r.canvas, 0, 0); return c.toDataURL('image/jpeg', .87); }, [fs.readFileSync('out/' + s.f).toString('base64'), (k - s.a) / 30 + .001]);
  fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log('保存', name, t);
}
await b.close();
