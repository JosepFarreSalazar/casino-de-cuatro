/* Pasear por el club en primera persona. No sabe de reglas ni de red: app.js le dice quién hay y en qué mesa está
   cada uno, y él avisa de por dónde camina este jugador y de cuándo quiere sentarse o levantarse. */
import * as T from './lib/three.module.min.js';
import { Reflector } from './lib/espejo.js';
import { HW, HD, MESAS, ESPEJO, ANEXO, MAT, H, V3, lz, tx, malla, figura, copa, manos, cartel, rotula, construye } from './salon.js';

const OJOS = 1.62, SENTADO = 1.3, calma = matchMedia('(prefers-reduced-motion:reduce)');
const BARRA = [[-2.1, -6.1], [-.7, -6.1], [.7, -6.1], [2.1, -6.1]]; // donde esperan los bots
const ESTORBOS = [...Object.values(MESAS).map(m => [m.x, m.z, m.w, m.d]), [0, -7.3, 3.6, .55], [-9.3, .9, .5, .5], [-9.3, -1.1, .5, .5], [-10.6, 0, .4, 1.2], [-1.4, 8.2, .1, .1], [1.4, 8.2, .1, .1], [4.7, -6.5, .25, .25], [9.4, 6.8, .55, .7], [3.9, 8, .25, .25], [-9.5, -5.7, .25, .25], [9.5, -6, .25, .25]];
const FAUNA = { cappuccina: [4.7, -6.5, 10], tralalero: [9.4, 6.8, 14], patapim: [3.9, 8, 13], bananini: [-9.5, -5.7, 12], lirili: [9.5, -6, 15], bobrito: null }, bichos = {}; // bobrito es el crupier de La fuga
const rumbo = (x, z, a, b) => Math.atan2(x - a, z - b), giro = a => Math.atan2(Math.sin(a), Math.cos(a)); // hacia dónde mirar, y vuelta más corta
const suave = (k, dt) => 1 - Math.exp(-k * dt);

let R, S, cam, lienzo, visible = false, listo = false, reloj = 0, ultimo = 0, calidad = 1, lento = 0, penas = 0, cerca = null, enviado = '', tEnvio = 0;
const yo = { x: 0, z: 3.9, g: 0, p: -.04, vx: 0, vz: 0, y: OJOS, cg: 0, cp: -.04, silla: '', paso: 0, ruta: null, atasco: 0 };
const gente = new Map(), remotos = new Map(), aros = {}, letreros = {};
let datos = { P: [], abiertas: [], cita: '', yo: null };

function monta(el) {
  lienzo = el; R = new T.WebGLRenderer({ canvas: el, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.4;
  S = new T.Scene(); S.background = new T.Color(0x0a0605); S.fog = new T.Fog(0x140b07, 9, 27); cam = new T.PerspectiveCamera(72, 1, .05, 40); cam.rotation.order = 'YXZ';
  // reflejos del latón y el charol: un cuarto imaginario con lámparas
  const e = new T.Scene(), placa = (c, i, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
  e.background = new T.Color(0x1a0f09); placa(0xffc98a, 9, 3, 1, [0, 6, .1]); placa(0xffb060, 5, 1.5, 3, [7, 1, 2]); placa(0xffb060, 4, 1.5, 3, [-7, 1, -3]); placa(0xffd9a8, 2.2, 7, .7, [0, 3, 7]); placa(0x88a0c0, 1, 5, 2, [0, .6, 8]);
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(e, .03).texture; S.environmentIntensity = .55; pm.dispose();
  S.add(new T.HemisphereLight(0xffdcb4, 0x2a1408, 1.05));
  const luz = (c, i, d, x, y, z) => { const p = new T.PointLight(c, i, d, 1.7); p.position.set(x, y, z); S.add(p); return p; };
  for (const k in MESAS) { const m = MESAS[k]; k === 'cr' ? luz(0xffc98c, 24, 8, m.x, 3.3, m.z + 2.6) : luz(0xffc98c, 15, 7.5, m.x, 2.15, m.z); }
  luz(0xffc07a, 24, 13, 0, 2.7, 0); H.llama = luz(0xff8a3c, 10, 6, -HW + 1.3, .8, 0); luz(0xffb060, 9, 6, 0, 2.6, -6.6); H.puerta = luz(0xffc488, 12, 7, 0, 3, 5.4); H.foco = luz(0xffb070, 26, 9, ANEXO.foco[0] + 2.2, 3.3, ANEXO.foco[1]);
  construye(S);
  const aro = tx(lz(256, 256, q => { q.strokeStyle = '#fff'; for (const [r, w] of [[110, 7], [94, 2]]) { q.lineWidth = w; q.beginPath(); q.arc(128, 128, r, 0, 7); q.stroke(); } }), false);
  for (const k in MESAS) {
    const m = MESAS[k], c = letreros[k] = cartel(); c.position.set(m.x, 2.05, m.z); S.add(c);
    const a = aros[k] = malla(new T.PlaneGeometry(.9, .9), new T.MeshBasicMaterial({ map: aro, color: 0xd8b878, transparent: true, depthWrite: false }), [m.x, .02, m.z + m.llega], [-90, 0, 0]); a.renderOrder = 2;
  }
  for (const k in FAUNA) { const q = FAUNA[k]; if (!q) { bichos[k] = MESAS.cr.emp; continue; } const f = bichos[k] = figura(q[2]); f.position.set(q[0], 0, q[1]); f.rotation.y = Math.atan2(-q[0], -q[1]); f.userData.g0 = f.rotation.y; S.add(f); }
  H.aro = malla(new T.TorusGeometry(.85, .06, 10, 40), new T.MeshBasicMaterial({ color: 0xffc040 }), [0, 1.15, 0]); H.aro.visible = false; dibujos(); S.add(cam); H.dice = cartel(); S.add(H.dice); for (const [k, t, x, y, z] of [['bar', 'La barra', 0, 3.05, -7.6], ['espejo', 'Espejo', HW - .4, 3.1, ESPEJO.z], ['circo', 'Payaso 67', -HW + .5, 3.2, 4.9]]) { const c = SITIOS[k].c = cartel(); c.position.set(x, y, z); rotula(c, t, '', '', ''); S.add(c); }
  const es = H.espejo = new Reflector(new T.PlaneGeometry(1.5, 2.5), { textureWidth: 512, textureHeight: 1024, color: 0xb4b0a8, multisample: 2 }); es.position.set(HW - .165, 1.5, ESPEJO.z); es.rotation.y = -Math.PI / 2; S.add(es);
  const pinta = es.onBeforeRender; es.onBeforeRender = (...q) => { if (H.yo) H.yo.visible = true; if (H.mano) H.mano.visible = false; pinta.apply(es, q); if (H.yo) H.yo.visible = yo.fuera > .3; if (H.mano) H.mano.visible = !(yo.fuera > .3); }; // uno solo se ve en el espejo
  controles(); addEventListener('resize', mide); mide();
  el.addEventListener('webglcontextlost', () => { listo = false; API.alFallar(); }); // sigue en modo plano
  if (document.fonts) document.fonts.ready.then(() => { for (const c of [...Object.values(letreros), ...[...gente.values()].map(o => o.c)]) c.userData.k = ''; });
  R.compile(S, cam); listo = true;
}
function mide() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8) * calidad); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 74 : 58; cam.updateProjectionMatrix(); }

/* ---------- mandos: pulgar izquierdo anda, el resto de la pantalla mira, un toque va a la mesa ---------- */
const palo = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, mira = { id: null, x: 0, y: 0 }, tecla = {};
const eje = (a, b) => (tecla[a[0]] || tecla[a[1]] ? 1 : 0) - (tecla[b[0]] || tecla[b[1]] ? 1 : 0);
function controles() {
  const el = lienzo, j = document.getElementById('palo'), dedos = new Map();
  el.addEventListener('pointerdown', e => {
    if (!visible) return; try { el.setPointerCapture(e.pointerId); } catch {}
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), d: 0 });
    if (e.pointerType !== 'mouse' && palo.id === null && e.clientX < innerWidth * .45) { palo.id = e.pointerId; palo.x = e.clientX; palo.y = e.clientY; palo.dx = palo.dy = 0; }
    else if (mira.id === null) { mira.id = e.pointerId; mira.x = e.clientX; mira.y = e.clientY; }
  });
  el.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId); if (d) d.d = Math.max(d.d, Math.hypot(e.clientX - d.x, e.clientY - d.y));
    if (e.pointerId === palo.id) {
      const M = 52, x = e.clientX - palo.x, y = e.clientY - palo.y, l = Math.hypot(x, y), f = l > M ? M / l : 1; palo.dx = x * f / M; palo.dy = y * f / M;
      if (l > 8) { j.hidden = false; j.style.translate = `${palo.x}px ${palo.y}px`; j.firstElementChild.style.translate = `${x * f}px ${y * f}px`; }
    } else if (e.pointerId === mira.id) { const k = e.pointerType === 'mouse' ? .0032 : .0062; yo.g -= (e.clientX - mira.x) * k; yo.p = Math.max(-1, Math.min(.8, yo.p - (e.clientY - mira.y) * k)); mira.x = e.clientX; mira.y = e.clientY; }
  });
  const fin = e => {
    const d = dedos.get(e.pointerId); dedos.delete(e.pointerId);
    if (e.pointerId === palo.id) { palo.id = null; palo.dx = palo.dy = 0; j.hidden = true; } if (e.pointerId === mira.id) mira.id = null;
    if (e.type === 'pointerup' && d && d.d < 10 && performance.now() - d.t < 350) toca(e.clientX, e.clientY);
  };
  el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
  addEventListener('keydown', e => { if (!visible || e.target.tagName === 'INPUT' || document.querySelector('dialog[open]')) return; tecla[e.code] = 1; if (e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'KeyE' && cerca && !yo.silla) API.alSentar(cerca); });
  addEventListener('keyup', e => { tecla[e.code] = 0; }); addEventListener('blur', () => { for (const k in tecla) tecla[k] = 0; });
}
const rayo = new T.Raycaster(), hueco = new T.Box3(), dado = V3(0, 0, 0);
function toca(x, y) {
  rayo.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); let b = null, bd = 99;
  for (const k in MESAS) { const m = MESAS[k]; hueco.min.set(m.x - m.w, 0, m.z - m.d); hueco.max.set(m.x + m.w, 2.3, m.z + m.d + .4); if (!rayo.ray.intersectBox(hueco, dado)) continue; const d = dado.distanceTo(cam.position); if (d < bd) { bd = d; b = k; } }
  if (b && !yo.silla) API.alTocar(b);
}

