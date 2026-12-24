import * as core from './core.js';
import { initSky } from './sky.js';
import { buildFilm, DUR } from './film.js';
import { renderAudio } from './audio.js';
import { startPlayer } from './player.js';
const q = new URLSearchParams(location.search), tool = q.get('tool'), cv = document.getElementById('c');
if (tool === 'audio') { window.audio = () => renderAudio(DUR); window.ready = true; }
else {
  const go = () => { try {
    core.initCore(cv, +(q.get('w') || (tool ? 1920 : 1280)), +(q.get('h') || (tool ? 1080 : 720))); initSky(); const film = buildFilm(); window.film = film; window.DUR = DUR; window.core = core;
    window.frame = (t, n, fps = 30) => core.renderFrame(t, n, fps, film.update, film.begin(t)); window.shot = (v, n) => window.frame(+v, n); if (!tool) startPlayer(film, cv); window.ready = true;
  } catch (e) { const g = document.getElementById('go'); if (g) g.textContent = '表示できませんでした'; const s = document.getElementById('snd'); if (s) s.textContent = 'WebGL2に対応したブラウザ（最新のChromeなど）で開いてください。'; throw e; } };
  if (tool) go(); else requestAnimationFrame(() => setTimeout(go, 30));
}
