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

/* Fiestas brainrot para cuando se gana. Compuestas aquí: ni samples ni canciones de nadie. */
const fiesta = { bus: null };
const PH = [0, 0, 3, 0, 7, 0, 3, 5, 0, 0, 3, 0, 8, 7, 3, 2], MO = [0, -1, 0, 12, -1, 0, 0, -1, 12, -1, 0, 0, 10, -1, 7, -1], TA = [0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5, -1, 2, 7, 11, 7, 2, 0, 4, 7, 12, 12, 12];
const ESTILOS = {
  phonk(k, S, n) { const q = 60 / 134 / 4; for (let i = 0; i * q < S; i++) { const p = i % 16, t = i * q; if ([0, 6, 8, 14].includes(p)) k.bombo(t); if (p === 4 || p === 12) k.palma(t); if (p % 2) k.plato(t, .05); if (p % 4 === 0) k.grave(t, 33 + (i % 64 >= 48 ? 3 : 0), q * 3.4); if (p !== 1 && p !== 9) k.cencerro(t, 69 + PH[p] + (i % 64 >= 48 ? 3 : 0), .3); } },
  montagem(k, S) { const q = 60 / 140 / 4; for (let i = 0; i * q < S; i++) { const p = i % 16, t = i * q; if ([0, 3, 8, 10].includes(p)) k.bombo(t); if ([3, 6, 11, 14].includes(p)) k.palma(t, .5); if ([0, 6, 8].includes(p)) k.grave(t, 31 + (p === 6 ? 5 : 0), q * 2.4); if (MO[p] >= 0) k.cencerro(t, 67 + MO[p], .28); if ((i >> 4) % 2 && [2, 5, 7, 13].includes(p)) k.voz(t, p === 13 ? 62 : 55); } },
  tarantela(k, S) { const q = 60 / 176 / 1.5; for (let i = 0; i * q < S; i++) { const p = i % 24, t = i * q; if (i % 6 === 0) { k.bombo(t); k.grave(t, 36 + (p >= 6 && p < 18 ? 7 : 0), q * 2); } if (i % 6 === 3) k.palma(t, .35); if (TA[p] >= 0) k.acordeon(t, 72 + TA[p], q * 1.1); if (p === 23) k.bocina(t); } },
  tung(k, S) { const q = 60 / 120 / 4; for (let i = 0; i * q < S; i++) { const p = i % 16, t = i * q; if ([0, 2, 4].includes(p)) k.tronco(t, 45 - p); if ([8, 9, 10, 12, 14].includes(p)) k.tronco(t, 52); if (p === 6) { k.bombo(t); k.grave(t, 29, q * 6); } if (i >= 16 && p % 2 === 0) k.cencerro(t, 64 + [0, 3, 7, 6, 3, 0, 3, -2][p / 2], .22); if (i >= 16 && p % 4 === 2) k.plato(t, .06); } },
};
function banda(ac, out, t0) { // instrumentos
  const osc = (tipo, f, t, d, v, a = .004, dest = out) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + t); g.gain.linearRampToValueAtTime(v, t0 + t + a); g.gain.exponentialRampToValueAtTime(.001, t0 + t + d); o.connect(g).connect(dest); o.start(t0 + t); o.stop(t0 + t + d + .02); return o; };
  const filtro = (tipo, f, Q = 1) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = Q; b.connect(out); return b; };
  const bp = filtro('bandpass', 1500, .9), hp = filtro('highpass', 7000), pm = filtro('bandpass', 1700, .8), ac1 = filtro('lowpass', 3200), v1 = filtro('bandpass', 700, 6), v2 = filtro('bandpass', 1250, 7), md = filtro('bandpass', 900, 3);
  const nb = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ru = (t, d, v, dest) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = nb; g.gain.setValueAtTime(v, t0 + t); g.gain.exponentialRampToValueAtTime(.001, t0 + t + d); s.connect(g).connect(dest); s.start(t0 + t); s.stop(t0 + t + d + .02); };
  return {
    bombo(t) { const o = osc('sine', 150, t, .26, .95); o.frequency.setValueAtTime(170, t0 + t); o.frequency.exponentialRampToValueAtTime(42, t0 + t + .12); },
    palma(t, v = .8) { for (const x of [0, .012, .025]) ru(t + x, .12, v, pm); }, plato(t, v) { ru(t, .04, v * 3, hp); },
    grave(t, n, d) { const o = osc('triangle', hz(n), t, d, .75, .006); o.frequency.setValueAtTime(hz(n) * 1.5, t0 + t); o.frequency.exponentialRampToValueAtTime(hz(n), t0 + t + .05); },
    cencerro(t, n, v) { osc('square', hz(n), t, .22, v, .002, bp); osc('square', hz(n) * 1.504, t, .16, v * .8, .002, bp); },
    voz(t, n) { for (const f of [v1, v2]) { const o = osc('sawtooth', hz(n), t, .13, 1.1, .01, f); o.frequency.exponentialRampToValueAtTime(hz(n) * .8, t0 + t + .13); } },
    acordeon(t, n, d) { for (const x of [.994, 1, 1.007]) osc('sawtooth', hz(n) * x, t, d, .15, .012, ac1); }, bocina(t) { for (const n of [58, 62]) osc('sawtooth', hz(n), t, .2, .22, .01, md); },
    tronco(t, n) { const o = osc('sine', hz(n + 12), t, .16, .95, .001); o.frequency.exponentialRampToValueAtTime(hz(n + 6), t0 + t + .12); osc('triangle', hz(n + 31), t, .05, .35, .001); ru(t, .02, .5, pm); },
  };
}
window.Musica.ESTILOS = Object.keys(ESTILOS);
/* el funk del Payaso 67: 32 pulsos que se graban una vez y dan vueltas. Compuesto aquí. */
const PA = [0, -1, 0, 12, -1, 11, 7, -1, 8, -1, 7, 5, 3, -1, 2, -1], PB = [3, -1, 3, 15, -1, 14, 12, -1, 11, -1, 12, 11, 8, -1, 7, -1];
ESTILOS.payaso = (k, S) => {
  const q = 60 / 130 / 4; for (let i = 0; i < 128; i++) {
    const p = i % 16, c = i >> 4, t = i * q, r = [38, 38, 34, 33][c % 4]; if (t >= S) break;
    if ([0, 3, 6, 8, 11].includes(p) && !(c === 7 && p > 7)) k.bombo(t); if ([4, 7, 12, 15].includes(p)) k.palma(t, .55); if (p % 2) k.plato(t, .045); if (c > 3 && [2, 14].includes(p)) k.bombo(t); if ([0, 6, 10].includes(p)) k.grave(t, r - (p === 10 ? 5 : 0) + (p === 10 ? 12 : 0), q * 2.8);
    const m = (c % 4 > 1 ? PB : PA)[p]; if (m >= 0) { k.cencerro(t, 62 + m, .26); if (c > 1) k.acordeon(t, 74 + m, q * 1.4); if (c > 3) k.cencerro(t, 74 + m, .12); }
    if ((c < 2 || c === 4) && (p === 4 || p === 12)) { k.voz(t, p === 4 ? 50 : 55); k.voz(t + q * 1.2, p === 4 ? 53 : 60); } if (c === 3 && p % 2 === 0) k.voz(t, 65 - p / 2); if (c === 7 && p > 7 && p % 2 === 0) k.bocina(t);
  }
};
const DURA = 128 * 60 / 130 / 4; let cbuf = null, cgan = null, cson = null, ct0 = 0, cmat = 0;
window.Musica.circo = (ac, v) => { // v: 0 a 1 según lo cerca que estés
  if (!cbuf) { if (v) { cbuf = 1; const o = new OfflineAudioContext(1, Math.ceil(DURA * ac.sampleRate), ac.sampleRate), w = o.createWaveShaper(), g = o.createGain(), cu = new Float32Array(513); for (let i = 0; i < 513; i++) cu[i] = Math.tanh((i / 256 - 1) * 2.2); w.curve = cu; g.gain.value = .5; g.connect(w).connect(o.destination); ESTILOS.payaso(banda(o, g, 0), DURA); o.startRendering().then(b => { cbuf = b; const x = window.Musica.vc; window.Musica.vc = -1; window.Musica.circo(ac, x); }, () => { cbuf = null; }); } window.Musica.vc = v; return; }
  if (cbuf === 1 || window.Musica.vc === v) { window.Musica.vc = v; return; } window.Musica.vc = v;
  if (!cgan) { cgan = ac.createGain(); cgan.gain.value = 0; cgan.connect(ac.destination); }
  if (v > 0 && !cson) { cson = ac.createBufferSource(); cson.buffer = cbuf; cson.loop = true; cson.connect(cgan); cson.start(0, DURA / 2); ct0 = ac.currentTime - DURA / 2; /* arranca ya en el estribillo */ }
  cgan.gain.setTargetAtTime(v * .42, ac.currentTime, .15); clearTimeout(cmat); if (!v) cmat = setTimeout(() => { if (cson) { cson.stop(); cson = null; } }, 1200);
};
window.Musica.compas = ac => cson ? ac.currentTime - ct0 : null;
window.Musica.prueba = ac => { ESTILOS.payaso(banda(ac, ac.destination, 0), DURA); };
window.Musica.fiesta = (ac, est, seg = 5, vol = .3, cuando = 0) => {
  window.Musica.calla(ac); const g = ac.createGain(), w = ac.createWaveShaper(), c = ac.createDynamicsCompressor(), T = ac.currentTime + .05 + cuando, cu = new Float32Array(513); for (let i = 0; i < 513; i++) cu[i] = Math.tanh((i / 256 - 1) * 2.2);
  w.curve = cu; c.threshold.value = -14; c.ratio.value = 8; w.connect(c).connect(g).connect(ac.destination); const pre = ac.createGain(); pre.gain.value = .55; pre.connect(w);
  g.gain.setValueAtTime(vol, T); g.gain.setValueAtTime(vol, T + seg - .7); g.gain.linearRampToValueAtTime(0, T + seg); ESTILOS[est](banda(ac, pre, T), seg); fiesta.bus = g;
};
window.Musica.calla = ac => { const g = fiesta.bus; if (g) { fiesta.bus = null; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => g.disconnect(), 400); } };
}