/* ---------- gestos: los ven todos; app.js los manda por la red ---------- */
const SITIOS = { bar: { p: [[0, -6.1]], g: 0 }, espejo: { p: [[0, .1], [8.9, .1], [9.2, ESPEJO.z]], g: -Math.PI / 2 }, circo: { p: [[0, 5.6], [-9.6, 5.1], [-14.3, 5]], g: Math.PI / 2 } };
const DURA = { empuja: .65, toca: .95, sombrero: 2, saluda: 2.2, seis: 3, baila: 4, bebe0: 9, bebe1: 9, bebe2: 9, bebe3: 9, bebe4: 9, bebe5: 9, bebe6: 9, bebe7: 9, bebe8: 9, mewing: 3.4, npc: 4.6, aura: 4.8, crash: 3.6, duelo: 5.6, cae: 2.7, piel: .8, tiempo: 1.4, golpe: .7, pedo: 2.4, llora: 3.6, beso: 2.4, muerto: 4, risa: 3.2, gallina: 4, mangas: 2.2, billetes: 4, bofeton: 1 }, A_OTRO = ['empuja', 'toca', 'bofeton', 'duelo'], SUAVE = ['toca', 'duelo'], SINVER = ['golpe', 'cae', 'piel', 'tiempo'], gestos = new Map(), ultimoToque = new Map();
const VALE = ['Vale, dime.', 'Una zarzaparrilla, bien fría.', 'Café solo. Como la noche.', 'Leche. Aquí no juzgamos a nadie.', 'Ponche de la casa. No preguntes.', 'Capuchino Assassino. Vas a correr.', 'Chupito 6-7. Te va a dar el tic.', 'Agua del grifo de Ohio. Suerte.', 'Batido sigma. Ojo con la lámpara.', 'Zumo Patapim. Encoge un poquito.'];
const pulso = (t, a, b, c, d) => tramo(t, a, b) * (1 - tramo(t, c, d)), sorbo = t => pulso(t, 1.2, 1.8, 2.8, 3.4) + pulso(t, 5.2, 5.8, 7, 7.6);
/* cosas que saltan: nubes, lágrimas, corazones y billetes */
const chispas = [], TIPO = {}; const azar = n => (Math.random() - .5) * n;
function dibujos() {
  const sp = (map, color, o = 1) => new T.SpriteMaterial({ map, color, transparent: true, opacity: o, depthWrite: false });
  const cor = tx(lz(64, 64, q => { q.fillStyle = '#d81e34'; q.beginPath(); q.moveTo(32, 58); q.bezierCurveTo(-14, 26, 12, -4, 32, 18); q.bezierCurveTo(52, -4, 78, 26, 32, 58); q.fill(); }), false);
  const bil = tx(lz(128, 64, q => { q.fillStyle = '#b9c79a'; q.fillRect(0, 0, 128, 64); q.strokeStyle = '#38543a'; q.lineWidth = 5; q.strokeRect(6, 6, 116, 52); q.fillStyle = '#38543a'; q.beginPath(); q.arc(64, 32, 15, 0, 7); q.fill(); }), false);
  TIPO.aura = { m: sp(H.brillo, 0xffc040, .8), s: .3, v: 1.1, g: -.6, crece: .3 }; TIPO.humo = { m: sp(H.brillo, 0xff4a20, .8), s: .24, v: .9, g: -.8, crece: .7 };
  [0xe8303a, 0xf2b416, 0x7a40d8].forEach((c, i) => { TIPO['confeti' + i] = { m: new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }), plano: new T.PlaneGeometry(.06, .035), v: 2.6, g: 1.4 }; });
  TIPO.nube = { m: sp(H.brillo, 0x8fae3a, .75), s: .38, v: 1.7, g: -.25, crece: .6 }; TIPO.lagrima = { m: sp(H.brillo, 0x4aa8ff), s: .13, v: .9, g: 4 }; TIPO.corazon = { m: sp(cor, 0xffffff), s: .15, v: 1.8, g: -.15, crece: .12 }; TIPO.billete = { m: new T.MeshBasicMaterial({ map: bil, side: T.DoubleSide, color: 0xc8b898 }), plano: new T.PlaneGeometry(.2, .1), v: 3, g: 1.1 };
}
function suelta(f, tipo, x, y, z, vx, vy, vz) { // en ejes de la figura: z es hacia delante
  if (chispas.length > 90) return; const k = TIPO[tipo], m = k.plano ? new T.Mesh(k.plano, k.m) : new T.Sprite(k.m), g = f.rotation.y, c = Math.cos(g), s = Math.sin(g); m.position.set(f.position.x + x * c + z * s, f.position.y + y, f.position.z + z * c - x * s);
  if (k.plano) m.rotation.set(azar(6), azar(6), azar(6)); else m.scale.setScalar(k.s); S.add(m); chispas.push({ m, k, t: 0, x: vx * c + vz * s, y: vy, z: vz * c - vx * s, r: azar(9) });
}
function vuelan(dt) { for (let i = chispas.length; i--;) { const p = chispas[i], { m, k } = p; p.t += dt; if (p.t > k.v || m.position.y < .02) { S.remove(m); chispas.splice(i, 1); continue; } p.y -= k.g * dt; if (k.plano) { p.x *= 1 - 1.5 * dt; p.z *= 1 - 1.5 * dt; p.y = Math.max(-.7, p.y); m.rotation.x += p.r * dt; m.rotation.z += p.r * .6 * dt; } m.position.x += p.x * dt; m.position.y += p.y * dt; m.position.z += p.z * dt; if (k.crece) m.scale.addScalar(k.crece * dt); } }
const teatro = k => k && !A_OTRO.includes(k) && !SINVER.includes(k) && !k.startsWith('bebe'); // gestos que uno quiere verse hacer
function haceGesto(id, k) { gestos.set(id, { k, t: reloj }); }
function gesto(id) { const g = gestos.get(id); if (!g) return null; const t = reloj - g.t; if (t > DURA[g.k]) { gestos.delete(id); return null; } return { k: g.k, t }; }
function brazos(f, id, paso, v, dt) { // b[1] es la mano derecha
  f.rotation.x = 0; f.scale.setScalar(1);
  const u = f.userData, [[h0, q0], [h1, q1]] = u.b, g = gesto(id), s = Math.sin(paso) * .5 * v, k = g && g.k, t = g ? g.t : 0;
  u.c.rotation.y = 0; h0.rotation.set(s - .5 * u.a, 0, .16); h1.rotation.set(-s - .5 * u.a, 0, -.16); q0.rotation.set(-.45 - .5 * u.a, 0, 0); q1.rotation.set(-.45 - .5 * u.a, 0, 0);
  const vaso = k && k.startsWith('bebe') ? +k[4] : -1; if (u.v !== vaso) { if (u.copa) q1.remove(u.copa); u.copa = null; if (vaso >= 0) q1.add(u.copa = copa(vaso)); u.v = vaso; } if (!g) return;
  const m = (r, x, e) => { r.rotation.x += (x - r.rotation.x) * e; };
  if (k === 'empuja') { const e = pulso(t, 0, .12, .3, .6); for (const h of [h0, h1]) m(h, -1.5, e); for (const q of [q0, q1]) m(q, -.05, e); u.c.rotation.x += .22 * e; }
  else if (k === 'toca') { const e = pulso(t, 0, .2, .65, .9); m(h1, -1.4 + Math.sin(t * 22) * .1, e); m(q1, -.1, e); }
  else if (k === 'sombrero') { const e = pulso(t, 0, .4, 1.4, 1.9); m(h1, -1.75, e); m(q1, -1.3, e); q1.rotation.z = -.5 * e; u.c.rotation.x += .2 * pulso(t, .5, .8, 1.1, 1.4); }
  else if (k === 'saluda') { const e = pulso(t, 0, .35, 1.8, 2.2); h1.rotation.z = -.16 - 1.9 * e; q1.rotation.x *= 1 - e; q1.rotation.z = (-.6 + Math.sin(t * 11) * .4) * e; }
  else if (k === 'seis') { const e = pulso(t, 0, .3, 2.6, 3); seisSiete(f, e, t); }
  else if (k === 'baila') { const e = pulso(t, 0, .3, 3.6, 4), o = Math.sin(t * 8); u.c.rotation.z += o * .13 * e; f.position.y += Math.abs(o) * .06 * e; m(h0, -1.2 - o * .8, e); m(h1, -1.2 + o * .8, e); m(q0, -1.1, e); m(q1, -1.1, e); }
  else if (k === 'pedo') { const e = pulso(t, 0, .4, 1.5, 2.2); u.c.rotation.x += .4 * e; u.c.rotation.z += .16 * e; u.p1.rotation.x -= .5 * pulso(t, .3, .6, 1.2, 1.6); m(h1, -.9, e); m(q1, -1.6, e); if (t > .7 && t < 1.4 && Math.random() < dt * 26) suelta(f, 'nube', azar(.15), .85, -.25, azar(.5), .15, -.7 - Math.random() * .4); }
  else if (k === 'llora') { const e = pulso(t, 0, .4, 3, 3.6); for (const h of [h0, h1]) m(h, -1.75, e); for (const q of [q0, q1]) m(q, -1.15, e); u.c.rotation.x += (.18 + Math.sin(t * 20) * .035) * e; if (t > .3 && t < 3.1 && Math.random() < dt * 40) { const s = Math.random() < .5 ? 1 : -1; suelta(f, 'lagrima', s * .1, 1.66, .26, s * (.25 + Math.random() * .35), .9, .45); } }
  else if (k === 'beso') { const e = pulso(t, 0, .3, 1.7, 2.3), o = tramo(t, .7, .95); m(h1, -1.35, e); m(q1, -1.75 + 1.65 * o, e); u.c.rotation.x += .12 * pulso(t, .6, .8, 1, 1.4); if (t > .8 && t < 1.7 && Math.random() < dt * 12) suelta(f, 'corazon', azar(.12), 1.55, .5, azar(.4), .25, 1.3 + Math.random() * .5); }
  else if (k === 'muerto') { const e = pulso(t, .3, .75, 3.3, 3.9); f.rotation.x = -1.5 * e; f.position.y += .17 * e; m(h0, -.2, e); m(h1, -.2, e); h0.rotation.z += .9 * e; h1.rotation.z -= .9 * e; if (t < .5) m(h1, -1.5, pulso(t, 0, .1, .3, .5)); }
  else if (k === 'risa') { const e = pulso(t, 0, .3, 2.7, 3.2); m(h1, -1.45, e); m(q1, -.05, e); m(h0, -.45, e); m(q0, -1.6, e); q0.rotation.y = -.6 * e; u.c.rotation.x += (-.12 + Math.sin(t * 19) * .07) * e; }
  else if (k === 'gallina') { const e = pulso(t, 0, .3, 3.6, 4), o = Math.sin(t * 13); h0.rotation.z += (.75 + o * .4) * e; h1.rotation.z -= (.75 + o * .4) * e; m(q0, -2.3, e); m(q1, -2.3, e); u.c.rotation.x += (.18 + Math.sin(t * 6.5) * .16) * e; f.position.y += Math.abs(Math.sin(t * 6.5)) * .07 * e; }
  else if (k === 'mangas') { const e = pulso(t, 0, .22, 1.7, 2.2), o = tramo(t, .35, .5); m(h1, -1.15, e); m(q1, -.5 - 1.5 * o, e); m(h0, -1.05, e); h0.rotation.z -= .75 * e; m(q0, -.75, e); u.c.rotation.x += .1 * pulso(t, .35, .5, .7, .9); }
  else if (k === 'billetes') { const e = pulso(t, 0, .3, 3.6, 4), o = Math.sin(t * 12); m(h0, -1.3, e); m(h1, -1.3, e); m(q0, -1 + o * .5, e); m(q1, -1 - o * .5, e); if (t > .3 && t < 3.5 && Math.random() < dt * 24) suelta(f, 'billete', azar(.4), 1.6, .5, azar(1.6), 1.9 + Math.random(), .8 + Math.random() * 1.4); }
  else if (k === 'cae') { const e = pulso(t, 0, .32, 1.8, 2.6), o = Math.sin(t * 22) * pulso(t, 0, .1, .5, 1); f.rotation.x = -1.5 * e; f.position.y += .17 * e + Math.sin(Math.min(1, t / .32) * Math.PI) * .25; m(h0, -2.2 + o, e); m(h1, -2.2 - o, e); h0.rotation.z += .7 * e; h1.rotation.z -= .7 * e; u.p1.rotation.x = -.9 * pulso(t, 0, .2, .5, 1) + o * .4; u.p2.rotation.x = -.6 * pulso(t, 0, .2, .5, 1) - o * .4; if (t > .4 && t < 1.8 && Math.random() < dt * 12) suelta(f, 'aura', azar(.6), .45, -1.6 + azar(.4), 0, .4, 0); } // patas arriba y viendo estrellas
  else if (k === 'piel') { const e = pulso(t, 0, .2, .5, .8); m(h1, .9, e); m(q1, -.1, e); u.c.rotation.x += .2 * e; }
  else if (k === 'tiempo') { const e = pulso(t, 0, .25, 1, 1.4); h0.rotation.z += 2.3 * e; h1.rotation.z -= 2.3 * e; if (Math.random() < dt * 30) suelta(f, 'aura', azar(1), 1 + azar(1), azar(1), 0, .3, 0); }
  else if (k === 'mewing') { const e = pulso(t, 0, .35, 2.8, 3.3), o = tramo(t, 1, 1.7); u.c.rotation.y = -.55 * e; m(h1, -1.5, e); m(q1, -1.75, e); h1.rotation.z += (.35 - .5 * o) * e; q1.rotation.z = (.45 - .6 * o) * e; u.c.rotation.x -= .08 * e; } // chitón y mandíbula
  else if (k === 'npc') { const e = pulso(t, 0, .2, 4.2, 4.6), o = Math.floor(t * 3) % 4; u.c.rotation.y = [0, .5, 0, -.5][o] * e; m(h0, [0, -1.5, 0, 0][o], e); m(q0, [-1.5, -.05, -1.5, -1.5][o], e); m(h1, [0, 0, 0, -1.5][o], e); m(q1, [-1.5, -1.5, -1.5, -.05][o], e); }
  else if (k === 'aura' || k === 'duelo') { const fin = DURA[k], e = pulso(t, 0, .4, fin - .5, fin), o = t * 5, r = Math.floor(t / 1.2) % 2; m(h0, r ? -1.1 + Math.sin(o) * .35 : -1.5, e); m(h1, r ? -1.1 - Math.sin(o) * .35 : -.5, e); m(q0, r ? -1.3 + Math.cos(o) * .3 : -.1, e); m(q1, r ? -1.3 - Math.cos(o) * .3 : -1.7, e); if (!r) h0.rotation.y = Math.sin(o * .6) * .9 * e; u.c.rotation.z += Math.sin(o * .5) * .1 * e; if (Math.random() < dt * 16) suelta(f, 'aura', azar(.9), .2 + Math.random() * 1.2, azar(.6), 0, .7, 0); }
  else if (k === 'crash') { const e = pulso(t, 0, .25, 3.1, 3.6), o = Math.sin(t * 24); m(h0, -2.3 + o * .6, e); m(h1, -2.3 - o * .6, e); m(q0, -.7, e); m(q1, -.7, e); u.p1.rotation.x += o * .8 * e; u.p2.rotation.x -= o * .8 * e; u.c.rotation.x += .2 * e; f.position.y += Math.abs(o) * .09 * e; if (Math.random() < dt * 20) suelta(f, 'humo', azar(.3), 1.85, 0, azar(.5), .6, azar(.4)); }
  else if (k === 'bofeton') { const e = pulso(t, 0, .15, .65, .95), o = tramo(t, .2, .42); m(h1, -1.45, e); m(q1, -.1, e); h1.rotation.y = (-1.1 + 2 * o) * e; u.c.rotation.y = (-.35 + .7 * o) * e; }
  else if (k === 'golpe') { const e = pulso(t, 0, .1, .25, .7); u.c.rotation.x -= .32 * e; m(h0, -.9, e); m(h1, -.9, e); }
  else if (vaso >= 0) { const e = pulso(t, 0, .4, 8.4, 9), b = sorbo(t); m(h1, -.3 - 1.05 * b, e); m(q1, -1.35 - .3 * b, e); u.copa.visible = t > .25; if (vaso > 6) f.scale.setScalar(1 + (vaso === 8 ? -.5 : .6) * pulso(t, 2.6, 3.2, 8.2, 8.9)); }
}
function misManos(p) { // en primera persona
  if (!p) return; const a = p.a + (p.sk || ''); if (!H.mano || H.mano.userData.a !== a) { if (H.mano) cam.remove(H.mano); H.mano = manos(p.a, p.sk); H.mano.userData.a = a; cam.add(H.mano); }
  if (!H.yo || H.yo.userData.av !== a) { if (H.yo) { S.remove(H.yo); H.yo.userData.s.material.dispose(); } H.yo = figura(p.a, p.sk); H.yo.userData.av = a; H.yo.visible = false; S.add(H.yo); }
  const [i, d] = H.mano.userData.b, u = H.mano.userData, g = gesto(datos.yo), k = g && g.k, t = g ? g.t : 0, vaso = k && k.startsWith('bebe') ? +k[4] : -1;
  if (u.v !== vaso) { if (u.copa) d.remove(u.copa); u.copa = null; if (vaso >= 0) d.add(u.copa = copa(vaso)); u.v = vaso; } i.visible = k === 'empuja'; d.visible = k === 'empuja' || k === 'toca' || k === 'bofeton' || vaso >= 0;
  if (k === 'empuja') { const e = pulso(t, 0, .12, .3, .6); for (const [m, s] of [[i, 1], [d, -1]]) { m.position.set(s * .15, -.42 + .2 * e, .05 + .3 * e); m.rotation.set(-1.5, 0, 0); } }
  else if (k === 'toca') { const e = pulso(t, 0, .2, .65, .9); d.position.set(-.13, -.42 + .22 * e + Math.sin(t * 22) * .015, .05 + .32 * e); d.rotation.set(-1.45, 0, 0); }
  else if (k === 'bofeton') { const e = pulso(t, 0, .15, .65, .95), o = tramo(t, .2, .42); d.position.set(-.42 + .7 * o, -.42 + .26 * e, .1 + .22 * e); d.rotation.set(-1.45, 0, -.7 + 1.2 * o); }
  else if (vaso >= 0) { const e = pulso(t, 0, .4, 8.4, 9), b = sorbo(t); d.position.set(-.17 + .12 * b, -.62 + .34 * e + .1 * b, .16 - .06 * b); d.rotation.set(-1.45 - .5 * b, 0, 0); }
}
const unidad = (x, z) => { const d = Math.hypot(x, z); return d > .01 ? [x / d, z / d] : [0, 1]; };
function recibe(de, k, a, dx, dz) { // de hace k a la persona a. El empujón solo me mueve a mí o a los bots: cada móvil manda en su sitio
  if (k === 'piel') ponPiel(de, +dx || 0, +dz || 0);
  if (de !== datos.yo) { if (k === 'cae') quitaPiel(+dx || 0, +dz || 0, de); if (k === 'tiempo' && reloj - (yo.hielo ?? -99) > 40 && !yo.silla) { yo.hielo = reloj + 5; yo.ruta = null; API.alHielo(de); } const r = gente.get(de); if (k === 'bebe5' && r && Math.hypot(r.x - yo.x, r.z - yo.z) < 5) yo.luego = ['seis', reloj + 4.2]; }
  haceGesto(de, k); if (de !== datos.yo) { const r = gente.get(de), d = r ? Math.hypot(r.x - yo.x, r.z - yo.z) : 99; if (d < 9) API.alOir(k, de, d); } if (!A_OTRO.includes(k) || !a) return; if (reloj - (ultimoToque.get(de) ?? -9) < .5) return; ultimoToque.set(de, reloj);
  const P = datos.P.find(p => p.id === a), o = gente.get(a); if (!P) return; [dx, dz] = unidad(+dx || 0, +dz || 0);
  if (a === datos.yo) { const r = gente.get(de); if (!r || Math.hypot(r.x - yo.x, r.z - yo.z) > 3.5) return; if (!SUAVE.includes(k)) { tumba(dx, dz, k === 'empuja'); } API.alRecibir(de, k); return; }
  if (k === 'toca') haceGesto(a, 'risa');
  if (!SUAVE.includes(k)) { haceGesto(a, k === 'empuja' && !P.t && !(P.b && datos.cita) ? 'cae' : 'golpe'); if (o && P.b && !datos.cita) { const z = k === 'empuja' ? 9 : 3; o.ex = dx * z; o.ez = dz * z; if (de === datos.yo) o.venga = reloj + (k === 'empuja' ? 3 : 1.2); } } if (P.b) API.alBot(a, k);
}
function tumba(dx, dz, cae) { const z = cae ? 9 : 3; yo.tumbo = reloj; if (!yo.silla) { yo.ex = dx * z; yo.ez = dz * z; yo.ruta = null; } haceGesto(datos.yo, cae && !yo.silla ? 'cae' : 'golpe'); }
const quieto = () => { const g = gesto(datos.yo); return reloj < (yo.hielo ?? 0) || (g && g.k === 'cae' && g.t < 2.1) || (carr && reloj < carr.t0); };
/* pieles de plátano: las ve todo el mundo y quien pisa una, al suelo */
const pieles = [];
function ponPiel(de, x, z) {
  if (pieles.length > 11) S.remove(pieles.shift().m); H.piel ||= new T.MeshStandardMaterial({ color: 0xf4cc28, roughness: .5, emissive: 0x4a3800 });
  const m = new T.Group(), p = { x: Math.max(ANEXO.x0, Math.min(HW, x)), z: Math.max(-HD, Math.min(HD, z)), de, t: reloj, m }; for (let i = 0; i < 4; i++) { const h = new T.Mesh(H.tira ||= new T.SphereGeometry(.13, 10, 6), H.piel); h.scale.set(1.35, .16, .42); h.rotation.y = i * 1.57 + .4; h.position.set(Math.cos(i * 1.57 + .4) * .13, .025, -Math.sin(i * 1.57 + .4) * .13); m.add(h); } const c = new T.Mesh(H.tira, H.piel); c.scale.set(.35, .6, .35); c.position.y = .06; m.add(c); m.position.set(p.x, .01, p.z); S.add(m); pieles.push(p);
}
function quitaPiel(x, z, quien) { const i = pieles.findIndex(p => Math.hypot(p.x - x, p.z - z) < .3); if (i < 0) return; const [p] = pieles.splice(i, 1); S.remove(p.m); if (p.de === datos.yo && quien !== datos.yo) API.alCazar(quien); }
function pisa() {
  for (const p of [...pieles]) {
    if (reloj - p.t > 120) { S.remove(p.m); pieles.splice(pieles.indexOf(p), 1); continue; }
    if (!yo.silla && !quieto() && reloj - p.t > (p.de === datos.yo ? 2.5 : .3) && Math.hypot(p.x - yo.x, p.z - yo.z) < .42) { const v = Math.hypot(yo.vx, yo.vz) > .3 ? unidad(yo.vx, yo.vz) : unidad(-Math.sin(yo.g), -Math.cos(yo.g)), mio = p.de; quitaPiel(p.x, p.z, datos.yo); tumba(...v, true); API.alGesto(['cae', '', p.x, p.z]); API.alResbalar(mio); continue; }
    for (const q of datos.P) { const o = q.b && !datos.cita && gente.get(q.id); if (o && Math.hypot(p.x - o.x, p.z - o.z) < .42) { quitaPiel(p.x, p.z, q.id); haceGesto(q.id, 'cae'); o.ex = Math.sin(o.g) * -5; o.ez = Math.cos(o.g) * -5; if (o.venga) o.venga = reloj + 3; break; } }
  }
}
/* carrera contra Tralalero y búsqueda del sombrero de Patapim */
let carr = null, busca = null;
const ANILLOS = [[8, .1], [0, -4.8], [-7.8, 0], [0, 5.4]], CAMINO = [[.5, .1], [8, .1], [.5, .1], [0, -4.8], [-.4, 0], [-7.8, 0], [-.4, 0], [0, 5.4]], ESCONDITES = [[-9.9, -3.2], [9.9, -4.4], [9.9, 1.9], [-9.9, 7.8], [-4.3, 8.1], [-12.2, 8.2], [-12.2, 1.8], [9.9, 4.6], [-9.9, 2.4], [-4.6, -6]];
function sombrero() { const g = new T.Group(), v = new T.MeshStandardMaterial({ color: 0x2f7a34, roughness: .7, emissive: 0x0c2a0e }); for (const [r1, r2, h, y] of [[.3, .3, .025, 0], [.15, .18, .22, .11]]) { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 22), v); m.position.y = y; g.add(m); } const c = new T.Mesh(new T.CylinderGeometry(.183, .186, .05, 22), new T.MeshStandardMaterial({ color: 0xf0c040 })); c.position.y = .05; g.add(c); return g; }
function finCarrera(r) { const f = bichos.tralalero; carr = null; H.aro.visible = false; f.position.set(FAUNA.tralalero[0], 0, FAUNA.tralalero[1]); f.rotation.y = f.userData.g0; API.alJuego('carrera', r); }
function juegos(dt) {
  if (carr) {
    const f = bichos.tralalero, c = carr, n = Math.ceil(c.t0 - reloj); if (yo.silla || yo.x < -HW || reloj > c.t0 + 60) return finCarrera('nada');
    if (n > 0) { if (n !== c.n) { c.n = n; API.alJuego('cuenta', n); } } else {
      if (c.n) { c.n = 0; API.alJuego('cuenta', 0); } const [x, z] = CAMINO[c.j], dx = x - f.position.x, dz = z - f.position.z, d = Math.hypot(dx, dz), v = 2.6 * dt; if (d < v + .02) { if (++c.j >= CAMINO.length) return finCarrera('pierde'); } else { f.position.x += dx / d * v; f.position.z += dz / d * v; f.rotation.y += giro(Math.atan2(dx, dz) - f.rotation.y) * suave(10, dt); }
      const [ax, az] = ANILLOS[c.i]; if (Math.hypot(ax - yo.x, az - yo.z) < 1.1) { if (++c.i >= ANILLOS.length) return finCarrera(reloj < (yo.cafe ?? 0) ? 'dopado' : 'gana'); API.alJuego('anillo', c.i); }
    }
    pose(f, false, reloj * 14, n > 0 ? 0 : 1, dt); const [ax, az] = ANILLOS[c.i]; H.aro.visible = true; H.aro.position.set(ax, 1.15, az); H.aro.rotation.y = reloj * 2;
  }
  if (busca) { const b = busca, d = Math.hypot(b.x - yo.x, b.z - yo.z), n = d < 2.4 ? 3 : d < 5 ? 2 : d < 9 ? 1 : 0; b.m.position.y = .06 + Math.abs(Math.sin(reloj * 3)) * .05; b.m.rotation.y += dt; if (d < .95 || yo.silla || reloj > b.fin) { busca = null; S.remove(b.m); const ok = d < .95; if (ok) { b.m.position.set(0, 1.96, 0); b.m.rotation.set(0, 0, .12); bichos.patapim.userData.c.add(b.m); H.sombrero = b.m; } API.alJuego('sombrero', ok); } else if (n !== b.n) { b.n = n; API.alJuego('pista', n); } }
}

