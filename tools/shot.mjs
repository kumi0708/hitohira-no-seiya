// 使い方: node tools/shot.mjs 出力先 w h n [sheet|each] 時刻...   sheet: 6コマずつ1枚にまとめる
import { chromium } from 'playwright-core'; import { bundle } from './build.mjs'; import fs from 'fs'; import { pathToFileURL } from 'url';
const [out, w, h, n, mode, ...views] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); if (!process.env.NOBUILD) await bundle();
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const seen = new Set(); p.on('console', m => { const t = m.text().slice(0, 900); if ((m.type() === 'error' || m.type() === 'warning') && !seen.has(t)) { seen.add(t); console.log('[' + m.type() + ']', t); } });
p.on('pageerror', async e => { console.log('PAGEERR', e.stack.slice(0, 900)); await b.close(); process.exit(1); });
const t0 = Date.now(); await p.goto(pathToFileURL(process.cwd() + '/index.html').href + `?tool=1&w=${w}&h=${h}`); await p.waitForFunction('window.ready', null, { timeout: 40000 }); console.log('ready', Date.now() - t0);
const save = (f, d) => fs.writeFileSync(`${out}/${f}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
if (mode === 'each') for (const v of views) save(v, await p.evaluate(([v, n]) => { window.shot(v, n); return document.getElementById('c').toDataURL('image/jpeg', .92); }, [v, +n]));
else for (let i = 0; i < views.length; i += 6) { const g = views.slice(i, i + 6); save('s' + g[0], await p.evaluate(([g, n, w, h]) => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * Math.ceil(g.length / 2); const x = c.getContext('2d'); g.forEach((v, k) => { window.shot(v, n); x.drawImage(document.getElementById('c'), k % 2 * w, (k >> 1) * h); x.fillStyle = '#ff0'; x.font = '18px sans-serif'; x.fillText(v, k % 2 * w + 8, (k >> 1) * h + 22); }); return c.toDataURL('image/jpeg', .9); }, [g, +n, +w, +h])); }
console.log('done', Date.now() - t0); await b.close();
