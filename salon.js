/* Decorado del club: texturas dibujadas, materiales, salón, mesas y personajes (Three.js).
   Todo lo quieto se funde en una malla por material, para que un móvil lo mueva sin sudar. Metros; la puerta está en z = +9. */
import * as T from './lib/three.module.min.js';

export const HW = 11, HD = 9, ALTO = 4.6, HUESO = '#e6dcc3';
const LATON = 0xb0884a, rad = g => g * Math.PI / 180;
export const V3 = (x, y, z) => new T.Vector3(x, y, z);
/* mesas: centro, estorbo (medio ancho y medio fondo), sillas respecto al centro y sitio del empleado */
const arco = (r, L) => L.map(g => [r * Math.cos(rad(g)), r * Math.sin(rad(g))]);
export const MESAS = {
  ru: { x: -5.4, z: -3.4, w: 2, d: .95, n: 'Ruleta', sillas: [[-.8, 1.45], [0, 1.45], [.8, 1.45], [1.6, 1.45]], crupier: [.5, -1.35], mira: [.1, .8, 0], llega: 2.3 },
  bj: { x: 5.4, z: -3.4, w: 1.5, d: 1.3, n: 'Blackjack', sillas: arco(1.95, [152, 112, 68, 28]).map(([x, z]) => [x, z - .4]), crupier: [0, -.95], mira: [0, .85, -.3], llega: 2.35, dz: -.4 },
  pk: { x: -5.4, z: 3.2, w: 1.4, d: 1.4, n: 'Póker', sillas: arco(1.75, [172, 118, 62, 8]), crupier: [0, -1.65], mira: [0, .85, 0], llega: 2.4 },
  cr: { x: 5.4, z: 3, w: 2.6, d: 1.65, n: 'La fuga', sillas: [[-1.5, 2.2], [-.5, 2.2], [.5, 2.2], [1.5, 2.2]], crupier: [-2.95, .3], mira: [0, .95, 0], llega: 2.6, pie: true },
};
export const ESPEJO = { x: HW, z: -2.6 };
export const MAT = {}, H = { fig: [] };
let S;

/* ---------- texturas dibujadas ---------- */
const azar = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(4242);
export const lz = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
export const tx = (c, rep = true) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
const foto = u => { const t = new T.TextureLoader().load(u); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
export const letra = (q, t, x, y, px, col = HUESO, f = '"Libre Caslon Display",Georgia,serif') => { q.font = `${px}px ${f}`; q.fillStyle = col; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, x, y); };

const espiga = () => lz(512, 512, (q, w) => { // roble en espiga
  q.fillStyle = '#1d0f08'; q.fillRect(0, 0, w, w);
  const a = 32, l = 64;
  for (let k = 0; k < 8; k++) for (let y = -2; y < 18; y++) {
    q.save(); q.translate(k * l, y * a + (k % 2 ? l : 0)); q.transform(1, k % 2 ? -1 : 1, 0, 1, 0, 0);
    const v = azar(); q.fillStyle = `hsl(${20 + v * 8} ${42 + v * 12}% ${15 + v * 8}%)`; q.fillRect(0, 0, l - 1, a - 1.5);
    q.strokeStyle = '#0003'; for (let g = 0; g < 4; g++) { const y0 = 4 + g * 7 + azar() * 3; q.beginPath(); q.moveTo(0, y0); q.lineTo(l, y0 + azar() * 2); q.stroke(); }
    q.restore();
  }
});
const damasco = () => lz(256, 384, (q, w, h) => { // seda verde botella
  q.fillStyle = '#17342a'; q.fillRect(0, 0, w, h);
  const flor = (x, y) => {
    q.save(); q.translate(x, y); q.fillStyle = '#21473a'; q.strokeStyle = '#2b5646'; q.lineWidth = 2;
    for (const s of [1, -1]) {
      q.save(); q.scale(s, 1); q.beginPath(); q.moveTo(0, -88); q.bezierCurveTo(34, -58, 12, -36, 40, -26); q.bezierCurveTo(74, -14, 62, 34, 30, 28); q.bezierCurveTo(48, 12, 30, -6, 14, 8); q.bezierCurveTo(24, 40, 20, 66, 0, 88); q.fill(); q.stroke();
      q.beginPath(); q.moveTo(0, 96); q.bezierCurveTo(40, 80, 58, 58, 66, 40); q.stroke(); q.restore();
    }
    q.fillStyle = '#17342a'; q.beginPath(); q.ellipse(0, -28, 8, 24, 0, 0, 7); q.fill(); q.restore();
  };
  flor(128, 96); for (const x of [0, 256]) flor(x, 288);
});
const alfombra = (a, b, c) => lz(768, 512, (q, w, h) => { // persa: orlas, campo y medallón
  q.fillStyle = a; q.fillRect(0, 0, w, h);
  const orla = (m, col, g) => { q.strokeStyle = col; q.lineWidth = g; q.strokeRect(m, m, w - 2 * m, h - 2 * m); };
  orla(14, c, 5); orla(46, b, 44); orla(74, c, 4); orla(84, c, 1.5);
  const rosa = (x, y, r, col) => { q.fillStyle = col; for (let k = 0; k < 8; k++) { q.beginPath(); q.ellipse(x + Math.cos(k * .785) * r * .6, y + Math.sin(k * .785) * r * .6, r * .42, r * .2, k * .785, 0, 7); q.fill(); } };
  for (let x = 46; x < w - 20; x += 45) { rosa(x, 46, 15, c); rosa(x, h - 46, 15, c); }
  for (let y = 91; y < h - 60; y += 47) { rosa(46, y, 15, c); rosa(w - 46, y, 15, c); }
  q.save(); q.translate(w / 2, h / 2); q.scale(1.45, 1);
  for (const [r, col] of [[138, c], [131, b], [98, c], [93, a], [52, c], [47, b]]) { q.fillStyle = col; q.beginPath(); for (let k = 0; k <= 128; k++) { const t = k / 128 * 6.2832, z = r * (1 + .07 * Math.cos(t * 16)); q.lineTo(Math.cos(t) * z, Math.sin(t) * z); } q.fill(); }
  q.restore(); rosa(w / 2, h / 2, 38, c);
  for (const [x, y] of [[140, 130], [w - 140, 130], [140, h - 130], [w - 140, h - 130]]) { rosa(x, y, 34, b); rosa(x, y, 17, c); }
  for (let k = 0; k < 9000; k++) { q.fillStyle = azar() < .5 ? '#0002' : '#fff1'; q.fillRect(azar() * w, azar() * h, 2, 1); }
});
const pasillo = () => lz(256, 1856, (q, w, h) => { // alfombra larga: orla y rombos
  q.fillStyle = '#4a0f16'; q.fillRect(0, 0, w, h); for (const [m, c, g] of [[8, '#b59a62', 4], [26, '#1c2a3a', 26], [44, '#b59a62', 3]]) { q.strokeStyle = c; q.lineWidth = g; q.strokeRect(m, m, w - 2 * m, h - 2 * m); }
  for (let y = 26; y < h; y += 31) for (const x of [26, w - 26]) { q.fillStyle = '#b59a62'; q.beginPath(); q.moveTo(x, y - 8); q.lineTo(x + 6, y); q.lineTo(x, y + 8); q.lineTo(x - 6, y); q.fill(); }
  for (let k = 0; k < 11; k++) { const y = 128 + k * 160; for (const [a, b, c] of [[62, 74, '#b59a62'], [57, 68, '#1c2a3a'], [36, 43, '#b59a62'], [32, 38, '#5e1a20'], [10, 12, '#b59a62']]) { q.fillStyle = c; q.beginPath(); q.moveTo(128, y - b); q.lineTo(128 + a, y); q.lineTo(128, y + b); q.lineTo(128 - a, y); q.fill(); } }
  for (let k = 0; k < 9000; k++) { q.fillStyle = azar() < .5 ? '#0002' : '#fff1'; q.fillRect(azar() * w, azar() * h, 2, 1); }
});
const PANO = '#14402f', RAYA = '#d8c99a', RO = window.Casino.RED;
const panoBj = () => lz(1024, 1024, (q, w) => {
  q.fillStyle = PANO; q.fillRect(0, 0, w, w); q.strokeStyle = RAYA; q.lineWidth = 4; const c = w / 2;
  for (const r of [250, 306]) { q.beginPath(); q.arc(c, c, r, 0, Math.PI); q.stroke(); }
  const t = 'Blackjack paga 3 a 2'; for (let i = 0; i < t.length; i++) { const a = Math.PI / 2 + (t.length / 2 - i - .5) * .088; q.save(); q.translate(c + Math.cos(a) * 278, c + Math.sin(a) * 278); q.rotate(a - Math.PI / 2); letra(q, t[i], 0, 0, 44, RAYA); q.restore(); }
  for (const g of [152, 112, 68, 28]) { const a = rad(g); q.save(); q.translate(c + Math.cos(a) * 400, c + Math.sin(a) * 400); q.rotate(a - Math.PI / 2); q.strokeRect(-38, -54, 76, 108); q.restore(); }
});
const panoPk = () => lz(512, 512, (q, w) => { q.fillStyle = PANO; q.fillRect(0, 0, w, w); q.strokeStyle = RAYA; q.lineWidth = 2; q.beginPath(); q.arc(256, 256, 190, 0, 7); q.stroke(); });
const panoRu = () => lz(1024, 512, (q, w, h) => {
  q.fillStyle = PANO; q.fillRect(0, 0, w, h); q.strokeStyle = RAYA; q.lineWidth = 3; const x0 = 340, y0 = 60, cw = 53, ch = 84;
  for (let n = 1; n < 37; n++) { const x = x0 + ((n - 1) / 3 | 0) * cw, y = y0 + (2 - (n - 1) % 3) * ch; q.fillStyle = RO.has(n) ? '#7a1720' : '#14110f'; q.fillRect(x, y, cw, ch); q.strokeRect(x, y, cw, ch); letra(q, n, x + cw / 2, y + ch / 2, 34); }
  for (let k = 0; k < 3; k++) { q.strokeRect(x0 + k * cw * 4, y0 + 3 * ch, cw * 4, 62); letra(q, ['1 a 12', '13 a 24', '25 a 36'][k], x0 + (k * 4 + 2) * cw, y0 + 3 * ch + 32, 32, RAYA); }
  ['1–18', 'Par', 'Rojo', 'Negro', 'Impar', '19–36'].forEach((t, k) => { q.strokeRect(x0 + k * cw * 2, y0 + 3 * ch + 62, cw * 2, 62); letra(q, t, x0 + (k * 2 + 1) * cw, y0 + 3 * ch + 94, 28, RAYA); });
  q.strokeRect(x0 - 50, y0, 50, 3 * ch); letra(q, '0', x0 - 25, y0 + 1.5 * ch, 36);
});
const ORD = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const plato = () => lz(512, 512, (q, w) => {
  const c = 256, s = Math.PI * 2 / 37; q.fillStyle = '#2b130b'; q.fillRect(0, 0, w, w); q.strokeStyle = '#b0884a'; q.lineWidth = 2;
  ORD.forEach((n, i) => { q.fillStyle = n ? RO.has(n) ? '#7d1822' : '#12100f' : '#14503a'; q.beginPath(); q.moveTo(c, c); q.arc(c, c, 250, i * s, (i + 1) * s); q.fill(); q.stroke(); q.save(); q.translate(c, c); q.rotate((i + .5) * s + Math.PI / 2); letra(q, n, 0, -226, 26); q.restore(); });
  q.beginPath(); q.arc(c, c, 196, 0, 7); q.stroke(); q.fillStyle = '#3a1a0e'; q.beginPath(); q.arc(c, c, 140, 0, 7); q.fill(); q.lineWidth = 5; q.stroke();
});
const brillo = () => lz(128, 128, q => { const g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#ffff'); g.addColorStop(.25, '#fff8'); g.addColorStop(1, '#fff0'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); });
const haz = () => lz(4, 128, q => { const g = q.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); q.fillStyle = g; q.fillRect(0, 0, 4, 128); });

/* ---------- piezas ---------- */
const cubos = {}, m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), tinte = new T.Color();
export function junta(L) { // funde geometrías ya colocadas
  let n = 0; for (const g of L) n += g.attributes.position.count;
  const G = new T.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * s); let o = 0; for (const g of L) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } G.setAttribute(k, new T.BufferAttribute(a, s)); }
  return G;
}
/* o: p posición, r giro en grados, s escala, c color, uv metros por repetición (sin él, las uv propias) */
export function pieza(g, o = {}) {
  if (g.index) g = g.toNonIndexed();
  const P = g.attributes.position, N = g.attributes.normal, n = P.count;
  if (o.s) g.scale(...(Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]));
  if (o.uv) {
    const u = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const a = Math.abs(N.getX(i)), b = Math.abs(N.getY(i)), c = Math.abs(N.getZ(i)); u[i * 2] = (a > b && a > c ? P.getZ(i) : P.getX(i)) / o.uv; u[i * 2 + 1] = (b >= a && b >= c ? P.getZ(i) : P.getY(i)) / (o.uvy || o.uv); }
    g.setAttribute('uv', new T.BufferAttribute(u, 2));
  }
  const r = o.r || [0, 0, 0]; m4.compose(V3(...(o.p || [0, 0, 0])), qt.setFromEuler(eu.set(rad(r[0]), rad(r[1]), rad(r[2]), 'YXZ')), V3(1, 1, 1)); g.applyMatrix4(m4);
  tinte.set(o.c ?? 0xffffff); const C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C[i * 3] = tinte.r; C[i * 3 + 1] = tinte.g; C[i * 3 + 2] = tinte.b; }
  g.setAttribute('color', new T.BufferAttribute(C, 3)); return g;
}
const pon = (mat, g, o) => (cubos[mat] ||= []).push(pieza(g, o));
const caja = (mat, w, h, d, p, o = {}) => pon(mat, new T.BoxGeometry(w, h, d), { uv: MAT[mat].userData.uv, ...o, p });
const cil = (mat, a, b, h, p, o = {}) => pon(mat, new T.CylinderGeometry(a, b, h, o.n || 20, 1, !!o.hueco), { ...o, p });
const bola = (mat, r, p, o = {}) => pon(mat, new T.SphereGeometry(r, o.n || 14, o.m || 10), { ...o, p });
export function malla(g, mat, p, r) { const m = new T.Mesh(g, mat); if (p) m.position.set(...p); if (r) m.rotation.set(rad(r[0]), rad(r[1]), rad(r[2])); S.add(m); return m; }
function halo(x, y, z, s, c = 0xffc27a, o = .5) { const m = new T.Sprite(new T.SpriteMaterial({ map: H.brillo, color: c, blending: T.AdditiveBlending, transparent: true, opacity: o, depthWrite: false })); m.position.set(x, y, z); m.scale.setScalar(s); S.add(m); return m; }
function sombra(w, d, x, z, o = .6, g = S) { const m = new T.Mesh(H.plano, H.sombra.clone()); m.material.opacity = o; m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.position.set(x, .012, z); m.renderOrder = 1; g.add(m); return m; }
const tela = (c, w, d, p) => { const m = malla(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: tx(c, false), roughness: .95, envMapIntensity: .2 }), p, [-90, 0, 0]); return m; };

