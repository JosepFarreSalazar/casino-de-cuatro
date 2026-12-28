/* Trío de jazz de fondo, tocado al vuelo con Web Audio: contrabajo, escobillas y piano. Sin archivos ni derechos. */
{
const NEGRA = 60 / 88, hz = n => 440 * 2 ** ((n - 69) / 12);
// compases de cuatro: raíz del bajo, notas de paso y acorde (do menor)
const VUELTA = [[36, [36, 39, 43, 46], [58, 62, 63, 67]], [41, [41, 44, 48, 40], [56, 60, 63, 67]], [38, [38, 41, 44, 42], [56, 60, 65, 68]], [43, [43, 47, 41, 38], [53, 59, 63, 68]], [36, [36, 43, 39, 37], [58, 62, 63, 67]], [44, [44, 48, 51, 45], [55, 60, 63, 67]], [38, [38, 44, 41, 42], [56, 60, 65, 68]], [43, [43, 41, 38, 35], [53, 59, 63, 68]]];
let ac, sal, ruido, tic = 0, t0 = 0, n = 0;
const nota = (f, t, d, v, tipo, corte) => { const o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(); o.type = tipo; o.frequency.value = f; b.type = 'lowpass'; b.frequency.value = corte; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(b).connect(g).connect(sal); o.start(t); o.stop(t + d + .02); };
const escoba = (t, d, v) => { const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = ruido; b.type = 'highpass'; b.frequency.value = 6500; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(sal); s.start(t, Math.random() * .5, d + .02); };
function pulso(t) { // una negra
  const [, bajo, ac4] = VUELTA[(n >> 2) % 8], p = n % 4; nota(hz(bajo[p]), t, .62, .5, 'triangle', 420);
  escoba(t, p % 2 ? .16 : .09, p % 2 ? .1 : .05); if (p % 2) escoba(t + NEGRA * .67, .07, .045);
  if (p === 0 || (p === 2 && Math.random() < .45)) { const s = t + (p ? NEGRA * .67 : Math.random() < .5 ? 0 : NEGRA * .67); for (const k of ac4) { nota(hz(k), s, 1.5, .055, 'sine', 1800); nota(hz(k) * 2, s, .5, .012, 'sine', 2600); } }
  if (Math.random() < .2) nota(hz([72, 75, 77, 79, 82][Math.random() * 5 | 0]), t + (Math.random() < .5 ? NEGRA * .67 : 0), .9, .05, 'sine', 2400);
  n++;
}
window.Musica = {
  toca(ctx, v) {
    if (!sal) { ac = ctx; sal = ac.createGain(); sal.gain.value = 0; const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 5200; sal.connect(ac.destination); ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (this.v !== v) { this.v = v; sal.gain.setTargetAtTime(v, ac.currentTime, .8); }
    if (v && !tic) { t0 = ac.currentTime + .1; tic = setInterval(() => { if (ac.state !== 'running' || document.hidden) { t0 = ac.currentTime + .2; return; } while (t0 < ac.currentTime + .5) { pulso(t0); t0 += NEGRA; } }, 150); } else if (!v && tic) { clearInterval(tic); tic = 0; }
  },
};
}
