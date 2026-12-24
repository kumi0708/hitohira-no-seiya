import { synth } from './audio.js';
self.onmessage = e => { const s = synth(e.data, p => self.postMessage({ p })); self.postMessage({ s }, [s.dry[0].buffer, s.dry[1].buffer, s.wet[0].buffer, s.wet[1].buffer]); };