function materiales() {
  const st = (k, o, uv) => { MAT[k] = new T.MeshStandardMaterial(o); MAT[k].userData.uv = uv; };
  const caoba = foto('img/wood.webp');
  st('suelo', { map: tx(espiga()), roughness: .42, metalness: .05, envMapIntensity: .55 });
  st('seda', { map: tx(damasco()), roughness: .8, envMapIntensity: .4 }, .8);
  st('caoba', { map: caoba, color: 0xd9b7a2, roughness: .38, envMapIntensity: .7 }, 1.3);
  st('techo', { map: caoba, color: 0x8a6a5c, roughness: .8, envMapIntensity: .3 }, 2);
  st('laton', { color: LATON, metalness: .95, roughness: .32, envMapIntensity: 1.5 });
  st('cuero', { map: foto('img/leather.webp'), color: 0xc9a49a, roughness: .45, envMapIntensity: .7 }, .55);
  st('marmol', { map: foto('img/marble.webp'), roughness: .2, envMapIntensity: .9 }, 1.6);
  st('carpa', { map: tx(lz(256, 64, q => { ['#8a1420', '#d99a1c', '#4a1c78', '#d99a1c'].forEach((c, i) => { const g = q.createLinearGradient(i * 64, 0, i * 64 + 64, 0); g.addColorStop(0, '#120608'); g.addColorStop(.3, c); g.addColorStop(.6, c); g.addColorStop(1, '#120608'); q.fillStyle = g; q.fillRect(i * 64, 0, 64, 64); }); })), roughness: .85, envMapIntensity: .3 }, 2.4);
  st('pintura', { vertexColors: true, roughness: .55, envMapIntensity: .6 }); st('pano', { vertexColors: true, roughness: .78, envMapIntensity: .3 });
  st('charol', { vertexColors: true, roughness: .14, metalness: .5, envMapIntensity: 2.6, side: T.DoubleSide });
  st('cristal', { vertexColors: true, roughness: .08, metalness: .2, transparent: true, opacity: .75, envMapIntensity: 1.6 });
  st('vaso', { vertexColors: true, roughness: .2, envMapIntensity: 1.2 });
  st('oro', { color: 0xf0b848, metalness: .75, roughness: .3, envMapIntensity: 3, emissive: 0x5a3600, emissiveIntensity: .55 });
  MAT.luz = new T.MeshBasicMaterial({ vertexColors: true });
  H.plano = new T.PlaneGeometry(1, 1); H.brillo = tx(brillo(), false); H.haz = tx(haz(), false);
  H.sombra = new T.MeshBasicMaterial({ map: H.brillo, color: 0, transparent: true, depthWrite: false });
}