/* ---------- moverse ---------- */
function muebles(o) { // no se atraviesan paredes ni mesas
  const A = ANEXO, za = A.p0 + .4, zb = A.p1 - .4, f = Math.max(za - o.z, o.z - zb); // el paso al anexo: por la puerta se cruza, por la pared no
  if (f > 0 && o.x < -HW + .55 && o.x > -HW - .55) { if (f < .2 && Math.abs(o.x + HW) < .5) o.z = Math.max(za, Math.min(zb, o.z)); else o.x = -HW + (o.x > -HW ? .55 : -.55); }
  const an = o.x < -HW; o.x = Math.max(A.x0 + 3.5, Math.min(HW - .55, o.x)); o.z = Math.max(an ? A.z0 + .5 : -6.35, Math.min(HD - .55, o.z));
  for (const [x, z, w, d] of ESTORBOS) { const dx = o.x - x, dz = o.z - z, a = w + .32 - Math.abs(dx), b = d + .32 - Math.abs(dz); if (a > 0 && b > 0) { if (a < b) o.x += Math.sign(dx || 1) * a; else o.z += Math.sign(dz || 1) * b; } }
}
function vuela(o, dt) { if (!o.ex && !o.ez) return false; o.x += o.ex * dt; o.z += o.ez * dt; muebles(o); const k = Math.exp(-5 * dt); o.ex *= k; o.ez *= k; if (Math.hypot(o.ex, o.ez) < .6) o.ex = o.ez = 0; return true; }
function choca() {
  muebles(yo);
  if (!yo.ruta) for (const o of gente.values()) { const dx = yo.x - o.x, dz = yo.z - o.z, d = Math.hypot(dx, dz); if (o.f.visible && d < .75 && d > .01) { yo.x += dx / d * (.75 - d) * .3; yo.z += dz / d * (.75 - d) * .3; } } // no atravesar a nadie
}
const fuera = () => yo.x < -HW + .3 ? [[-12, 4.9], [-9.6, 5.1], [0, 5.6]] : []; // del anexo se sale por la puerta
const sitio = (k, i) => { const m = MESAS[k], s = m.sillas[i % 4]; return [m.x + s[0], m.z + s[1]]; };
function anda(dt) { // devuelve la viveza del paso, de 0 a 1
  let ax = palo.dx + eje(['KeyD'], ['KeyA']), az = palo.dy + eje(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']); const l = Math.hypot(ax, az); if (l > 1) { ax /= l; az /= l; } if (l < .12) ax = az = 0;
  if (quieto()) { ax = az = 0; yo.ruta = null; yo.vira = null; yo.vx = yo.vz = 0; }
  yo.g += eje(['ArrowLeft', 'KeyQ'], ['ArrowRight']) * 1.9 * dt;
  if (yo.silla) { if (l > .6 && reloj - (yo.pide || -9) > 1.5) { yo.pide = reloj; API.alLevantar(); } return 0; }
  if (l > .12) { yo.ruta = null; yo.vira = null; }
  if (yo.ruta) {
    const P = yo.ruta.p, [a, b] = P[0], dx = a - yo.x, dz = b - yo.z, d = Math.hypot(dx, dz);
    if (d < .3) { P.shift(); yo.atasco = 0; if (!P.length) { const k = yo.ruta.k; yo.ruta = null; if (SITIOS[k]) yo.vira = SITIOS[k].g; else API.alSentar(k); } return 1; }
    const dg = giro(rumbo(yo.x, yo.z, a, b) - yo.g), v = 3.4 * Math.max(.2, Math.cos(dg)), x0 = yo.x, z0 = yo.z; yo.g += dg * suave(6, dt); yo.p += (-.05 - yo.p) * suave(3, dt);
    const p = Math.min(d, v * dt); yo.x += dx / d * p; yo.z += dz / d * p; choca();
    if (Math.hypot(yo.x - x0, yo.z - z0) < .3 * dt) yo.atasco += dt; if (yo.atasco > 1) { [yo.x, yo.z] = P[0]; yo.atasco = 0; } return 1; // atascado contra un mueble: salta al siguiente punto
  }
  if (yo.vira != null) { const d = giro(yo.vira - yo.g); yo.g += d * suave(6, dt); yo.p += -yo.p * suave(4, dt); if (Math.abs(d) < .02) yo.vira = null; }
  vuela(yo, dt); const c = Math.cos(yo.g), s = Math.sin(yo.g), v = 2.9 * (reloj < (yo.cafe ?? 0) ? 1.9 : 1), k = suave(9, dt); yo.vx += ((ax * c + az * s) * v - yo.vx) * k; yo.vz += ((az * c - ax * s) * v - yo.vz) * k;
  yo.x += yo.vx * dt; yo.z += yo.vz * dt; choca(); return Math.min(1, Math.hypot(yo.vx, yo.vz) / v);
}
function pose(f, sent, paso, v, dt) {
  const u = f.userData; u.a += ((sent ? 1 : 0) - u.a) * suave(6, dt); const w = Math.sin(paso) * .55 * v * (1 - u.a);
  u.p1.rotation.x = -1.45 * u.a + w; u.p2.rotation.x = -1.45 * u.a - w; f.position.y = -.14 * u.a + Math.abs(Math.cos(paso)) * .025 * v; u.s.position.y = .012 - f.position.y; u.c.rotation.z = Math.sin(paso) * .03 * v; u.c.rotation.x = .02 * Math.sin(reloj * 1.3 + f.id);
}
const quita = (id, o) => { S.remove(o.f, o.c); o.f.userData.s.material.dispose(); o.c.material.map.dispose(); o.c.material.dispose(); gente.delete(id); };
function otros(dt) {
  const vistos = new Set();
  datos.P.forEach((p, i) => {
    if (p.id === datos.yo) return; vistos.add(p.id);
    let o = gente.get(p.id); if (o && o.av !== p.a + (p.sk || '')) { quita(p.id, o); o = null; }
    if (!o) { o = { f: figura(p.a, p.sk), c: cartel(), av: p.a + (p.sk || ''), x: (i - 1.5) * .9, z: 8.2, g: 0, paso: 0 }; const r = remotos.get(p.id); if (p.b) [o.x, o.z] = BARRA[i]; else if (r) [o.x, o.z, o.g] = r; S.add(o.f, o.c); gente.set(p.id, o); }
    const k = p.b ? datos.cita : p.t; let a, b, g;
    if (k) { const m = MESAS[k]; [a, b] = sitio(k, i); g = rumbo(a, b, m.x + m.mira[0], m.z + m.mira[2]); }
    else if (p.b) { [a, b] = o.casa || BARRA[i]; g = o.casa && Math.hypot(yo.x - o.x, yo.z - o.z) < 5 ? rumbo(o.x, o.z, yo.x, yo.z) : Math.sin(reloj * .13 + i * 2) * .8 + Math.PI; } else [a, b, g] = remotos.get(p.id) || [(i - 1.5) * .95, 3.9, 0];
    if (p.b && !k) {
      const G = gesto(p.id), suelo = G && G.k === 'cae'; if (reloj < (yo.para ?? 0) || suelo) { a = o.x; b = o.z; }
      else if (o.venga && reloj > o.venga) { // el bot empujado viene a devolvértela
        const x = yo.x - o.x, z = yo.z - o.z, l = Math.hypot(x, z); o.casa = [o.x, o.z]; if (yo.silla || reloj > o.venga + 7 || yo.x < -HW !== o.x < -HW) o.venga = 0; else if (l < 1.05) { o.venga = 0; haceGesto(p.id, 'empuja'); tumba(...unidad(x, z), true); API.alRecibir(p.id, 'empuja'); } else { a = yo.x; b = yo.z; }
      } else if (!G && !o.venga && reloj > (o.gracia ??= reloj + 5 + Math.random() * 25)) { o.gracia = reloj + 14 + Math.random() * 22; recibe(p.id, ['baila', 'seis', 'aura', 'npc', 'gallina', 'pedo', 'saluda', 'crash', 'risa'][Math.random() * 9 | 0], ''); }
    }
    const echado = vuela(o, dt); if (echado) { a = o.x; b = o.z; if (p.b) o.casa = [a, b]; }
    let dx = a - o.x, dz = b - o.z, d = Math.hypot(dx, dz); if (d > 9 && !p.b) { o.x = a; o.z = b; d = 0; }
    const n = Math.min(d, Math.max(p.b ? 2.6 : 2.9, p.b ? 0 : d * 5) * dt); if (d > .001) { o.x += dx / d * n; o.z += dz / d * n; }
    if (o.venga) muebles(o);
    const v = dt ? Math.min(1, n / dt / 2.4) : 0; o.g += giro(((k || p.b) && d > .35 ? rumbo(0, 0, dx, dz) : g) - o.g) * suave(8, dt); o.paso += v * dt * 9;
    o.f.position.x = o.x; o.f.position.z = o.z; o.f.rotation.y = o.g + Math.PI; pose(o.f, k && !MESAS[k].pie && d < .4, o.paso, v, dt); brazos(o.f, p.id, o.paso, v, dt);
    o.f.visible = !p.aus && Math.hypot(o.x - cam.position.x, o.z - cam.position.z) > .5; o.c.visible = o.f.visible; const e = Math.max(.85, Math.min(2.1, Math.hypot(o.x - cam.position.x, o.z - cam.position.z) * .24)); o.c.scale.set(1.1 * e, .4125 * e, 1); o.c.position.set(o.x, 2.18 + e * .12 + o.f.position.y, o.z); rotula(o.c, p.n, p.pie, p.col, p.bub);
  });
  for (const [id, o] of gente) if (!vistos.has(id)) quita(id, o);
}
function silla() { // sentarse y levantarse mandan desde app.js: aquí solo se acompaña con la cámara
  const i = datos.P.findIndex(p => p.id === datos.yo), k = i >= 0 ? datos.P[i].t || '' : ''; if (i < 0 || (k === yo.silla && yo.dentro)) return;
  if (!yo.dentro) { yo.dentro = true; yo.x = (i - 1.5) * .95; }
  if (k) { const m = MESAS[k]; yo.ruta = null; yo.vx = yo.vz = 0; [yo.sx, yo.sz] = sitio(k, i); yo.g += giro(rumbo(yo.sx, yo.sz, m.x + m.mira[0], m.z + m.mira[2]) - yo.g); yo.p = m.pie ? -.08 : -.2; }
  else if (yo.silla) { const m = MESAS[yo.silla]; yo.x = m.x + (i - 1.5) * .8; yo.z = m.z + m.llega + .2; yo.p = -.04; }
  yo.silla = k;
}
/* ---------- los policías Seis y Siete, y el ajuste de cuentas ---------- */
const tramo = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
function seisSiete(f, k, t) { // k: de brazos caídos (0) a palmas arriba, sube una y baja la otra (1)
  f.userData.b.forEach(([h, q], i) => { const s = i ? -1 : 1, o = Math.sin(t * 7.5) * s; h.rotation.x = (-.15 + o * .22) * k; h.rotation.z = s * (.16 + .1 * k); q.rotation.x = -.25 + (-1.35 + o * .38) * k; q.rotation.y = s * .25 * k; });
}
function guardias(dt) {
  H.sahur.visible = false;
  H.guardia.forEach((f, i) => { const s = i ? 1 : -1, u = f.userData, d = Math.hypot(yo.x - s * 1.4, yo.z - 8.2); f.position.set(s * 1.4, 0, 8.2); u.g.visible = false; pose(f, false, 0, 0, dt);
    u.k = (u.k || 0) + ((d < 5 ? 1 : 0) - (u.k || 0)) * suave(4, dt); seisSiete(f, u.k, reloj); u.n.material.opacity = API.sinRotulos ? 0 : u.k; u.n.position.y = 2.12 + Math.sin(reloj * 7.5) * s * .07 * u.k; f.rotation.y += giro((d < 5 ? Math.atan2(yo.x - s * 1.4, yo.z - 8.2) : Math.PI) - f.rotation.y) * suave(5, dt); });
}
function show(dt) { // el Payaso 67: 130 pulsos por minuto, igual que su música
  const [fx, fz] = ANEXO.foco, d = Math.hypot(yo.x - fx, yo.z - fz), dp = yo.x < -HW ? d : 7 + Math.hypot(yo.x + HW, yo.z - 4.9), q = Math.ceil(Math.max(0, Math.min(1, 1 - (dp - 3.6) / 7.4)) ** 1.4 * 20) / 20; // desde el salón, el sonido sale por la puerta
  if (q !== yo.oye) { yo.oye = q; API.alCirco(q); } if (d > 14 && !yo.lado) { H.seis.forEach(m => m.material.opacity = 0); return; }
  if (yo.lado !== API.lado) { yo.lado = API.lado; if (yo.lado) cam.setViewOffset(innerWidth, innerHeight, -yo.lado, 0, innerWidth, innerHeight); else cam.clearViewOffset(); } // hueco para el reproductor
  const t = (API.compas ? API.compas() : reloj) * 130 / 60, f = H.payaso, u = f.userData, [[h0, q0], [h1, q1]] = u.b, b = t % 32, golpe = Math.exp(-(t % 1) * 5), s = Math.sin(t * Math.PI), y0 = .46; let y = 0, x = fx, z = fz, g = Math.PI / 2, w = 0, n67 = 0;
  pose(f, false, 0, 0, dt); f.rotation.x = 0; u.c.rotation.y = 0; h0.rotation.set(-.2, 0, .2); h1.rotation.set(-.2, 0, -.2); q0.rotation.set(-.6, 0, 0); q1.rotation.set(-.6, 0, 0);
  if (b < 8 || (b >= 16 && b < 22)) { n67 = 1; seisSiete(f, 1, t * Math.PI / 7.5); u.c.rotation.z = s * .1; y = Math.abs(s) * .05; } // el seis siete
  else if (b < 12) { w = Math.sin((b - 8) / 4 * Math.PI * 2); z = fz + w * 1.15; const v = Math.cos((b - 8) / 4 * Math.PI * 2); g += v > 0 ? -.9 : .9; u.p1.rotation.x = s * .8; u.p2.rotation.x = -s * .8; y = Math.abs(s) * .1; h0.rotation.x = -s; h1.rotation.x = s; } // carrera
  else if (b < 16) { g += tramo(b, 12, 14) * Math.PI * 4; y = Math.sin(tramo(b, 12, 14) * Math.PI) * .45; h0.rotation.set(-.3, 0, 2.2); h1.rotation.set(-.3, 0, -2.2); if (b > 14) u.c.rotation.x = -.15 + Math.sin(t * 9) * .08; } // salto con giro y carcajada
  else if (b < 26) { const o = Math.floor(b) % 2 ? 1 : -1; u.c.rotation.z = o * .22; h0.rotation.set(-.2, 0, o > 0 ? 2.4 : .3); h1.rotation.set(-.2, 0, o > 0 ? -.3 : -2.4); q0.rotation.x = q1.rotation.x = -.1; u.p1.rotation.x = o > 0 ? -.5 : 0; u.p2.rotation.x = o > 0 ? 0 : -.5; y = golpe * .06; } // señala a cada lado
  else { const a = pulso(b, 26, 27, 30.5, 32); x = fx + .75 * a; u.c.rotation.x = .4 * a; h0.rotation.set(-1.5 * a, 0, .4); h1.rotation.set(-1.5 * a, 0, -.4); q0.rotation.x = q1.rotation.x = -.9 + Math.sin(t * 6) * .25; g += Math.sin(t * 6) * .06; if (Math.random() < dt * 14) suelta(f, 'confeti' + (Math.random() * 3 | 0), azar(.6), 1.9, .2, azar(2), 1.6 + Math.random(), .6 + Math.random() * 1.6); } // se te echa encima
  f.position.set(x, y0 + y, z); f.rotation.y = g; u.s.position.y = .012 - y;
  H.seis.forEach((m, i) => { const o = i ? -1 : 1; m.material.opacity += (n67 - m.material.opacity) * suave(8, dt); m.position.set(fx + .3, 1.75 - s * o * .22, fz + o * .95); m.scale.setScalar(.75 + golpe * .08); });
  for (const c of H.conos) c.scale.x = c.userData.r * (1 + golpe * q * 1.1); H.haces.forEach((m, i) => { m.rotation.x = Math.sin(t * .4 + i * 2) * .4; }); H.rotulo.material.color.setScalar(.8 + golpe * .5);
  H.foco.color.setHSL([.08, .97, .75, .12][Math.floor(t / 4) % 4], .8, .62); H.foco.intensity = 24 + golpe * 14;
}
function fauna(dt) { // los bichos brainrot del salón: te miran, botan y hablan si les hablas
  let c = null, bd = 2.3;
  for (const k in bichos) {
    if (k === 'tralalero' && carr) continue; const f = bichos[k], p = f.position, d = Math.hypot(yo.x - p.x, yo.z - p.z); if (d < (bd) && !yo.silla) { bd = Math.min(bd, d); c = k; } if (k === 'bobrito') f.rotation.y += giro((d < 2.8 ? Math.atan2(yo.x - p.x, yo.z - p.z) : .9) - f.rotation.y) * suave(4, dt); if (k === 'bobrito' || d > 14) continue;
    const u = f.userData, h = yo.habla === k && reloj < yo.calla ? 1 : 0; pose(f, false, 0, 0, dt); f.position.y = Math.abs(Math.sin(reloj * (h ? 9 : 2.4) + p.x)) * (h ? .07 : .02); u.b.forEach(([a, q], i) => { a.rotation.x = -.2 - h * (.7 + Math.sin(reloj * 9 + i * 3) * .4); q.rotation.x = -.5 - h * .6; });
    if (k === 'cappuccina' && H.paso && reloj - H.paso.t < .6) { const t = (reloj - H.paso.t) / .6, e = Math.sin(t * Math.PI), m = H.paso.m; if (m < 2) { u.c.rotation.z = (m ? -.45 : .45) * e; u.b[m][0].rotation.set(0, 0, (m ? -2.5 : 2.5) * e); } else if (m === 2) { f.position.y = .55 * e; u.b.forEach(([a], i) => a.rotation.set(0, 0, (i ? -2.7 : 2.7) * e)); } else { f.rotation.y = H.paso.g + t * Math.PI * 2; } continue; }
    f.rotation.y += giro((d < 5 && k !== 'tralalero' ? Math.atan2(yo.x - p.x, yo.z - p.z) : u.g0) - f.rotation.y) * suave(4, dt);
  }
  if (c !== yo.bicho) { yo.bicho = c; API.alBicho(c); }
}
let esc = null; // { V: [avatares], t: segundos, f: figuras }
function acaba() { if (!esc) return; for (const f of [...esc.f, ...esc.m]) { S.remove(f); f.userData.s.material.dispose(); } S.remove(esc.l); esc.l.material.map.dispose(); esc.l.material.dispose(); esc = null; R.toneMappingExposure = 1.4; H.puerta.intensity = 12; for (const o of gente.values()) o.f.visible = o.c.visible = true; }
function escena(dt) {
  const t = esc.t += dt, n = esc.V.length, tiro = t > 5.2 && t < 6.5, va = (f, x, z, x1, z1, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))), v = k > 0 && k < 1 ? 1 : 0; f.position.x = x + (x1 - x) * k; f.position.z = z + (z1 - z) * k; pose(f, false, t * 8, v, dt); return v; };
  for (const o of gente.values()) o.f.visible = o.c.visible = false; for (const k in letreros) { letreros[k].material.opacity = 0; aros[k].material.opacity = 0; }
  esc.f.forEach((f, j) => { // las víctimas tiemblan, caen de espaldas y el alma sube
    const x = -.85 + j * .6, z = 3.75 - j * .3, c = tramo(t, 5.7 + j * .15, 6.5 + j * .15), m = esc.m[j]; pose(f, false, 0, 0, dt); f.rotation.set(-c * 1.5, Math.atan2(.55 - x, 4.5 - z), 0);
    f.position.set(x + (t > 2 && t < 5.7 ? Math.sin(t * 55) * .008 : 0) + (tiro ? Math.sin(t * 90) * .02 : 0), c * .16, z); f.userData.s.visible = c < .5;
    m.visible = t > 7; m.position.set(x + Math.sin(t * 1.3) * .08, .3 + (t - 7) * .42, z + .3); m.rotation.y = Math.PI + Math.sin(t) * .4; m.userData.s.visible = false;
  }); MAT.alma.opacity = .5 * tramo(t, 7, 8) * (1 - tramo(t, 10.5, 12.2));
  H.guardia.forEach((f, i) => {
    const s = i ? 1 : -1, x = i ? 1.35 : -1.45, u = f.userData, v = va(f, s * 1.4, 8.2, x, 5.1, .1, 1.9), k = tramo(t, 1.9, 2.3) * (1 - tramo(t, 4.6, 5)), g = tramo(t, 4.7, 5.1) * (1 - tramo(t, 6.8, 7.3));
    f.rotation.y = v ? Math.PI : Math.atan2((g > .1 ? -.95 + (n - 1) * .31 : 0) - x, (g > .1 ? 3.6 : 1) - 5.1); seisSiete(f, k, t); u.n.material.opacity = k; u.n.position.y = 2.12 + Math.sin(t * 7.5) * s * .07 * k;
    if (g > 0) { u.b[0][0].rotation.x = -.35 * g; u.b[0][1].rotation.x = -.25 - 1.3 * g; u.b[0][1].rotation.y = -.5 * g; u.b[1][0].rotation.x = -.9 * g; u.b[1][1].rotation.x = -.25 - .75 * g; u.b[1][1].rotation.y = .7 * g; }
    u.g.visible = g > .5; u.g.position.z = .34 - (tiro ? Math.random() * .03 : 0); u.f.visible = tiro && Math.random() < .6; u.f.scale.setScalar(.35 + Math.random() * .4);
  });
  const S9 = H.sahur, b = S9.userData.b; S9.visible = true; const v = va(S9, 0, 8.6, .1, 4.5, .5, 2.7), h = tramo(t, 6.8, 7.6); S9.rotation.y = v ? Math.atan2(.1, -4.1) : Math.atan2(-.95 + h * .85, -.75 - h * 2);
  let o = tramo(t, 4.3, 4.85); if (t > 4.85) o = t < 6 ? .5 + .5 * Math.cos((t - 4.85) / .38 * Math.PI * 2) : 0; // tung, tung, tung
  b[0][0].rotation.x = -.35 - 1.9 * o; b[0][1].rotation.x = -1.15 - .4 * h + (t > 4.85 && t < 6 ? .55 * (1 - o) : 0); b[1][0].rotation.x = Math.sin(t * 8) * .4 * v; S9.userData.c.rotation.x = .12 * h + (t > 4.85 && t < 6 ? .16 * (1 - o) : 0);
  esc.l.position.set(S9.position.x, 2.68, S9.position.z); esc.l.material.opacity = tramo(t, 2.6, 3) * (1 - tramo(t, 6.8, 7.4)); esc.l.scale.set(1.5, .5625, 1);
  const z = tramo(t, 2.4, 5), w = calma.matches ? 0 : tiro ? (Math.random() - .5) * .03 : 0; cam.position.set(.1 - z * .15 + w, 1.5 - z * .1 + w, -.5 + z * .5 - tramo(t, 6.5, 9) * .3); cam.rotation.set(-.03, Math.PI, 0);
  R.toneMappingExposure = 1.5 - .95 * tramo(t, 7, 8.6); H.puerta.intensity = tiro && Math.random() < .5 ? 42 : 24;
}
function fotograma(t) {
  requestAnimationFrame(fotograma); if (!visible || !listo || document.hidden) { ultimo = t; return; }
  const crudo = (t - ultimo) / 1000, dt = Math.min(.1, crudo); ultimo = t; reloj += dt;
  lento += ((crudo > .034 ? 1 : crudo < .02 ? -.4 : 0) - lento) * .02; if (lento > .6 && calidad > .5) { calidad -= .15; lento = 0; mide(); } // móvil justo: menos resolución
  if (crudo < 1) penas = Math.max(0, penas + (crudo > .09 ? crudo : -crudo)); if (penas > 6 && !window.CASINO_TERCO) { listo = false; API.alFallar(true); return; } // seis segundos a trompicones: mejor sin 3D
  if (esc) { escena(dt); R.render(S, cam); return; }
  guardias(dt); silla(); const v = anda(dt); yo.paso += v * dt * 9; if (v > .4 && Math.sin(yo.paso) < 0 !== !!yo.pisa) { yo.pisa = !yo.pisa; API.alPisar(); }
  if (yo.silla) { const k = suave(4.5, dt); yo.x += (yo.sx - yo.x) * k; yo.z += (yo.sz - yo.z) * k; }
  const k = suave(yo.silla ? 6 : 30, dt); yo.y += ((yo.silla && !MESAS[yo.silla].pie ? SENTADO : OJOS) - yo.y) * suave(4.5, dt); yo.llega = Math.min(2.6, (yo.llega || 0) + (calma.matches ? 9 : dt)); if (yo.llega < 2.6 && !yo.ruta && !yo.silla) yo.cg = yo.g + giro(rumbo(yo.x, yo.z, 0, 8.2) - yo.g + .001) * (1 - tramo(yo.llega, 1.3, 2.6)); else yo.cg += giro(yo.g - yo.cg) * k; // al entrar, saludan los de la puerta
  yo.cp += (yo.p - yo.cp) * k;
  if (yo.luego && reloj > yo.luego[1]) { const q = yo.luego[0]; yo.luego = null; if (API.hace(q)) API.alSolo(q); if (q === 'seis') for (const p of datos.P) { const o = p.b && !datos.cita && gente.get(p.id); if (o && Math.hypot(o.x - yo.x, o.z - yo.z) < 5) haceGesto(p.id, 'seis'); } } // lo que bebes te obliga
  const oh = pulso(reloj - (yo.ohio ?? -99), 0, 1, 6, 7), enano = gesto(datos.yo), caida = enano && enano.k === 'cae' ? pulso(enano.t, 0, .32, 1.8, 2.6) : 0, baja = enano && /bebe[78]/.test(enano.k) ? (enano.k === 'bebe8' ? .5 : -.6) * pulso(enano.t, 2.6, 3.2, 8.2, 8.9) : caida * .76, tono = reloj < Math.max(yo.hielo ?? 0, yo.para ?? 0) ? 'grayscale(.92) contrast(1.15)' : oh > .02 ? `hue-rotate(${Math.round(oh * 140)}deg) saturate(${(1 + oh).toFixed(1)})` : ''; if (yo.tono !== tono) lienzo.style.filter = yo.tono = tono;
  cam.position.set(yo.x, yo.y * (1 - baja) + (calma.matches ? 0 : Math.abs(Math.cos(yo.paso)) * .028 * v), yo.z); const mt = reloj - (yo.mareo ?? -99), tb = reloj - (yo.tumbo ?? -99), ba = calma.matches ? 0 : 1; cam.rotation.set(yo.cp + ba * caida * .7 + ba * pulso(tb, 0, .08, .15, .6) * .16, yo.cg, ba * (pulso(mt, 0, 1.5, 7, 9) * Math.sin(reloj * 1.7) * .09 + pulso(tb, 0, .08, .2, .8) * .1 + caida * .3 * ba + oh * Math.PI)); otros(dt); if (reloj > (yo.para ?? 0)) { fauna(dt); show(dt); } juegos(dt); pisa();
  const mio = datos.P.find(p => p.id === datos.yo); misManos(mio); if (H.yo) { H.yo.position.x = yo.x; H.yo.position.z = yo.z; H.yo.rotation.y = yo.cg + Math.PI; pose(H.yo, yo.silla && !MESAS[yo.silla].pie, yo.paso, v, dt); brazos(H.yo, datos.yo, yo.paso, v, dt);
    const g = gesto(datos.yo), ver = g && teatro(g.k) && yo.lugar !== 'espejo' && v < .15 && !yo.silla; if (g && teatro(g.k) && v > .5) gestos.delete(datos.yo); // para verse, la cámara se pone delante; andar lo corta
    yo.fuera = (yo.fuera || 0) + ((ver ? 1 : 0) - (yo.fuera || 0)) * suave(ver ? 7 : 12, dt); H.yo.visible = yo.fuera > .3; if (yo.fuera > .02) { const fx = -Math.sin(yo.cg), fz = -Math.cos(yo.cg), q = { x: yo.x + fx * 2.5, z: yo.z + fz * 2.5 }; muebles(q); const s = Math.hypot(q.x - yo.x, q.z - yo.z) > 1.5 ? 1 : -1; if (s < 0) { q.x = yo.x - fx * 2.5; q.z = yo.z - fz * 2.5; muebles(q); }
      if (yo.fuera > .3) { cam.position.set(q.x, 1.62, q.z); cam.rotation.set(-.12, rumbo(q.x, q.z, yo.x, yo.z), 0); } } H.mano.visible = yo.fuera <= .3; }
  vuelan(dt);
  H.espejo.visible = calidad > .55 && yo.x > 3.5 && Math.hypot(yo.x - HW, yo.z - ESPEJO.z) < 7;
  { let p = null, pd = 1.75; if (!yo.silla) for (const [id, o] of gente) { const dx = o.x - yo.x, dz = o.z - yo.z, d = Math.hypot(dx, dz); if (o.f.visible && d < pd && (-Math.sin(yo.g) * dx - Math.cos(yo.g) * dz) / d > .45) { pd = d; p = id; } }
    const s = yo.silla ? null : yo.z < -5 && Math.abs(yo.x) < 3.9 ? 'bar' : yo.x > 7.4 && Math.abs(yo.z - ESPEJO.z) < 1.7 ? 'espejo' : yo.x < -HW - .6 ? 'circo' : null; if (s === 'bar' && yo.lugar !== 'bar') { H.txt = VALE[0]; H.hasta = reloj + 4; } if (p !== yo.junto || s !== yo.lugar) { yo.junto = p; yo.lugar = s; API.alLado(p, s); }
    for (const k in SITIOS) { const c = SITIOS[k].c, d = Math.hypot(yo.x - c.position.x, yo.z - c.position.z), e = Math.max(1, Math.min(1.7, d * .2)) * 1.5; c.scale.set(e, .375 * e, 1); c.material.opacity = API.sinRotulos || yo.silla || s === k || d > 7.5 ? 0 : .9; } }
  let c = null, bd = 2.6; for (const q in MESAS) { const m = MESAS[q], d = Math.hypot(yo.x - m.x, yo.z - m.z - .8); if (d < bd) { bd = d; c = q; } } if (c !== cerca) { cerca = c; API.alAcercarse(c); }
  for (const q in MESAS) {
    const m = MESAS[q], ab = datos.abiertas.includes(q), n = datos.P.filter(p => p.t === q).length, L = letreros[q], e = Math.max(1, Math.min(1.9, Math.hypot(yo.x - m.x, yo.z - m.z) * .22)) * 1.7;
    aros[q].material.opacity = !ab || yo.silla ? 0 : .3 + (cerca === q ? .35 : 0) + .1 * Math.sin(reloj * 2.2); rotula(L, m.n, !ab ? 'Se acaba de jugar' : n ? n === 1 ? 'Espera uno' : 'Esperan ' + n : ''); L.material.opacity = yo.silla || API.sinRotulos || Math.hypot(yo.x - m.x, yo.z - m.z) > 8.5 ? 0 : ab ? 1 : .5; L.scale.set(e, .375 * e, 1); m.emp.userData.c.rotation.x = .025 * Math.sin(reloj + m.x);
  }
  H.rueda.rotation.y -= dt * .5; { const at = yo.lugar === 'bar', B = H.barman; B.position.x += ((at ? Math.max(-3, Math.min(3, yo.x)) : Math.sin(reloj * .16) * 2.4) - B.position.x) * suave(at ? 3 : 1, dt); B.rotation.y += ((at ? 0 : Math.cos(reloj * .16) * .9) - B.rotation.y) * suave(4, dt); B.userData.c.rotation.x = at ? .04 * Math.sin(reloj * 2) : 0; const on = at && reloj < (H.hasta || 0); if (on) rotula(H.dice, '', '', '', H.txt); H.dice.material.opacity = on ? 1 : 0; H.dice.position.set(B.position.x, 1.95, -8); H.dice.scale.set(1.55, .58125, 1); } H.llama.intensity = 9 + Math.sin(reloj * 9) * 1.4 + Math.sin(reloj * 23) * .9; H.fuego.forEach((f, j) => f.scale.setScalar(.95 + .2 * Math.sin(reloj * (7 + j * 2) + j))); H.polvo.rotation.y = reloj * .012;
  R.render(S, cam);
  const m = [yo.x, yo.z, giro(yo.g)].map(q => Math.round(q * 50) / 50), s = m.join(); if ((s !== enviado && t - tEnvio > 160) || t - tEnvio > 2500) { enviado = s; tEnvio = t; API.alMover(m); }
}

