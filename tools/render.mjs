// 映像と音をMP4に書き出す。
//   node tools/render.mjs [--n 16] [--from 0] [--to 158] [--w 1920] [--h 1080] [--seg 10] [--out ファイル名] [--dir out]
// 区間ごとにH.264の断片を保存するので、途中で止まっても続きから再開できる。
import { chromium } from 'playwright-core'; import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { bundle } from './build.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const W = +arg('w', 1920), HH = +arg('h', 1080), N = +arg('n', 16), FPS = 30, SEG = +arg('seg', 10), FROM = +arg('from', 0), TO = +arg('to', 158), RATE = +arg('rate', 12e6), OUT = arg('out', 'ひとひらの聖夜.mp4'), DIR = arg('dir', 'out');
fs.mkdirSync(DIR, { recursive: true });
const html = path.resolve(DIR, 'render.html'), audioWav = path.resolve(DIR, 'audio.m4a.json');
if (!fs.existsSync(html)) await bundle(true, html); // 書き出し中にソースを直しても絵が混ざらないよう固定する
const lib = (await build({ stdin: { contents: `import * as M from 'mediabunny'; window.MB = M;`, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife', minify: true, target: 'es2022' })).outputFiles[0].text;
const args = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'];
const open = async tool => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => console.log('PAGEERR', String(e.stack).slice(0, 600)));
  await p.goto(pathToFileURL(html).href + `?tool=${tool}&w=${W}&h=${HH}`); await p.waitForFunction('window.ready', null, { timeout: 60000 }); await p.addScriptTag({ content: lib }); return { b, p };
};
const f0 = Math.round(FROM * FPS), f1 = Math.round(TO * FPS), step = SEG * FPS, segs = []; for (let f = f0; f < f1; f += step) segs.push([f, Math.min(f1, f + step)]);
const segFile = s => path.resolve(DIR, `seg_${String(s[0]).padStart(5, '0')}_${s[1]}.mp4`), t0 = Date.now(); let done = 0;
for (const s of segs) {
  if (fs.existsSync(segFile(s))) { console.log('済み', path.basename(segFile(s))); continue; }
  for (let tryNo = 1; ; tryNo++) {
    const { b, p } = await open(1);
    try {
      const b64 = await p.evaluate(async ([a, z, n, fps, rate]) => {
        const cv = document.getElementById('c'), gl = cv.getContext('webgl2'), { Output, Mp4OutputFormat, BufferTarget, CanvasSource } = MB;
        const out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), src = new CanvasSource(cv, { codec: 'avc', bitrate: rate, keyFrameInterval: 2, latencyMode: 'quality' });
        out.addVideoTrack(src, { frameRate: fps }); await out.start(); if (a > 0) window.frame((a - 1) / fps, 1, fps);
        for (let f = a; f < z; f++) { window.frame(f / fps, n, fps); if (gl.isContextLost()) throw new Error('描画コンテキストが失われました'); await src.add((f - a) / fps, 1 / fps); }
        await out.finalize(); const u = new Uint8Array(out.target.buffer); let r = ''; for (let i = 0; i < u.length; i += 32766) r += btoa(String.fromCharCode(...u.subarray(i, i + 32766))); return r;
      }, [s[0], s[1], N, FPS, RATE]);
      fs.writeFileSync(segFile(s) + '.part', Buffer.from(b64, 'base64')); fs.renameSync(segFile(s) + '.part', segFile(s)); await b.close(); break;
    } catch (e) { await b.close(); console.log('失敗', tryNo, String(e).slice(0, 300)); if (tryNo >= 3) process.exit(1); }
  }
  done += s[1] - s[0]; const el = (Date.now() - t0) / 1000; console.log(`${s[1]}/${f1} コマ  ${(el / done).toFixed(2)}秒/コマ  経過${(el / 60).toFixed(1)}分`);
}
// 区間を再エンコードせずにつなぎ、音を付ける
const { b, p } = await open('audio'); for (const s of segs) { const d = fs.readFileSync(segFile(s)).toString('base64'); await p.evaluate(d => { (window.SEG = window.SEG || []).push(Uint8Array.from(atob(d), c => c.charCodeAt(0))); }, d); }
const parts = await p.evaluate(async ([fps, from, to, starts]) => {
  const { Output, Mp4OutputFormat, BufferTarget, EncodedVideoPacketSource, AudioBufferSource, Input, ALL_FORMATS, BufferSource, EncodedPacketSink } = MB;
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), vs = new EncodedVideoPacketSource('avc'), as = new AudioBufferSource({ codec: 'aac', bitrate: 256000 });
  out.addVideoTrack(vs, { frameRate: fps }); out.addAudioTrack(as); await out.start();
  const full = await window.audio(), sr = full.sampleRate, a = Math.round(from * sr), len = Math.min(full.length - a, Math.round((to - from) * sr)), cut = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: sr }); for (let c = 0; c < 2; c++) cut.copyToChannel(full.getChannelData(c).subarray(a, a + len), c);
  const addV = async () => { let first = true; for (let i = 0; i < SEG.length; i++) { const inp = new Input({ formats: ALL_FORMATS, source: new BufferSource(SEG[i]) }), tr = await inp.getPrimaryVideoTrack(), sink = new EncodedPacketSink(tr), cfg = await tr.getDecoderConfig(); for await (const k of sink.packets()) { await vs.add(k.clone({ timestamp: k.timestamp + starts[i] }), first ? { decoderConfig: cfg } : undefined); first = false; } } vs.close(); };
  await Promise.all([addV(), as.add(cut).then(() => as.close())]); await out.finalize(); window.OUTB = new Uint8Array(out.target.buffer); return OUTB.length;
}, [FPS, FROM, TO, segs.map(s => (s[0] - f0) / FPS)]);
const fd = fs.openSync(OUT + '.part', 'w'); for (let i = 0; i < parts; i += 6e6) fs.writeSync(fd, Buffer.from(await p.evaluate(([i, z]) => { let r = ''; for (let k = i; k < z; k += 30000) r += btoa(String.fromCharCode(...OUTB.subarray(k, Math.min(z, k + 30000)))); return r; }, [i, Math.min(parts, i + 6e6)]), 'base64')); fs.closeSync(fd); fs.renameSync(OUT + '.part', OUT);
await b.close(); console.log('完成', OUT, (parts / 1e6).toFixed(1) + 'MB');