/* ---------- el salón ---------- */
function pared(largo, pos, giro, tapa = []) { // zócalo de cuarterones, seda y molduras. Ejes propios: x a lo largo, z hacia la sala
  const g = new T.Object3D(); g.position.set(...pos); g.rotation.y = rad(giro); g.updateMatrixWorld();
  const en = (x, y, z) => g.localToWorld(V3(x, y, z)).toArray(), r = [0, giro, 0], L = (mat, h, d, y, z) => caja(mat, largo, h, d, en(0, y, z), { r });
  caja('seda', largo, ALTO, .1, en(0, ALTO / 2, -.05), { r, uvy: 1.2 });
  L('caoba', 1.12, .06, .56, .03); L('caoba', .07, .13, 1.15, .05); L('laton', .014, .14, 1.195, .05); L('caoba', .2, .11, .1, .05); L('caoba', .26, .2, ALTO - .13, .1); L('laton', .02, .22, ALTO - .28, .1);
  const n = Math.round(largo / 1.1), a = largo / n, w = a - .26;
  for (let k = 0; k < n; k++) {
    const x = -largo / 2 + (k + .5) * a; if (tapa.some(v => Math.abs(v - x) < 1)) continue;
    for (const [ww, h, px, py] of [[w, .03, 0, .34], [w, .03, 0, .96], [.03, .62, -w / 2, .65], [.03, .62, w / 2, .65]]) caja('caoba', ww, h, .03, en(x + px, py, .07), { r });
  }
  return { en, r };
}
function cuadro({ en, r }, n, x, y, w) {
  const h = w * 4 / 3, m = .1;
  for (const [a, b, dx, dy] of [[w + 2 * m, m, 0, h / 2 + m / 2], [w + 2 * m, m, 0, -h / 2 - m / 2], [m, h, -w / 2 - m / 2, 0], [m, h, w / 2 + m / 2, 0]]) caja('laton', a, b, .08, en(x + dx, y + dy, .06), { r });
  malla(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: foto(`img/a${n}.webp`), roughness: .5, color: 0xd8c8b4, envMapIntensity: .3 }), en(x, y, .05), r);
  cil('laton', .022, .022, w * .6, en(x, y + h / 2 + .2, .22), { r: [0, r[1], 90] }); halo(...en(x, y + h / 2 - .1, .25), 1.5, 0xffb765, .3);
}
function ventana({ en, r }, x) {
  const w = 1.5, h = 2.5, y = 2.45;
  const c = lz(256, 426, (q, W, A) => { // la ciudad, de noche
    const g = q.createLinearGradient(0, 0, 0, A); g.addColorStop(0, '#0d1420'); g.addColorStop(1, '#4a2f28'); q.fillStyle = g; q.fillRect(0, 0, W, A);
    if (!x) { q.fillStyle = '#d9cfae'; q.beginPath(); q.arc(178, 92, 22, 0, 7); q.fill(); }
    for (let k = 0; k < 9; k++) { const X = k * 32 - 8, a = 110 + azar() * 160; q.fillStyle = `hsl(20 20% ${7 + azar() * 6}%)`; q.fillRect(X, A - a, 34, a); for (let i = 0; i < a / 12; i++) for (let j = 0; j < 4; j++) if (azar() < .2) { q.fillStyle = '#d9a75a'; q.fillRect(X + 5 + j * 7, A - a + 8 + i * 12, 3, 5); } }
  });
  malla(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx(c, false) }), en(x, y, .02), r);
  for (const [a, b, dx, dy] of [[w + .2, .12, 0, h / 2], [w + .3, .12, 0, -h / 2], [.1, h, -w / 2, 0], [.1, h, w / 2, 0], [.04, h, 0, 0], [w, .04, 0, .4]]) caja('caoba', a, b, .12, en(x + dx, y + dy, .05), { r });
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) cil('pintura', .07, .09, 3.7, en(x + s * (w / 2 + .02 + k * .1), 1.95, .16 + (k % 2) * .05), { c: k % 2 ? 0x4d0f17 : 0x651620, n: 8 });
  caja('pintura', w + 1.5, .42, .24, en(x, 3.85, .16), { r, c: 0x5a131c }); caja('laton', w + 1.5, .03, .26, en(x, 3.64, .16), { r });
}
function sillon(x, z, g) {
  const o = new T.Object3D(); o.position.set(x, 0, z); o.rotation.y = rad(g); o.updateMatrixWorld(); const en = (a, b, c) => o.localToWorld(V3(a, b, c)).toArray(), r = [0, g, 0];
  caja('cuero', .62, .22, .66, en(0, .36, .04), { r }); caja('cuero', .84, .62, .2, en(0, .62, -.34), { r: [-8, g, 0] }); cil('cuero', .11, .11, .86, en(0, .94, -.38), { r: [0, g, 90] });
  for (const s of [-1, 1]) { caja('cuero', .17, .36, .72, en(s * .39, .42, 0), { r }); cil('cuero', .11, .11, .74, en(s * .4, .62, 0), { r: [90, g, 0] }); }
  for (const a of [-.32, .32]) for (const b of [-.3, .3]) cil('caoba', .03, .02, .24, en(a, .12, b));
  sombra(1.4, 1.4, x, z, .7);
}
function lampara(x, z, w, y = 2.35) { // de billar: barra de latón y tulipas verdes
  cil('laton', .02, .02, w, [x, y + .28, z], { r: [0, 0, 90] });
  for (const s of [-1, 1]) cil('laton', .012, .012, ALTO - y - .28, [x + s * w * .32, (ALTO + y + .28) / 2, z]);
  for (const s of w > 1.5 ? [-1, 0, 1] : [-.6, .6]) { const a = x + s * w * .42; cil('charol', .07, .27, .2, [a, y + .12, z], { c: 0x04170f, hueco: 1, n: 24 }); cil('luz', .2, .2, .01, [a, y + .03, z], { c: 0xffd9a0 }); halo(a, y, z, .9, 0xffb866, .55); }
  const c = malla(new T.CylinderGeometry(.25 + w * .16, 1.5, y - .85, 28, 1, true), new T.MeshBasicMaterial({ color: 0xffc488, alphaMap: H.haz, transparent: true, opacity: .07, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), [x, (y + .85) / 2, z]); c.renderOrder = 3;
}
function pila(x, y, z, n, col) { for (let k = 0; k < n; k++) cil('pintura', .032, .032, .011, [x + (azar() - .5) * .006, y + .006 + k * .012, z], { c: k % 4 === 3 ? 0xe6dcc3 : col, n: 14 }); }
function taburete(x, z) { cil('cuero', .22, .2, .11, [x, .6, z], { n: 18 }); cil('laton', .225, .225, .015, [x, .535, z], { n: 18 }); cil('caoba', .035, .035, .5, [x, .28, z], { n: 8 }); cil('caoba', .19, .23, .05, [x, .025, z]); sombra(.8, .8, x, z, .6); }

function salon() {
  const suelo = malla(pieza(new T.PlaneGeometry(HW * 2, HD * 2), { r: [-90, 0, 0] }), MAT.suelo), u = suelo.geometry.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * HW * 2 / 1.7, u.getY(i) * HD * 2 / 1.7);
  const roja = alfombra('#4a0f16', '#1c2a3a', '#b59a62'), verde = alfombra('#16332a', '#4a0f16', '#b59a62');
  tela(roja, 6.6, 4.6, [-5.4, .006, -3.1]); tela(verde, 5.6, 4.6, [5.4, .006, -3]); tela(verde, 5.4, 4.8, [-5.4, .006, 3.3]); tela(roja, 6.8, 5, [5.4, .006, 3.5]); tela(pasillo(), 2, 14.5, [0, .006, 1.4]);
  caja('techo', HW * 2, .1, HD * 2, [0, ALTO + .05, 0]);
  for (let x = -8.8; x < 9; x += 2.2) caja('caoba', .2, .22, HD * 2, [x, ALTO - .1, 0]);
  for (let z = -6.6; z < 7; z += 2.2) caja('caoba', HW * 2, .2, .2, [0, ALTO - .11, z]);
  const n = pared(HW * 2, [0, 0, -HD], 0, [-3, -2, -1, 0, 1, 2, 3]), s = pared(HW * 2, [0, 0, HD], 180, [-1, 0, 1]), A = ANEXO, oa = pared(A.p0 + HD, [-HW, 0, (A.p0 - HD) / 2], 90, [-.8, 0, .8].map(v => v + (A.p0 - HD) / 2)), ob = pared(HD - A.p1, [-HW, 0, (HD + A.p1) / 2], 90), o = { r: oa.r, en: (x, y, z) => oa.en(x + (A.p0 - HD) / 2, y, z) }, e = pared(HD * 2, [HW, 0, 0], -90);

  // norte: barra con trasbar y botellas
  caja('caoba', 7, 3.3, .3, [0, 1.65, -8.75]); caja('caoba', 7.4, .22, .5, [0, 3.36, -8.7]); caja('laton', 7.4, .02, .52, [0, 3.24, -8.7]);
  for (const x of [-3.4, -1.15, 1.15, 3.4]) { caja('caoba', .2, 3.2, .42, [x, 1.6, -8.66]); caja('laton', .22, .04, .44, [x, 3.06, -8.66]); }
  for (const x of [-2.27, 0, 2.27]) {
    caja('charol', 2, 1.75, .02, [x, 2.2, -8.59], { c: 0x3a3028 });
    for (const y of [1.36, 1.95, 2.54]) {
      caja('caoba', 2.05, .04, .26, [x, y, -8.48]); caja('luz', 2, .012, .012, [x, y - .026, -8.36], { c: 0xc98a45 });
      for (let k = 0; k < 11; k++) { const h = .2 + azar() * .13, c = [0x7a3a10, 0x1d4a2c, 0xa8741f, 0x4a1016, 0xc9b68a, 0x2a1a0e][azar() * 6 | 0], bx = x - .88 + k * .176; cil('cristal', .042, .046, h, [bx, y + .02 + h / 2, -8.48], { c, n: 9 }); cil('cristal', .014, .03, .1, [bx, y + .07 + h, -8.48], { c, n: 7 }); cil('laton', .016, .016, .025, [bx, y + .13 + h, -8.48], { n: 7 }); }
    }
    halo(x, 2.2, -8.2, 2.6, 0xffa04a, .22);
  }
  caja('caoba', 6.9, 1.06, .62, [0, .53, -7.3]); caja('marmol', 7.2, .06, .84, [0, 1.09, -7.27]); caja('laton', 7.2, .015, .86, [0, 1.055, -7.27]); cil('laton', .025, .025, 6.9, [0, .2, -6.86], { r: [0, 0, 90] });
  for (let k = 0; k < 6; k++) caja('caoba', .9, .62, .03, [-2.85 + k * 1.14, .58, -6.975]);
  for (const x of [-2.6, 2.6]) { cil('laton', .07, .09, .03, [x, 1.135, -7.4]); cil('laton', .012, .012, .34, [x, 1.3, -7.4]); cil('charol', .06, .1, .1, [x, 1.5, -7.4], { c: 0x0f4634 }); halo(x, 1.44, -7.36, .8, 0xffc070, .5); }
  sombra(8.4, 2, 0, -7.2, .7); cuadro(n, 2, -6.4, 2.55, 1.15); cuadro(n, 1, 6.4, 2.55, 1.15);

  // sur: puertas de doble hoja
  for (const a of [-1, 1]) {
    caja('caoba', .95, 2.9, .1, s.en(a * .49, 1.45, .1)); bola('laton', .045, s.en(a * .09, 1.35, .22)); caja('caoba', .2, 3.1, .22, s.en(a * 1.08, 1.55, .1));
    for (const [y, h] of [[.75, .95], [2.05, 1.3]]) for (const [w, hh, dx, dy] of [[.66, .035, 0, h / 2], [.66, .035, 0, -h / 2], [.035, h, -.33, 0], [.035, h, .33, 0]]) caja('laton', w, hh, .025, s.en(a * .49 + dx, y + dy, .16));
  }
  caja('caoba', 2.5, .28, .3, s.en(0, 3.1, .12)); caja('laton', 2.5, .02, .32, s.en(0, 2.97, .12)); cuadro(s, 5, -4.6, 2.55, 1.15); cuadro(s, 3, 4.6, 2.55, 1.15);

  // oeste: chimenea y sillones
  caja('marmol', 2.3, 1.32, .5, o.en(0, .66, .25), { r: o.r }); caja('pintura', 1.3, .92, .04, o.en(0, .5, .51), { r: o.r, c: 0x050302 }); caja('marmol', 2.6, .1, .66, o.en(0, 1.36, .3), { r: o.r }); caja('laton', 1.4, .03, .05, o.en(0, .97, .53), { r: o.r });
  for (let k = 0; k < 3; k++) cil('pintura', .06, .07, .8, o.en((k - 1) * .06, .16 + k * .07, .56), { r: [k * 7, 90, 90], c: 0x2a130a, n: 8 });
  cuadro(o, 0, 0, 2.55, 1.2); cuadro(o, 4, 4.9, 2.55, 1.05); circo();
  for (const x of [-1, 1]) { cil('laton', .06, .08, .03, o.en(x, 1.43, .3)); cil('laton', .015, .015, .3, o.en(x, 1.58, .3)); cil('pintura', .022, .022, .16, o.en(x, 1.8, .3), { c: 0xe6dcc3, n: 8 }); halo(...o.en(x, 1.93, .3), .45, 0xffc070, .7); }
  H.fuego = [0, 1, 2].map(k => halo(-HW + .72, .42 + k * .1, (k - 1) * .26, 1.1, k % 2 ? 0xff7a28 : 0xffa040, .55)); sillon(-9.3, .9, 125); sillon(-9.3, -1.1, 55);
  for (const x of [-5.2, 0, 5.2]) ventana(e, x); // este
  { const x = HW - .1, z = ESPEJO.z, w = 1.5, h = 2.5, y = 1.5; // espejo de cuerpo entero
    for (const [a, b, dy, dz] of [[w + .28, .14, h / 2 + .07, 0], [w + .28, .14, -h / 2 - .07, 0], [.14, h, 0, w / 2 + .07], [.14, h, 0, -w / 2 - .07]]) { caja('laton', .24, b, a, [x, y + dy, z + dz]); caja('caoba', .3, b * (b > 1 ? 1 : .4), a * (a > 1 ? 1 : .4), [x, y + dy, z + dz]); }
    bola('laton', .1, [x - .08, y + h / 2 + .2, z], { s: [.6, 1, 1.6] }); caja('charol', .02, h, w, [HW - .15, y, z], { c: 0x2a2a2c });
    for (const s of [-1, 1]) { cil('laton', .012, .012, .16, [x - .12, y + .55, z + s * .98], { r: [0, 0, 90] }); bola('luz', .055, [x - .22, y + .6, z + s * .98], { c: 0xffdca8 }); halo(x - .24, y + .6, z + s * .98, .8, 0xffc070, .5); } }

  // araña central
  cil('laton', .015, .015, .8, [0, ALTO - .4, 0]); bola('laton', .1, [0, 3.35, 0]);
  pon('laton', new T.TorusGeometry(.75, .022, 8, 40), { p: [0, 3.5, 0], r: [90, 0, 0] }); pon('laton', new T.TorusGeometry(.42, .018, 8, 32), { p: [0, 3.85, 0], r: [90, 0, 0] });
  for (let k = 0; k < 12; k++) {
    const a = k * .5236, x = Math.cos(a) * .75, z = Math.sin(a) * .75;
    cil('pintura', .014, .014, .13, [x, 3.59, z], { c: 0xe6dcc3, n: 6 }); bola('luz', .022, [x, 3.68, z], { c: 0xffe2b0, n: 6, m: 5 }); cil('laton', .008, .008, .78, [x * .5, 3.42, z * .5], { r: [0, -k * 30, 90], n: 5 });
    if (k % 2) halo(x, 3.68, z, .42, 0xffc27a, .6); for (let j = 0; j < 2; j++) bola('cristal', .02, [x, 3.42 - j * .055, z], { c: 0xfff4dc, n: 6, m: 5 });
  }
  halo(0, 3.6, 0, 3.6, 0xffb866, .28);
}