const nada = () => {};
const API = window.Mundo = {
  alMover: nada, alSentar: nada, alLevantar: nada, alTocar: nada, alAcercarse: nada, alPisar: nada, alFallar: nada, alLado: nada, alGesto: nada, alRecibir: nada, alOir: nada, alBot: nada, alBicho: nada, alCirco: nada, alHielo: nada, alCazar: nada, alResbalar: nada, alJuego: nada, alSolo: nada,
  listo: () => listo, monta(el) { monta(el); requestAnimationFrame(fotograma); }, datos(d) { datos = d; }, yo, info: () => R.info.render, vistos: () => [...remotos.values()], donde: id => { const o = gente.get(id); return o && [o.x, o.z]; },
  ver(v) { if (v === visible) return; visible = v; palo.id = mira.id = null; palo.dx = palo.dy = 0; document.getElementById('palo').hidden = true; for (const k in tecla) tecla[k] = 0; },
  escena(V, t = 0) { // V: avatares de los arruinados, o null para volver
    if (!V) return acaba(); if (esc || !listo) return; esc = { V, t, f: V.map(v => figura(...v)), m: V.map(v => figura(...v)), l: cartel() };
    for (const f of esc.f) { f.rotation.order = 'YXZ'; S.add(f); } for (const m of esc.m) { m.traverse(o => { if (o.isMesh && o !== m.userData.s) o.material = MAT.alma; }); m.visible = false; S.add(m); }
    rotula(esc.l, 'Tung Tung Tung Sahur', '', '', 'Nada personal'); S.add(esc.l);
  },
  remoto(id, m) { if (typeof id === 'string' && m.length === 3) remotos.set(id, [Math.max(ANEXO.x0, Math.min(HW, m[0])), Math.max(-HD, Math.min(HD, m[1])), m[2]]); },
  hace(k, a) { // este jugador hace un gesto; a: a quién
    if (!(k in DURA) || SINVER.includes(k) || !listo || quieto()) return false; const o = a && gente.get(a), toque = A_OTRO.includes(k); if (toque && (!o || reloj - (yo.toque ?? -9) < .7)) return false;
    let d = [0, 0]; if (toque) { yo.toque = reloj; d = unidad(o.x - yo.x, o.z - yo.z).map(x => Math.round(x * 100) / 100); }
    if (k.startsWith('bebe')) { H.txt = VALE[+k[4] + 1]; H.hasta = reloj + 4; if (k === 'bebe3') yo.mareo = reloj + 3.5; if (k === 'bebe4') yo.cafe = reloj + 14; if (k === 'bebe6') yo.ohio = reloj + 2.6; yo.luego = k === 'bebe5' ? ['seis', reloj + 4] : null; } recibe(datos.yo, k, a || '', ...d); API.alGesto([k, a || '', ...d]); return true;
  },
  gesto(de, m) { if (listo && visible && Array.isArray(m) && Object.hasOwn(DURA, m[0]) && m[0] !== 'golpe' && gente.has(de)) recibe(de, m[0], String(m[1] || ''), m[2], m[3]); },
  retrato(a, sk) { // foto de cuerpo entero para la tienda
    if (!listo) return ''; const w = 132, h = 176, r = R.getPixelRatio(); if (!H.foto) { const e = H.foto = new T.Scene(); e.background = new T.Color(0x14281f); e.environment = S.environment; e.environmentIntensity = .7; e.add(new T.HemisphereLight(0xffe6c8, 0x3a2010, 2.2)); const l = new T.DirectionalLight(0xffd8a8, 2.4); l.position.set(1.5, 3, 3); e.add(l); H.lente = new T.PerspectiveCamera(30, w / h, .1, 20); H.lente.position.set(0, 1.25, 4.1); H.lente.lookAt(0, 1.02, 0); }
    const f = figura(a, sk); f.rotation.y = .35; f.userData.b.forEach(([, q]) => q.rotation.x = -.45); H.foto.add(f); R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.render(H.foto, H.lente);
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; c.getContext('2d').drawImage(lienzo, 0, lienzo.height - h * r, w * r, h * r, 0, 0, w * 2, h * 2); R.setScissorTest(false); mide(); if (visible) R.render(S, cam); H.foto.remove(f); f.userData.s.material.dispose(); return c.toDataURL('image/webp', .85);
  },
  paso(m) { H.paso = { m, t: reloj, g: bichos.cappuccina.rotation.y }; },
  tira() { if (yo.silla || quieto()) return false; const x = Math.round((yo.x + Math.sin(yo.g) * .75) * 50) / 50, z = Math.round((yo.z + Math.cos(yo.g) * .75) * 50) / 50; recibe(datos.yo, 'piel', '', x, z); API.alGesto(['piel', '', x, z]); return true; }, // cae detrás de ti
  tiempo() { if (quieto()) return false; yo.para = reloj + 5; recibe(datos.yo, 'tiempo', ''); API.alGesto(['tiempo', '', 0, 0]); return true; },
  carrera() { if (carr || busca || quieto()) return false; Object.assign(yo, { x: -.7, z: 6.2, g: 0, p: 0, vx: 0, vz: 0, ruta: null }); bichos.tralalero.position.set(.8, 0, 6.2); bichos.tralalero.rotation.y = Math.PI; carr = { i: 0, j: 0, t0: reloj + 3.4, n: 0 }; return true; },
  busca() { if (carr || busca) return false; if (H.sombrero) { H.sombrero.removeFromParent(); H.sombrero = null; } const [x, z] = ESCONDITES[Math.random() * ESCONDITES.length | 0], m = sombrero(); m.position.set(x, .06, z); S.add(m); busca = { x, z, m, n: -1, fin: reloj + 75 }; return true; },
  jugando: () => !!(carr || busca), donde2: () => busca && [busca.x, busca.z],
  habla(k) { const p = bichos[k].position; yo.vira = rumbo(yo.x, yo.z, p.x, p.z); yo.habla = k; yo.calla = reloj + 3; },
  sitio(k) { const s = SITIOS[k]; if (!s || yo.silla) return; const P = s.p.slice(), F = fuera(); if (k === 'circo' && F.length) P.splice(0, 2); else if (F.length) P.unshift(...F); else if (k !== 'espejo') P.unshift([0, yo.z]); else if (yo.x > 7.4 && Math.abs(yo.z) < 2.6) P.splice(0, 2); else P.unshift([0, yo.z]); yo.ruta = { k, p: P.map(q => q.slice()) }; yo.atasco = 0; yo.vira = null; },
  ir(k) { // por el pasillo central, que está siempre libre
    if (yo.silla === k) return; const m = MESAS[k], z = m.z + m.llega, P = fuera(); if (P.length) P.push([0, z]); else if (yo.x * m.x < 0 || Math.abs(yo.z - z) > .6) P.push([0, yo.z], [0, z]); P.push([m.x, z]); yo.ruta = { k, p: P }; yo.atasco = 0;
  },
};
dispatchEvent(new Event('mundo'));