/* ---------- anexo: la carpa del Payaso 67 ---------- */
function circo() {
  const { x0, z0, z1, p0, p1 } = ANEXO, X = -HW, zc = (p0 + p1) / 2, w = p1 - p0, L = X - x0, xc = (X + x0) / 2 - .1, F = z1 - z0, zm = (z0 + z1) / 2;
  // el paso desde el salón: dintel, jambas y cortinas recogidas
  caja('seda', .1, ALTO - 2.8, w, [X - .05, (ALTO + 2.8) / 2, zc], { uvy: 1.2 }); caja('caoba', .34, .22, w + .5, [X, 2.88, zc]); caja('laton', .36, .025, w + .5, [X, 2.77, zc]);
  for (const s of [-1, 1]) { const z = zc + s * (w / 2 + .05); caja('caoba', .34, 2.8, .2, [X, 1.4, z]); for (let k = 0; k < 3; k++) cil('carpa', .07, .05, 2.6, [X - .32, 1.42, z - s * (.02 + k * .1)], { n: 10 }); }
  caja('caoba', .4, .02, w, [X, .01, zc]);
  // carpa
  malla(new T.PlaneGeometry(L, F), new T.MeshStandardMaterial({ map: tx(lz(512, 512, q => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { q.fillStyle = (i + j) % 2 ? '#2a1246' : '#150b12'; q.fillRect(i * 64, j * 64, 64, 64); } }), false), roughness: .4, envMapIntensity: .4 }), [xc - .05, .003, zm], [-90, 0, 0]);
  caja('carpa', L, ALTO, .06, [xc, ALTO / 2, z0]); caja('carpa', L, ALTO, .06, [xc, ALTO / 2, z1]); caja('carpa', .06, ALTO, F, [x0, ALTO / 2, zm]); caja('charol', L, .08, F, [xc, ALTO + .04, zm], { c: 0x120812 });
  caja('carpa', .06, ALTO, p0 - z0 - .1, [X - .16, ALTO / 2, (z0 + p0 - .1) / 2]); caja('carpa', .06, ALTO, z1 - p1 - .1, [X - .16, ALTO / 2, (z1 + p1 + .1) / 2]); caja('carpa', .06, ALTO - 2.8, w + .3, [X - .16, (ALTO + 2.8) / 2, zc]);
  // escenario con bombillas
  const e = x0 + 1.75, fr = e + 1.35; caja('caoba', 2.7, .42, 5.6, [e, .21, zm]); caja('laton', 2.74, .04, 5.64, [e, .42, zm]); caja('charol', 2.6, .02, 5.5, [e, .45, zm], { c: 0x2a1030 });
  for (let k = 0; k < 13; k++) { const z = zm - 2.6 + k * .4333; bola('luz', .045, [fr + .03, .24, z], { c: k % 2 ? 0xffd27a : 0xff5a4a, n: 8, m: 6 }); if (k % 3 === 0) halo(fr + .08, .24, z, .5, k % 2 ? 0xffc060 : 0xff5030, .45); }
  H.rotulo = malla(new T.PlaneGeometry(3.3, 1.24), new T.MeshBasicMaterial({ transparent: true, map: tx(lz(768, 288, q => { q.shadowColor = '#ff2a3a'; q.shadowBlur = 30; for (let i = 0; i < 2; i++) { letra(q, 'PAYASO', 250, 150, 124, '#ffe0a0'); letra(q, '67', 610, 146, 250, '#ff4a4a'); } }), false) }), [x0 + .1, 3.55, zm], [0, 90, 0]); halo(x0 + .3, 3.5, zm, 4, 0xff3a4a, .3);
  // altavoces
  H.conos = []; for (const s of [-1, 1]) {
    const z = zm + s * 2.15; caja('charol', .8, 2.1, .95, [e - .2, 1.5, z], { c: 0x0d0c10 }); caja('laton', .02, 2.1, .03, [e + .21, 1.5, z - .47]); caja('laton', .02, 2.1, .03, [e + .21, 1.5, z + .47]);
    for (const [y, r] of [[.95, .36], [1.72, .3], [2.3, .13]]) { pon('laton', new T.TorusGeometry(r, .02, 8, 28), { p: [e + .21, y, z], r: [0, 90, 0] }); const c = new T.Mesh(H.cono ||= junta([pieza(new T.CylinderGeometry(1, .35, .22, 24, 1, true), { r: [0, 0, -90], c: 0x3a3640 }), pieza(new T.SphereGeometry(.36, 14, 10), { p: [-.08, 0, 0], c: 0x8a1a24 })]), MAT.conos ||= new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .6 })); c.position.set(e + .2, y, z); c.scale.setScalar(r); c.userData.r = r; S.add(c); H.conos.push(c); }
  }
  // focos, banderines y pufs
  H.haces = [-1.5, 0, 1.5].map((d, i) => { const g = new T.Group(), m = new T.Mesh(new T.CylinderGeometry(.08, .85, 4.2, 20, 1, true), new T.MeshBasicMaterial({ color: [0xff4a5a, 0xffd060, 0x8a50ff][i], alphaMap: H.haz, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.y = -2.1; m.renderOrder = 3; g.add(m); g.position.set(fr + .5, ALTO - .15, zm + d); g.rotation.z = -.42; S.add(g); cil('charol', .1, .13, .24, [fr + .5, ALTO - .15, zm + d], { c: 0x0c0c0e }); return g; });
  for (const [z, n] of [[zm - 1.6, 15], [zm + 1.6, 15]]) for (let k = 0; k < n; k++) { const u = k / (n - 1); pon('pintura', new T.ConeGeometry(.13, .3, 3), { p: [X - .5 - u * (L - 1), 3.95 - Math.sin(u * Math.PI) * .45, z], r: [180, 30, 0], s: [1, 1, .25], c: [0xc8141c, 0xf2b416, 0x5a2a96, 0x1f3fa8][k % 4] }); }
  for (const [x, z] of [[-15.2, 2.6], [-14.4, 3.2], [-15.2, 7.4], [-14.4, 6.8]]) { cil('carpa', .3, .3, .42, [x, .21, z], { n: 18 }); cil('laton', .305, .305, .02, [x, .4, z], { n: 18 }); sombra(.9, .9, x, z, .7); }
  H.payaso = figura(16); H.payaso.position.set(e, .46, zm); H.payaso.rotation.y = Math.PI / 2; H.payaso.scale.setScalar(1.05); S.add(H.payaso);
  H.seis = ['6', '7'].map(n => { const m = new T.Sprite(new T.SpriteMaterial({ map: tx(lz(256, 256, q => { q.shadowColor = '#000'; q.shadowBlur = 14; letra(q, n, 128, 138, 230, '#ff4a3a'); letra(q, n, 124, 132, 230, '#ffe0a0'); }), false), transparent: true, opacity: 0, depthWrite: false })); S.add(m); return m; });
}

/* ---------- mesas ---------- */
function ruleta({ x, z, sillas }) {
  caja('caoba', 3.7, .16, 1.62, [x, .78, z]); caja('laton', 3.72, .02, 1.64, [x, .72, z]); tela(panoRu(), 3.5, 1.42, [x, .866, z]);
  for (const a of [-1.45, 1.45]) { cil('caoba', .16, .24, .7, [x + a, .36, z]); caja('caoba', .5, .06, 1.1, [x + a, .03, z]); }
  for (const [w, d, a, b] of [[3.7, .1, 0, .78], [3.7, .1, 0, -.78], [.1, 1.62, 1.82, 0], [.1, 1.62, -1.82, 0]]) caja('cuero', w, .07, d, [x + a, .88, z + b]);
  const cx = x - 1.12; cil('caoba', .62, .55, .16, [cx, .93, z], { n: 40 }); pon('laton', new T.TorusGeometry(.6, .018, 8, 48), { p: [cx, 1.01, z], r: [90, 0, 0] });
  const R = H.rueda = new T.Group(); R.position.set(cx, 1.02, z);
  const pl = new T.Mesh(new T.CircleGeometry(.54, 48), new T.MeshStandardMaterial({ map: tx(plato(), false), roughness: .35 })); pl.rotation.x = -Math.PI / 2;
  const eje = new T.Mesh(junta([pieza(new T.CylinderGeometry(.03, .07, .16, 14), { p: [0, .08, 0] }), pieza(new T.SphereGeometry(.045, 12, 8), { p: [0, .18, 0] }), ...[0, 90].map(g => pieza(new T.CylinderGeometry(.01, .01, .34, 6), { p: [0, .1, 0], r: [0, g, 90] }))]), MAT.laton);
  const bl = new T.Mesh(new T.SphereGeometry(.018, 8, 6), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .2 })); bl.position.set(.45, .02, 0); R.add(pl, eje, bl); S.add(R);
  pila(x + 1.6, .87, z - .5, 9, 0x7a1720); pila(x + 1.5, .87, z - .56, 6, 0x14402f); pila(x + 1.4, .87, z - .5, 12, 0x17130f); pila(x + .3, .87, z + .1, 3, 0x7a1720); pila(x + .9, .87, z - .2, 4, 0x3d5266);
  sombra(5, 3, x, z, .85); lampara(x + .2, z, 2); for (const [a, b] of sillas) taburete(x + a, z + b);
}
function blackjack({ x, z, dz, sillas }) { // media luna
  const c = z + dz, med = (r, h, y, mat) => pon(mat, new T.CylinderGeometry(r, r, h, 40, 1, false, -Math.PI / 2, Math.PI), { p: [x, y, c] });
  med(1.42, .12, .78, 'caoba'); med(1.44, .02, .72, 'laton');
  malla(new T.CircleGeometry(1.4, 48, Math.PI, Math.PI), new T.MeshStandardMaterial({ map: tx(panoBj(), false), roughness: .95, envMapIntensity: .2 }), [x, .845, c], [-90, 0, 0]);
  pon('cuero', new T.TorusGeometry(1.42, .07, 10, 48, Math.PI), { p: [x, .86, c], r: [90, 0, 0] }); caja('caoba', 2.9, .13, .08, [x, .8, c - .03]); cil('caoba', .2, .5, .7, [x, .36, c + .5]); cil('caoba', .55, .6, .06, [x, .03, c + .5]);
  caja('charol', .26, .15, .36, [x + .95, .92, c + .2], { c: 0x120e0c, r: [0, -25, 0] }); [0x7a1720, 0x14402f, 0x17130f, 0x3d5266].forEach((k, i) => pila(x - .3 + i * .1, .85, c + .16, 7 + i, k));
  for (const [a, g] of [[-.09, 0], [.04, 4]]) caja('pintura', .1, .003, .145, [x + a, .852, c + .42], { c: 0xefe6d2, r: [0, g, 0] });
  sombra(4, 3.2, x, c + .6, .85); lampara(x, c + .5, 1.3); for (const [a, b] of sillas) taburete(x + a, z + b);
}
function poker({ x, z, sillas }) {
  cil('caoba', 1.2, 1.12, .13, [x, .78, z], { n: 40 }); malla(new T.CircleGeometry(1.14, 48), new T.MeshStandardMaterial({ map: tx(panoPk(), false), roughness: .95, envMapIntensity: .2 }), [x, .85, z], [-90, 0, 0]);
  pon('cuero', new T.TorusGeometry(1.18, .085, 10, 56), { p: [x, .85, z], r: [90, 0, 0] }); pon('laton', new T.TorusGeometry(1.17, .014, 6, 56), { p: [x, .74, z], r: [90, 0, 0] }); cil('caoba', .2, .34, .7, [x, .36, z]); cil('caoba', .6, .66, .06, [x, .03, z], { n: 28 });
  for (let k = 0; k < 5; k++) caja('pintura', .1, .003, .145, [x - .26 + k * .13, .856, z], { c: k < 3 ? 0xefe6d2 : 0x4a0f16 });
  for (const [a, b] of sillas) { pila(x + a * .5, .855, z + b * .5, 5 + azar() * 6 | 0, [0x7a1720, 0x14402f, 0x17130f][azar() * 3 | 0]); pila(x + a * .5 + .08, .855, z + b * .5, 3, 0x3d5266); taburete(x + a, z + b); }
  sombra(4, 4, x, z, .85); lampara(x, z, 1.3);
}
function coche({ x, z }) { // berlina negra sobre tarima de mármol, tras un cordón
  const y = .12, N = 0x2a2426;
  caja('marmol', 5.1, .12, 2.3, [x, .06, z]); caja('laton', 5.12, .02, 2.32, [x, .115, z]); sombra(6.6, 4, x, z, .8);
  const perfil = (P, w, mat, dz, c, b = .05) => { const s = new T.Shape(); P.forEach((p, i) => p.length === 2 ? s[i ? 'lineTo' : 'moveTo'](...p) : s.quadraticCurveTo(...p)); pon(mat, new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 14 }), { p: [x, y, z + dz - w / 2], c }); };
  perfil([[-1.75, .42], [-1.95, .8, -1.6, .98], [-1.5, 1.02], [.55, 1.02], [1.72, .96], [1.78, .42]], 1.02, 'charol', 0, N);
  perfil([[-1.42, 1], [-1.35, 1.5, -.95, 1.56], [.1, 1.56], [.42, 1.54, .58, 1.02]], .96, 'charol', 0, N);
  for (const s of [-1, 1]) {
    perfil([[-1.2, 1.1], [-1.12, 1.4, -.86, 1.44], [-.5, 1.44], [-.5, 1.1]], .01, 'luz', s * .535, 0x6e4a22, .001); perfil([[-.4, 1.1], [-.4, 1.44], [.05, 1.44], [.28, 1.42, .4, 1.1]], .01, 'luz', s * .535, 0x6e4a22, .001);
    for (const a of [-1.25, 1.18]) {
      const f = new T.Shape(); f.absarc(0, 0, .62, 0, Math.PI, false); f.absarc(0, 0, .49, Math.PI, 0, true);
      pon('charol', new T.ExtrudeGeometry(f, { depth: .26, bevelEnabled: true, bevelSize: .035, bevelThickness: .05, bevelSegments: 2, curveSegments: 16 }), { p: [x + a, y + .36, z + s * .68 - .13], c: N });
      cil('pintura', .36, .36, .16, [x + a, y + .37, z + s * .68], { r: [90, 0, 0], c: 0x0c0b0b, n: 28 }); cil('pintura', .29, .29, .17, [x + a, y + .37, z + s * .68], { r: [90, 0, 0], c: 0xd9cfb8, n: 28 }); cil('laton', .19, .19, .185, [x + a, y + .37, z + s * .68], { r: [90, 0, 0], n: 20 });
    }
    caja('charol', 1.5, .05, .26, [x - .03, y + .36, z + s * .7], { c: N }); caja('laton', 1.5, .015, .27, [x - .03, y + .39, z + s * .7]); caja('laton', 2.6, .015, .02, [x - .1, y + 1.03, z + s * .565]);
    bola('laton', .14, [x + 1.72, y + .92, z + s * .46]); cil('luz', .11, .11, .02, [x + 1.85, y + .92, z + s * .46], { r: [0, 0, 90], c: 0xffe8b8 }); halo(x + 1.95, y + .92, z + s * .46, .7, 0xffd9a0, .6);
  }
  caja('laton', .06, .56, .6, [x + 1.83, y + .72, z]); for (let k = 0; k < 7; k++) caja('charol', .02, .5, .03, [x + 1.865, y + .72, z - .24 + k * .08], { c: 0x070606 });
  for (const a of [2.02, -2.05]) cil('laton', .035, .035, 1.5, [x + a, y + .4, z], { r: [90, 0, 0] });
  for (let k = 0; k < 5; k++) {
    const a = x - 2.4 + k * 1.2, b = z + 1.62; cil('laton', .03, .03, .95, [a, .48, b]); cil('laton', .14, .16, .04, [a, .02, b]); bola('laton', .05, [a, .99, b]);
    if (k < 4) pon('pintura', new T.TubeGeometry(new T.QuadraticBezierCurve3(V3(a, .88, b), V3(a + .6, .58, b), V3(a + 1.2, .88, b)), 12, .026, 7), { c: 0x6a1620 });
  }
}

/* ---------- personajes ---------- */
const TRAJE = [0x2b2825, 0xc9bfa8, 0x4a1016, 0x1b1d24, 0x4a1420, 0x3a2140, 0x15130f, 0x1a2845, 0x1a2845, 0x8b6242, 0xf0c8a4, 0x23242c, 0x4a2f1c, 0x7a5432, 0x3f6f9c, 0x4f8a44, 0xf2b416], CORBATA = [0xb0884a, 0x1f2a44, 0xb0884a, 0x8e1822, 0xb0884a, 0xe6dcc3, 0x14402f, 0x0d0d10, 0x0d0d10, 0x8e1822, 0, 0x8e1822, 0, 0, 0, 0, 0];
const PIEL = [0xd9691f, 0x74838f, 0x9a5a24, 0x3f2318, 0x6aa834, 0xc9648c, 0x7a5230, 0x8d8580, 0xb98d5e, 0x8b6242, 0xf0c8a4, 0x7a4c2a, 0x4a2f1c, 0xc99a6a, 0x3f6f9c, 0x4f8a44, 0xf4efe8], PARPADO = [0xc4611e, 0x5c6a76, 0x7a4218, 0x2a150e, 0x4f8a24, 0xa8446c, 0x5a3a20, 0x6c6560, 0x946c42, 0x85502a, 0xe6dcc3, 0x5c371c, 0x3a2414, 0x5f4024, 0x2f5678, 0x7f8790, 0x5a2a96];
// fauna brainrot: 10 Ballerina Cappuccina, 11 Bobrito Bandito, 12 Chimpanzini Bananini, 13 Brr Brr Patapim, 14 Tralalero Tralala, 15 Lirili Larila
export const BICHO = { sahur: 9, cappuccina: 10, bobrito: 11, bananini: 12, patapim: 13, tralalero: 14, lirili: 15, payaso: 16 };
export const ANEXO = { x0: -20, z0: 1, z1: 9, p0: 3.95, p1: 5.85, foco: [-18, 5] }; // sala del Payaso 67, al otro lado de la pared oeste
const ZAPATO = { 1: 0xefe7d6, 9: 0x85502a, 10: 0xe58ca8, 12: 0x3a2414, 13: 0xc99a6a, 14: 0x2468c8, 15: 0x8a5a30, 16: 0xb8141c };
const ROPA = { preso: 0xe4dfd0, rosa: 0xe0609c, leopardo: 0xb98238, flamenca: 0xa5121f, gallina: 0xf1ebdc }; // trajes de la tienda
const aro = (r, y, h, c, s = 1) => pieza(new T.CylinderGeometry(r, r, h, 20, 1, true), { p: [0, y, 0], c });
const corazones = (n, r, y0, y1) => Array.from({ length: n }, (_, k) => { const t = k * 2.4, y = y0 + (y1 - y0) * ((k * 7 % n) / n); return pieza(new T.SphereGeometry(.017, 8, 6), { p: [Math.cos(t) * r, y, Math.sin(t) * r], c: 0xc01828 }); });
function busto(a, sk = '') { // a: 0 zorro, 1 tiburón, 2 búho, 3 toro, 4 rana, 5 pulpo, 6 sabueso (empleados), 7 y 8 los policías Seis y Siete, 9 Tung Tung Tung Sahur
  const L = [], tr = ROPA[sk] ?? TRAJE[a], cb = CORBATA[a], pl = PIEL[a], ng = 0x0b0a0a, hueso = 0xefe7d6;
  const g = (geo, p, c, o = {}) => L.push(pieza(geo, { ...o, p, c }));
  const E = (r, p, c, s, rr) => g(new T.SphereGeometry(r, 16, 12), p, c, { s, r: rr });
  const K = (r, h, p, c, rr, n = 14) => g(new T.ConeGeometry(r, h, n), p, c, { r: rr });
  const Y = (r1, r2, h, p, c, rr, n = 18) => g(new T.CylinderGeometry(r1, r2, h, n), p, c, { r: rr });
  const ojos = (x, y, z, r, iris = 0x2a1a0c) => { for (const s of [-1, 1]) { E(r, [s * x, y, z], 0xf5f0e2); E(r * .6, [s * x, y, z + r * .58], iris); E(r * .33, [s * x, y, z + r * .98], ng); g(new T.SphereGeometry(r * 1.12, 12, 8, 0, 6.3, 0, 1.15), [s * x, y, z], PARPADO[a], { r: [18, 0, s * -10] }); } };
  const fedora = (y, c, cinta, r = .16) => { Y(.29, .29, .014, [0, y, 0], c, [-5, 0, 0], 28); g(new T.TorusGeometry(.287, .012, 6, 28), [0, y + .004, 0], c, { r: [85, 0, 0] }); Y(r * .82, r, .15, [0, y + .08, 0], c); E(r * .82, [0, y + .15, 0], c, [1, .35, 1]); Y(r * 1.02, r * 1.04, .035, [0, y + .03, 0], cinta); };
  const torno = (P, c, o = {}, n = 24) => g(new T.LatheGeometry(P.map(p => new T.Vector2(...p)), n), [0, 0, 0], c, o), boca = (x, y, z, r, c = 0x35180a) => g(new T.TorusGeometry(r, r * .16, 8, 16, Math.PI), [x, y, z], c, { r: [0, 0, 180] });
  if (a === 10) { // taza de capuchino con tutú
    torno([[.001, .78], [.13, .8], [.15, .9], [.1, 1.05], [.13, 1.25], [.12, 1.33], [.045, 1.4], [.04, 1.5]], 0xe58ca8, { s: [1, 1, .8] }); Y(.045, .05, .14, [0, 1.42, 0], pl);
    for (const [r, y, c] of [[.46, .92, 0xf4b6c8], [.42, .945, 0xffe1ea], [.36, .97, 0xf4b6c8]]) { Y(r * .35, r, .05, [0, y, 0], c, 0, 30); for (let k = 0; k < 20; k++) E(.036, [Math.cos(k * .314) * r, y - .025, Math.sin(k * .314) * r], c, [1, .6, 1]); }
    torno([[.001, 1.46], [.1, 1.47], [.17, 1.54], [.215, 1.68], [.225, 1.8], [.205, 1.8], [.2, 1.77]], 0xf6f0e4); Y(.2, .2, .01, [0, 1.775, 0], 0x7a4522); E(.17, [0, 1.775, 0], 0xf3e2c4, [1, .22, 1]); for (const s of [-1, 1]) E(.04, [s * .03, 1.815, .02], 0x7a4522, [1, .3, 1.4], [0, s * 35, 0]);
    g(new T.TorusGeometry(.075, .02, 8, 18), [.255, 1.66, 0], 0xf6f0e4); Y(.29, .22, .02, [0, 1.46, 0], 0xf6f0e4, 0, 28); ojos(.075, 1.69, .18, .034, 0x3f6b8a); boca(0, 1.61, .205, .035, 0xc02040); for (const s of [-1, 1]) E(.025, [s * .125, 1.625, .165], 0xf2a0b0, [1, .7, .5]); return junta(L);
  }
  if (a === 16) { // Payaso 67: jersey amarillo, peto azul, gorguera morada y peluca rizada
    const az = 0x1f3fa8, mo = 0x5a2a96, am = 0xf2b416, ro = 0xc8141c;
    torno([[.001, .74], [.2, .76], [.235, .9], [.225, 1.12], [.21, 1.32], [.14, 1.43], [.001, 1.45]], am); torno([[.001, .7], [.2, .72], [.243, .84], [.245, .98], [.235, .985]], az);
    for (const s of [-1, 1]) { g(new T.BoxGeometry(.055, .42, .02), [s * .135, 1.17, .185], az, { r: [-9, 0, s * 4] }); g(new T.BoxGeometry(.055, .44, .02), [s * .12, 1.17, -.2], az, { r: [7, 0, 0] }); Y(.036, .036, .025, [s * .145, .985, .222], ro, [90, 0, 0]); }
    for (let k = 0; k < 22; k++) { const t = k * .2856, c = Math.cos(t), z = Math.sin(t); E(.075, [c * .2, 1.42, z * .17], k % 2 ? mo : 0x7038b4, [1, .5, 1]); E(.026, [c * .275, 1.4, z * .24], am); }
    E(.195, [0, 1.63, .02], pl, [.95, 1.08, .95]);
    for (let k = 0; k < 62; k++) { const t = k * 2.4, h = 1 - k / 61 * 1.35, r = Math.sqrt(1 - Math.min(1, h * h)), z = Math.sin(t) * r; if (z > .45 && h < .72) continue; E(.082, [Math.cos(t) * r * .27, 1.71 + h * .24, z * .25 - .05], [0x2a2fc0, 0x4a22a8, 0x1c1f8a, 0x6a30d0][k % 4], [1, 1, 1]); }
    for (const s of [-1, 1]) { K(.05, .13, [s * .075, 1.755, .165], mo, [-14, 0, s * -6], 4); K(.034, .09, [s * .075, 1.61, .195], az, [190, 0, 0], 4); g(new T.BoxGeometry(.085, .013, .012), [s * .078, 1.735, .208], ng, { r: [0, 0, s * 26] }); E(.024, [s * .125, 1.575, .165], ro, [1, 1, .4]); }
    ojos(.072, 1.68, .172, .032, 0x6a3a10); E(.042, [0, 1.625, .225], ro);
    E(.088, [0, 1.535, .155], ro, [1.12, .62, .5]); E(.068, [0, 1.535, .182], 0x2a0508, [1.1, .55, .45]); for (const s of [-1, 1]) { for (const [x, l] of [[.014, .022], [.04, .045]]) K(.011, l, [s * x, 1.56 - l / 2 + .008, .213 - x * .2], 0xfffbe8, [180, 0, 0], 6); K(.01, .026, [s * .032, 1.52, .21], 0xfffbe8, 0, 6); }
    return junta(L);
  }
  if (a === 12) { // plátano con cabeza de chimpancé
    torno([[.001, .7], [.12, .72], [.2, .86], [.225, 1.05], [.21, 1.24], [.17, 1.36], [.001, 1.38]], 0xf0c52c, {}, 7); for (let k = 0; k < 6; k++) { const t = k * 1.047, x = Math.cos(t), z = Math.sin(t); E(.1, [x * .235, 1.27, z * .235], k % 2 ? 0xf0c52c : 0xf7dc6a, [.9, 1.5, .28], [0, 90 - t * 57.3, 0]); E(.02, [x * .29, 1.12, z * .29], 0x5a3c10); }
    E(.19, [0, 1.6, 0], pl); E(.15, [0, 1.57, .07], 0xd9a878, [1, .95, .85]); E(.095, [0, 1.525, .15], 0xe6bd90, [1.2, .75, .8]); for (const s of [-1, 1]) { E(.075, [s * .2, 1.61, 0], 0xd9a878, [.5, 1, .9]); E(.011, [s * .02, 1.56, .225], ng); } boca(0, 1.525, .222, .05); ojos(.066, 1.645, .165, .034, 0x4a2a10); K(.05, .14, [0, 1.82, 0], 0xf0c52c, [0, 0, 12], 6); E(.022, [-.015, 1.895, 0], 0x5a3c10); return junta(L);
  }
  if (a === 13) { // mono de proboscis hecho de árbol
    torno([[.001, .7], [.22, .7], [.2, .85], [.19, 1.1], [.21, 1.35], [.2, 1.5], [.001, 1.52]], tr, {}, 9); for (let k = 0; k < 14; k++) { const t = k * 2.4, y = .78 + (k * 5 % 14) / 14 * .62; E(.016, [Math.cos(t) * .2, y, Math.sin(t) * .2], 0x3e2614, [.8, 5, .8]); }
    for (let k = 0; k < 34; k++) { const t = k * 2.4, h = k / 34, r = .27 * Math.sqrt(1 - h * h * .8); E(.095, [Math.cos(t) * r, 1.66 + h * .3, Math.sin(t) * r - .05], [0x3f7a34, 0x2c5c28, 0x5a9440][k % 3], [1, .7, 1]); }
    E(.17, [0, 1.6, .05], pl, [1, 1, .8]); E(.05, [0, 1.6, .2], 0xb8835a, [.9, 1, 1.4]); E(.062, [0, 1.52, .26], 0xc07a58, [.95, 1.6, .9]); ojos(.07, 1.67, .15, .038, 0x3f6b2a); boca(0, 1.47, .16, .06); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) E(.045, [s * (.2 + k * .012), 1.32 - k * .03, (k - 1.5) * .06], 0x3f7a34, [1, .6, 1]); return junta(L);
  }
  if (a === 14) { // tiburón de tres piernas y zapatillas
    E(.3, [0, 1.12, .1], tr, [.95, .95, 2]); E(.27, [0, 1.05, .14], 0xe8ecec, [.9, .82, 1.95]); K(.2, .4, [0, 1.17, .72], tr, [82, 0, 0]); K(.13, .42, [0, 1.5, .02], 0x35608a, [-28, 0, 0], 4); K(.13, .5, [0, 1.15, -.62], tr, [-90, 0, 0], 10); K(.09, .42, [0, 1.36, -.82], 0x35608a, [-35, 0, 0], 4); K(.07, .28, [0, .98, -.8], 0x35608a, [205, 0, 0], 4);
    E(.13, [0, 1.0, .6], 0x5a1018, [1.15, .45, 1]); for (let k = -4; k < 5; k++) { const z = .72 - Math.abs(k) * .024; K(.018, .05, [k * .03, 1.035, z], 0xffffff, [180, 0, 0], 4); K(.016, .04, [k * .03, .965, z - .01], 0xffffff, 0, 4); }
    ojos(.2, 1.24, .5, .042, 0x111418); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) E(.05, [s * .272, 1.13, .3 - k * .07], 0x24435f, [.15, 1.4, .18]); Y(.085, .06, .72, [0, .46, -.4], tr); E(.075, [0, .04, -.355], 0x2468c8, [.95, .6, 1.9]); E(.075, [0, .015, -.355], 0xf4f4f0, [1, .25, 2]); return junta(L);
  }
  if (a === 15) { // elefante cactus con sandalias
    torno([[.001, .68], [.2, .7], [.25, .85], [.255, 1.1], [.22, 1.34], [.001, 1.42]], tr, {}, 14); for (let k = 0; k < 50; k++) { const t = k * 2.4, y = .78 + (k * 17 % 50) / 50 * .52; K(.007, .06, [Math.cos(t) * .265, y, Math.sin(t) * .265], 0xf0e8c0, [90, 90 - t * 57.3, 0], 4); }
    const gr = 0x9aa2aa; E(.2, [0, 1.6, .02], gr, [1, 1, .95]); for (const s of [-1, 1]) { E(.16, [s * .27, 1.6, -.03], 0x868e96, [.95, 1.15, .22], [0, s * -22, 0]); E(.11, [s * .275, 1.59, -.005], 0xd8a8a8, [.9, 1.1, .2], [0, s * -22, 0]); K(.018, .14, [s * .08, 1.45, .22], 0xf5f0e0, [115, 0, 0], 8); }
    for (let k = 0; k < 9; k++) { const u = k / 8; E(.062 - u * .026, [0, 1.56 - Math.sin(u * 2.4) * .22, .19 + u * .22], gr); } ojos(.085, 1.665, .155, .032); for (let k = 0; k < 6; k++) E(.03, [Math.cos(k * 1.047) * .035, 1.82, Math.sin(k * 1.047) * .035], 0xe04a8a); E(.024, [0, 1.835, 0], 0xf0d040); return junta(L);
  }
  if (a === 9) { // un tronco con cara, sombrero y pajarita
    const V = 0x7a4522, r = y => .225 + .012 * Math.sin(y * 9);
    g(new T.LatheGeometry([[.001, .7], [.19, .7], [.215, .76], ...[.9, 1.1, 1.3, 1.5, 1.7, 1.85].map(y => [r(y), y]), [.2, 1.93], [.001, 1.94]].map(p => new T.Vector2(...p)), 26), [0, 0, 0], pl);
    for (let k = 0; k < 15; k++) { const t = 1.1 + k * .27 + (k % 3) * .05, y = .95 + (k * 37 % 70) / 100; if (Math.sin(t) < .75) E(.012, [Math.cos(t) * r(y), y, Math.sin(t) * r(y)], V, [.7, 9 + k % 4 * 3, .7]); }
    ojos(.1, 1.62, .18, .092, 0x1a0f08); for (const s of [-1, 1]) g(new T.BoxGeometry(.11, .02, .025), [s * .1, 1.755, .225], 0x3a1e0c, { r: [0, 0, s * 16] });
    K(.035, .13, [0, 1.52, .275], 0x95592c, [80, 0, 0], 10); g(new T.TorusGeometry(.085, .013, 8, 18, Math.PI), [0, 1.43, .225], 0x35180a, { r: [0, 0, 180] }); for (const s of [-1, 1]) E(.02, [s * .088, 1.435, .222], V);
    for (const s of [-1, 1]) K(.05, .11, [s * .055, 1.24, .24], 0x8e1822, [0, 0, s * 90], 8); E(.024, [0, 1.24, .25], 0x5e1018); fedora(1.9, 0x17130f, 0x8e1822, .2);
    return junta(L);
  }
  // traje, camisa y corbata o pajarita
  g(new T.LatheGeometry([[.001, .78], [.2, .78], [.215, .95], [.2, 1.1], [.235, 1.28], [.2, 1.39], [.09, 1.45], [.001, 1.46]].map(p => new T.Vector2(...p)), 20), [0, 0, 0], a === 6 ? 0x4a1016 : sk === 'calzones' ? 0xf3efe4 : tr, { s: [1.05, 1, .78] });
  if (sk === 'preso') for (const [y, r] of [[.86, .213], [.98, .216], [1.1, .206], [1.21, .226], [1.31, .23]]) g(new T.CylinderGeometry(r, r, .045, 24, 1, true), [0, y, 0], 0x17140f, { s: [1.07, 1, .8] });
  if (sk === 'leopardo') { for (let k = 0; k < 46; k++) { const y = .84 + (k * 29 % 46) / 46 * .5, t = k * 2.4, r = y > 1.2 ? .228 : .214; E(.02, [Math.cos(t) * r * 1.05, y, Math.sin(t) * r * .78], k % 3 ? 0x2a1608 : 0x6b3d14, [1.3, 1, 1]); } for (let k = 0; k < 14; k++) { const t = k * .449; E(.055, [Math.cos(t) * .15, 1.42, Math.sin(t) * .12], k % 2 ? 0x8a5a24 : 0x3a200c); } g(new T.TorusGeometry(.11, .014, 8, 24), [0, 1.27, .16], LATON, { r: [-14, 0, 0] }); }
  if (sk === 'calzones') { for (const p of corazones(16, .222, .8, .92)) L.push(p); g(new T.CylinderGeometry(.226, .222, .2, 24, 1, true), [0, .87, 0], 0xf6dfe2, { s: [1.05, 1, .8] }); g(new T.CylinderGeometry(.229, .229, .035, 24, 1, true), [0, .985, 0], 0xc01828, { s: [1.05, 1, .8] }); }
  if (sk === 'flamenca') {
    g(new T.LatheGeometry([[.215, .97], [.23, .8], [.27, .6], [.33, .42], [.46, .16]].map(p => new T.Vector2(...p)), 28), [0, 0, 0], tr); g(new T.LatheGeometry([[.45, .16], [.32, .42], [.26, .6], [.22, .8]].map(p => new T.Vector2(...p)), 28), [0, 0, 0], 0x5e0a12);
    for (const [r, y] of [[.3, .5], [.37, .34], [.46, .16]]) for (let k = 0; k < 22; k++) { const t = k * .2856; E(.05, [Math.cos(t) * r, y, Math.sin(t) * r], k % 2 ? 0xf3ead8 : 0xc21c2a, [1, .8, 1]); }
    for (let k = 0; k < 30; k++) { const y = .84 + (k * 13 % 30) / 30 * .46, t = k * 2.4; E(.019, [Math.cos(t) * .232, y, Math.sin(t) * .176], 0xf3ead8); } for (let k = 0; k < 6; k++) E(.032, [.17 + Math.cos(k * 1.047) * .035, 1.75 + Math.sin(k * 1.047) * .035, .12], 0xd01c2c); E(.022, [.17, 1.75, .14], 0xe8b030);
  }
  if (sk === 'gallina') {
    E(.27, [0, 1.02, 0], tr, [1, 1.05, .95]); for (let k = 0; k < 44; k++) { const y = .84 + (k * 19 % 44) / 44 * .44, t = k * 2.4, r = .27 * Math.sqrt(Math.max(.2, 1 - ((y - 1.02) / .3) ** 2)); E(.05, [Math.cos(t) * r, y, Math.sin(t) * r * .95], k % 3 ? 0xfffaf0 : 0xd8cfba, [1, 1.5, .7]); }
    for (let k = -2; k < 3; k++) K(.05, .3, [k * .06, 1.12, -.32], k % 2 ? 0xd8cfba : 0xfffaf0, [-50, k * 18, 0], 6); for (let k = 0; k < 3; k++) E(.05, [0, 2.0 + (k === 1 ? .03 : 0), .07 - k * .07], 0xd01c2c, [.5, 1.3, 1]);
  }
  if (sk !== 'calzones' && sk !== 'gallina') { const s = new T.Shape(); s.moveTo(-.075, 1.42); s.lineTo(.075, 1.42); s.lineTo(0, 1.1); g(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }), [0, 0, .168], hueso); // pechera y solapas
    if (a !== 6) for (const k of [-1, 1]) { const l = new T.Shape(); l.moveTo(k * .06, 1.43); l.lineTo(k * .13, 1.36); l.lineTo(k * .1, 1.3); l.lineTo(0, 1.08); g(new T.ExtrudeGeometry(l, { depth: .02, bevelEnabled: false }), [0, 0, .172], new T.Color(tr).multiplyScalar(.6).getHex()); } else for (let k = 0; k < 3; k++) E(.012, [0, 1.06 - k * .08, .168], LATON); }
  if (sk === 'calzones') { g(new T.TorusGeometry(.1, .01, 6, 20), [0, 1.36, .12], LATON, { r: [-30, 0, 0] }); } else if (a === 0 || a === 2 || a === 6) for (const s of [-1, 1]) K(.035, .08, [s * .04, 1.4, .185], cb, [0, 0, s * 90], 8); else { K(.028, .2, [0, 1.29, .2], cb, [0, 0, 0], 6); E(.025, [0, 1.4, .185], cb); }
  const mg = a === 6 ? hueso : tr; if (a === 6) for (const s of [-1, 1]) { Y(.066, .055, .34, [s * .252, 1.2, 0], mg, [0, 0, s * 12]); E(.075, [s * .215, 1.35, 0], mg); Y(.054, .044, .29, [s * .265, .97, .1], mg, [-45, 0, -s * 14]); E(.045, [s * .235, .87, .215], a === 6 ? 0xe6dcc3 : pl); }
  Y(.075, .09, .1, [0, 1.46, 0], pl);
  if (a === 0) {
    E(.185, [0, 1.62, 0], pl, [1, .95, .95]); for (const s of [-1, 1]) { E(.1, [s * .1, 1.55, .07], 0xf3e8d4, [1, .8, 1]); K(.065, .2, [s * .15, 1.86, -.02], pl, [0, 0, -s * 14], 4); K(.036, .13, [s * .15, 1.845, .02], 0x2a1410, [0, 0, -s * 14], 4); }
    K(.085, .22, [0, 1.565, .22], 0xe7853a, [92, 0, 0]); K(.06, .16, [0, 1.545, .215], 0xf3e8d4, [92, 0, 0]); E(.028, [0, 1.575, .325], ng); ojos(.075, 1.655, .145, .036, 0x3f6b2a); fedora(1.755, 0x2b2927, 0x651620);
  }
  if (a === 1) {
    E(.2, [0, 1.62, 0], pl, [.95, 1.12, 1]); E(.185, [0, 1.56, .04], 0xdfe3e2, [.95, .85, 1]); K(.11, .24, [0, 1.655, .2], pl, [78, 0, 0]); E(.115, [0, 1.525, .125], 0x4a0f16, [1.1, .42, .9]);
    for (let k = -3; k < 4; k++) { const z = .232 - Math.abs(k) * .013; K(.017, .04, [k * .034, 1.548, z], 0xffffff, [180, 0, 0], 4); K(.017, .036, [k * .034, 1.503, z - .006], 0xffffff, [0, 0, 0], 4); }
    K(.08, .2, [0, 1.78, -.15], PARPADO[1], [-35, 0, 0], 4); ojos(.105, 1.69, .135, .028); fedora(1.79, 0x1a1818, LATON);
  }
  if (a === 2) { E(.2, [0, 1.62, 0], pl, [1.05, 1, .95]); for (const s of [-1, 1]) { Y(.085, .095, .03, [s * .082, 1.65, .165], 0xe0b06a, [90, s * 12, 0]); K(.045, .15, [s * .17, 1.82, .02], 0xb86a26, [0, 0, -s * 32], 5); } ojos(.082, 1.65, .165, .06, 0xe08a1a); K(.035, .1, [0, 1.6, .225], 0x2f2a26, [155, 0, 0], 6); fedora(1.775, 0x3a332c, 0x651620); }
  if (a === 3) {
    E(.195, [0, 1.63, 0], pl, [1, 1.05, 1]); E(.125, [0, 1.555, .15], 0x7a5140, [1.05, .8, .9]); E(.13, [0, 1.79, -.01], 0x120b08, [1, .45, 1]); g(new T.TorusGeometry(.032, .008, 6, 14), [0, 1.525, .262], LATON); ojos(.082, 1.68, .155, .033, 0x7a2a10);
    for (const s of [-1, 1]) { E(.018, [s * .045, 1.575, .255], ng); E(.05, [s * .225, 1.65, -.01], pl, [1.5, .7, .6]); g(new T.TorusGeometry(.14, .032, 8, 14, 1.5), [s * .19, 1.9, 0], 0xe2d3b0, { r: [0, s > 0 ? 0 : 180, -90] }); K(.032, .1, [s * .345, 1.93, 0], 0xf3ead2, [0, 0, -s * 4], 8); }
  }
  if (a === 4) {
    E(.2, [0, 1.59, .02], pl, [1.12, .8, 1]); E(.17, [0, 1.535, .06], 0xc9d874, [1.12, .62, 1]); g(new T.TorusGeometry(.17, .009, 6, 20, Math.PI), [0, 1.57, .07], 0x2f4a14, { r: [98, 0, 0], s: [1.1, 1, 1] }); for (const s of [-1, 1]) E(.075, [s * .105, 1.715, .06], pl);
    ojos(.105, 1.72, .1, .056, 0xc98a1a); Y(.26, .26, .014, [0, 1.79, -.03], 0x17130f, [-6, 0, 0], 28); Y(.165, .15, .26, [0, 1.92, -.04], 0x17130f, [-6, 0, 0], 24); Y(.156, .153, .04, [0, 1.82, -.035], 0x651620, [-6, 0, 0], 24);
  }
  if (a === 5) {
    E(.19, [0, 1.7, -.02], pl, [1, 1.2, 1]); E(.15, [0, 1.56, .03], pl); ojos(.078, 1.68, .15, .044, 0x2a6a6a);
    for (let k = 0; k < 7; k++) { const t = rad(k * 51.4 + 25); g(new T.TorusGeometry(.085, .026, 7, 12, 3.6), [Math.sin(t) * .17, 1.46, Math.cos(t) * .13], k % 2 ? 0xb9517a : pl, { r: [0, t * 57.3 - 90, 200] }); }
    for (let k = 0; k < 9; k++) { const t = rad(20 + k * 17.5); E(.02, [Math.cos(t) * .125, 1.44 - Math.sin(t) * .035, .17], 0xf3eddf); }
    Y(.1, .085, .05, [0, 1.93, -.02], LATON); for (let k = 0; k < 6; k++) K(.024, .08, [Math.cos(k * 1.047) * .085, 1.985, Math.sin(k * 1.047) * .085 - .02], LATON, [0, 0, 0], 6); E(.022, [0, 1.94, .08], 0x8e1822);
  }
  if (a === 7 || a === 8) { // bulldog de uniforme: gorra de plato, botones y cinturón
    E(.19, [0, 1.62, 0], pl, [1.08, .95, 1]); E(.05, [0, 1.585, .2], 0x141110, [1.15, .7, .7]); for (const s of [-1, 1]) { E(.085, [s * .065, 1.525, .15], a === 7 ? 0xb8b0a8 : 0xe2c79c, [1, 1.05, .85]); K(.013, .05, [s * .055, 1.505, .225], 0xf5efe0, [0, 0, 0], 5); E(.06, [s * .19, 1.7, -.01], PARPADO[a], [.6, 1.1, .8], [0, 0, s * 30]); for (let k = 0; k < 4; k++) E(.014, [s * .09, 1.2 - k * .1, .168], LATON); }
    E(.07, [0, 1.47, .13], pl, [1.5, .55, .8]); ojos(.078, 1.655, .155, .032); Y(.222, .2, .05, [0, 1.005, 0], 0x0d0b0a); g(new T.BoxGeometry(.06, .05, .02), [0, 1.005, .172], LATON);
    Y(.19, .185, .06, [0, 1.76, 0], 0x0f1a30); Y(.25, .19, .07, [0, 1.82, 0], tr); E(.25, [0, 1.85, 0], tr, [1, .16, 1]); g(new T.CylinderGeometry(.2, .23, .012, 20, 1, false, -1.1, 2.2), [0, 1.735, .05], ng, { r: [14, 0, 0] });
  }
  if (a === 11) { // castor gánster
    E(.185, [0, 1.62, 0], pl, [1.05, .95, 1]); E(.11, [0, 1.54, .13], 0xb98a5a, [1.25, .8, .9]); E(.035, [0, 1.59, .225], ng, [1.2, .8, .8]); for (const s of [-1, 1]) { g(new T.BoxGeometry(.036, .075, .015), [s * .019, 1.475, .212], 0xf3e6b0); E(.05, [s * .17, 1.72, -.02], PARPADO[11]); } ojos(.075, 1.665, .15, .032); fedora(1.755, 0x23242c, 0x8e1822);
    E(.2, [0, .72, -.3], 0x4a2f1c, [.8, .2, 1.5], [-24, 0, 0]); for (let k = -3; k < 4; k++) g(new T.BoxGeometry(.006, .5, .006), [k * .055, 1.05, .178 - Math.abs(k) * .008], 0x6a6c78);
  }
  if (a === 6) { E(.18, [0, 1.62, 0], pl); E(.09, [0, 1.56, .17], 0xc9a77a, [1, .8, 1.2]); E(.032, [0, 1.595, .275], ng); for (const s of [-1, 1]) E(.075, [s * .185, 1.56, .01], 0x4a2e18, [.5, 1.7, .9], [0, 0, s * 10]); ojos(.07, 1.66, .15, .03); }
  return junta(L);
}
export function figura(a, sk = '') { // mira hacia +z; las piernas van sueltas para andar y sentarse
  if (BICHO[sk]) { a = BICHO[sk]; sk = ''; }
  const tr = sk === 'calzones' ? PIEL[a] : ROPA[sk] ?? TRAJE[a], K = a + sk, M = sk === 'oro' ? MAT.oro : MAT.pano, F = new T.Group(), c = new T.Mesh(H.fig[K] ||= busto(a, sk), M); F.rotation.order = 'YXZ';
  const pg = H.fig['p' + K] ||= junta([...(sk === 'preso' ? [-.2, -.34, -.48, -.62].map(y => aro(.092 + y * .02, y, .05, 0x17140f)) : sk === 'calzones' ? [pieza(new T.CylinderGeometry(.1, .1, .3, 14), { p: [0, -.12, 0], c: 0xf6dfe2 }), ...corazones(9, .1, -.24, .0), aro(.066, -.62, .1, 0x17140f)] : []), pieza(new T.CylinderGeometry(.085, .06, .76, 12), { p: [0, -.36, 0], c: sk === 'gallina' ? 0xe8a020 : a === 16 ? 0x1f3fa8 : tr }), pieza(new T.SphereGeometry(.075, 12, 8), { p: [0, a === 13 ? -.74 : -.76, a === 13 ? .1 : .045], s: a === 13 ? [1.5, .8, 2.9] : [.8, .5, 1.6], c: sk === 'gallina' ? 0xe8a020 : ZAPATO[a] ?? 0x0b0a0a }), ...(a === 14 ? [pieza(new T.SphereGeometry(.075, 12, 8), { p: [0, -.785, .045], s: [.86, .25, 1.7], c: 0xf4f4f0 })] : [])]);
  const p1 = new T.Mesh(pg, M), p2 = new T.Mesh(pg, M); p1.position.set(.09, .8, 0); p2.position.set(-.09, .8, 0); F.add(c, p1, p2);
  F.userData = { c, p1, p2, a: 0, s: sombra(.95, .95, 0, 0, .75, F), b: [] };
  if (a !== 6) { // brazos con hombro y codo: x > 0 primero
    const mano = a < 6 || a > 8 ? PIEL[a] : 0xf0ebe0, al = H.fig['al' + K] ||= junta([...(sk === 'preso' ? [-.1, -.2].map(y => aro(.068, y, .04, 0x17140f)) : sk === 'gallina' ? [-.06, -.14, -.22].map(y => pieza(new T.SphereGeometry(.09, 10, 8), { p: [0, y, -.03], s: [.7, 1, 1.2], c: 0xfffaf0 })) : []), pieza(new T.SphereGeometry(.076, 12, 8), { c: tr }), pieza(new T.CylinderGeometry(.066, .055, .29, 12), { p: [0, -.15, 0], c: tr })]);
    const am = H.fig['am' + K] ||= junta([...(sk === 'preso' ? [-.07, -.16].map(y => aro(.059, y, .035, 0x17140f)) : []), pieza(new T.CylinderGeometry(.056, .046, .27, 12), { p: [0, -.13, 0], c: tr }), pieza(new T.CylinderGeometry(.05, .05, .04, 12), { p: [0, -.25, 0], c: a === 11 ? 0xefe7d6 : a > 8 || sk === 'calzones' ? tr : a < 6 ? 0xefe7d6 : LATON }), pieza(new T.SphereGeometry(.05, 12, 8), { p: [0, -.32, 0], s: [1, 1.2, .5], c: mano }), ...[-1, 1].map(s => pieza(new T.SphereGeometry(.018, 8, 6), { p: [s * .045, -.3, .015], c: mano }))]);
    for (const s of [1, -1]) { const h = new T.Group(), q = new T.Mesh(am, M); h.position.set(s * .23, 1.35, 0); h.rotation.z = s * .16; q.position.y = -.29; q.rotation.x = -.25; h.add(new T.Mesh(al, M), q); c.add(h); F.userData.b.push([h, q]); }
  }
  if (a === 9) { // el bate, en la mano derecha del que mira
    const b = new T.Mesh(H.fig.bate ||= junta([pieza(new T.CylinderGeometry(.052, .02, .72, 14), { p: [0, -.32, .34], r: [90, 0, 0], c: 0xc08a50 }), pieza(new T.SphereGeometry(.052, 12, 8), { p: [0, -.32, .7], c: 0xc08a50 }), pieza(new T.SphereGeometry(.032, 10, 8), { p: [0, -.32, -.03], c: 0x85502a }), pieza(new T.CylinderGeometry(.027, .023, .16, 12), { p: [0, -.32, .06], r: [90, 0, 0], c: 0x3a1e0c })]), MAT.pano); F.userData.b[0][1].add(b);
    for (const [h] of F.userData.b) { h.position.y = 1.18; h.scale.set(.8, 1, .8); }
  }
  if (a === 16) { const m = new T.Mesh(new T.PlaneGeometry(.21, .16), MAT.num67 ||= new T.MeshStandardMaterial({ map: tx(lz(256, 192, q => { letra(q, '67', 128, 104, 176, '#b01018', 'Arial,sans-serif'); q.strokeStyle = '#b01018'; q.lineWidth = 12; q.strokeText('67', 128, 104); }), false), transparent: true, roughness: .8 })); m.position.set(0, 1.13, .232); m.rotation.x = -.06; c.add(m); }
  if (a > 9 && a !== 11 && a !== 16) for (const [h] of F.userData.b) h.scale.set(.75, 1, .75);
  if (a === 14) for (const [h] of F.userData.b) { h.position.y = 1.12; h.position.x *= 1.15; h.position.z = .3; }
  if (a === 11) { const m = new T.Mesh(H.fig.arma ||= arma(), MAT.pintura); m.position.set(0, -.3, .14); m.rotation.z = Math.PI; F.userData.b[1][1].add(m); }
  if (a === 7 || a === 8) { // la chapa con su número y la metralleta, guardada hasta que haga falta
    const n = a - 1, m = new T.MeshStandardMaterial({ map: tx(lz(128, 128, q => { q.fillStyle = '#b0884a'; q.fillRect(0, 0, 128, 128); q.strokeStyle = '#3a2810'; q.lineWidth = 6; q.strokeRect(9, 9, 110, 110); letra(q, n, 64, 70, 104, '#1a1008'); }), false), roughness: .4, metalness: .3 });
    for (const [w, x, y, z] of [[.13, 0, 1.835, .252], [.1, .13, 1.3, .188]]) { const p = new T.Mesh(new T.PlaneGeometry(w, w), m); p.position.set(x, y, z); c.add(p); }
    const A = H.fig.arma ||= arma();
    const g = F.userData.g = new T.Group(), f = F.userData.f = new T.Sprite(new T.SpriteMaterial({ map: H.brillo, color: 0xffc860, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); f.position.z = .48; g.add(new T.Mesh(A, MAT.pintura), f); g.position.set(.03, 1.1, .34); g.visible = false; c.add(g);
  }
  return F;
}
const arma = () => junta([pieza(new T.BoxGeometry(.05, .08, .3), { c: 0x1a1a1c }), pieza(new T.CylinderGeometry(.016, .016, .3, 10), { p: [0, .015, .28], r: [90, 0, 0], c: 0x26262a }), pieza(new T.CylinderGeometry(.09, .09, .05, 20), { p: [0, -.09, .06], r: [90, 0, 0], c: 0x1a1a1c }), pieza(new T.BoxGeometry(.04, .1, .24), { p: [0, -.05, -.24], r: [-14, 0, 0], c: 0x4a2412 }), pieza(new T.BoxGeometry(.035, .1, .04), { p: [0, -.08, .22], c: 0x4a2412 })]);
const VASO = [[0x4a1c0c, 'v'], [0x1c0e08, 't'], [0xf2ecdf, 'v'], [0x8e1230, 'c'], [0x3a1a0a, 't'], [0xff7ab8, 'v'], [0x54e07a, 'c'], [0xd8dce0, 'v'], [0x4f8a2c, 'v']]; // zarzaparrilla, café, leche, ponche, Assassino, 6-7, Ohio, sigma y Patapim
export function copa(i) { // el largo va en +z: cuadra con un antebrazo en horizontal
  const [c, t] = VASO[i], cr = 0xcfd6d6, L = [], y = (a, b, h, z, col) => L.push(pieza(new T.CylinderGeometry(a, b, h, 16), { p: [0, 0, z], r: [90, 0, 0], c: col }));
  if (t === 'v') { y(.036, .031, .1, .05, c); y(.038, .036, .025, .112, cr); } else if (t === 't') { y(.045, .032, .06, .03, 0xefe7d6); y(.04, .04, .004, .061, c); L.push(pieza(new T.TorusGeometry(.02, .006, 6, 12), { p: [.05, 0, .032], r: [90, 0, 0], c: 0xefe7d6 })); } else { y(.03, .032, .006, .003, cr); y(.005, .005, .07, .038, cr); y(.045, .014, .06, .1, c); y(.047, .045, .015, .137, cr); }
  const m = new T.Mesh(H.fig['copa' + i] ||= junta(L), MAT.vaso); m.position.set(0, -.325, .02); return m;
}
export function manos(a, sk = '') { // los brazos propios, vistos desde los ojos
  const g = new T.Group(); g.rotation.y = Math.PI; g.position.z = -.13; g.scale.setScalar(.82); if (BICHO[sk]) { a = BICHO[sk]; sk = ''; } const K = a + sk; H.fig['am' + K] || figura(a, sk).userData.s.material.dispose(); g.userData = { b: [1, -1].map(s => { const m = new T.Mesh(H.fig['am' + K], sk === 'oro' ? MAT.oro : MAT.pano); m.visible = false; g.add(m); return m; }) }; return g;
}
export function cartel() { const c = lz(512, 192, () => {}), t = tx(c, false), m = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, fog: false })); m.renderOrder = 9; m.userData = { c, t, k: '' }; return m; }
export function rotula(m, a, b, col, bub) {
  const k = [a, b, col, bub].join('|'), u = m.userData; if (u.k === k) return; u.k = k;
  const q = u.c.getContext('2d'), sans = '"Alegreya Sans",sans-serif'; q.shadowBlur = 0; q.clearRect(0, 0, 512, 192);
  if (bub) { q.font = `46px ${sans}`; const z = Math.min(46, 46 * 450 / q.measureText(bub).width), w = Math.min(500, q.measureText(bub).width * z / 46 + 50); q.fillStyle = HUESO; q.beginPath(); q.roundRect(256 - w / 2, 2, w, 64, 4); q.fill(); letra(q, bub, 256, 36, z, '#1b120b', sans); }
  q.shadowColor = '#000'; q.shadowBlur = 12; for (let i = 0; i < 2; i++) { q.save(); q.translate(256, 0); q.scale(Math.min(1, 26 / (a.length * 1.75)), 1); letra(q, a, 0, 106, 60); q.restore(); if (b) letra(q, b, 256, 158, 40, '#d6c497', sans); }
  if (col) { q.shadowBlur = 0; q.fillStyle = col; q.fillRect(206, 185, 100, 5); } u.t.needsUpdate = true;
}

export function construye(escena) {
  S = escena; materiales(); salon(); ruleta(MESAS.ru); blackjack(MESAS.bj); poker(MESAS.pk); coche(MESAS.cr);
  for (const k in cubos) { const m = malla(junta(cubos[k]), MAT[k]); m.matrixAutoUpdate = false; m.updateMatrix(); delete cubos[k]; }
  for (const k in MESAS) { const m = MESAS[k], f = m.emp = figura(k === 'cr' ? 11 : 6); f.position.set(m.x + m.crupier[0], 0, m.z + m.crupier[1]); f.rotation.y = k === 'cr' ? .9 : 0; S.add(f); }
  H.guardia = [8, 7].map((a, i) => { const f = figura(a); f.position.set(i ? 1.4 : -1.4, 0, 8.2); f.rotation.y = Math.PI; const n = f.userData.n = cartel(); rotula(n, String(a - 1), '', '', ''); n.scale.set(2.2, .825, 1); n.position.y = 2.12; n.material.opacity = 0; f.add(n); S.add(f); return f; });
  H.sahur = figura(9); H.sahur.scale.setScalar(1.12); H.sahur.visible = false; S.add(H.sahur);
  MAT.alma = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0, emissive: 0x8fa8c0, emissiveIntensity: .5 });
  H.barman = figura(6); H.barman.position.set(0, 0, -8); S.add(H.barman);
  const g = new T.BufferGeometry(), a = new Float32Array(480); for (let i = 0; i < 160; i++) { a[i * 3] = (azar() - .5) * 20; a[i * 3 + 1] = .5 + azar() * 3.6; a[i * 3 + 2] = (azar() - .5) * 16; }
  g.setAttribute('position', new T.BufferAttribute(a, 3)); H.polvo = new T.Points(g, new T.PointsMaterial({ map: H.brillo, color: 0xffcf94, size: .035, transparent: true, opacity: .4, depthWrite: false, blending: T.AdditiveBlending })); S.add(H.polvo);
}
