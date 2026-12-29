/* Pasear por el club en primera persona. No sabe de reglas ni de red: app.js le dice quién hay y en qué mesa está
   cada uno, y él avisa de por dónde camina este jugador y de cuándo quiere sentarse o levantarse. */
import * as T from './lib/three.module.min.js';
import { HW, HD, MESAS, MAT, H, V3, lz, tx, malla, figura, cartel, rotula, construye } from './salon.js';

const OJOS = 1.62, SENTADO = 1.3, calma = matchMedia('(prefers-reduced-motion:reduce)');
const BARRA = [[-2.1, -6.1], [-.7, -6.1], [.7, -6.1], [2.1, -6.1]]; // donde esperan los bots
const ESTORBOS = [...Object.values(MESAS).map(m => [m.x, m.z, m.w, m.d]), [0, -7.3, 3.6, .55], [-9.3, .9, .5, .5], [-9.3, -1.1, .5, .5], [-10.6, 0, .4, 1.2], [-1.4, 8.2, .1, .1], [1.4, 8.2, .1, .1]];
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
  luz(0xffc07a, 24, 13, 0, 2.7, 0); H.llama = luz(0xff8a3c, 10, 6, -HW + 1.3, .8, 0); luz(0xffb060, 9, 6, 0, 2.6, -6.6); H.puerta = luz(0xffc488, 12, 7, 0, 3, 5.4);
  construye(S);
  const aro = tx(lz(256, 256, q => { q.strokeStyle = '#fff'; for (const [r, w] of [[110, 7], [94, 2]]) { q.lineWidth = w; q.beginPath(); q.arc(128, 128, r, 0, 7); q.stroke(); } }), false);
  for (const k in MESAS) {
    const m = MESAS[k], c = letreros[k] = cartel(); c.position.set(m.x, 2.05, m.z); S.add(c);
    const a = aros[k] = malla(new T.PlaneGeometry(.9, .9), new T.MeshBasicMaterial({ map: aro, color: 0xd8b878, transparent: true, depthWrite: false }), [m.x, .02, m.z + m.llega], [-90, 0, 0]); a.renderOrder = 2;
  }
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

/* ---------- moverse ---------- */
function choca() {
  yo.x = Math.max(-HW + .55, Math.min(HW - .55, yo.x)); yo.z = Math.max(-6.35, Math.min(HD - .55, yo.z));
  for (const [x, z, w, d] of ESTORBOS) { const dx = yo.x - x, dz = yo.z - z, a = w + .32 - Math.abs(dx), b = d + .32 - Math.abs(dz); if (a > 0 && b > 0) { if (a < b) yo.x += Math.sign(dx || 1) * a; else yo.z += Math.sign(dz || 1) * b; } }
  if (!yo.ruta) for (const o of gente.values()) { const dx = yo.x - o.x, dz = yo.z - o.z, d = Math.hypot(dx, dz); if (o.f.visible && d < .75 && d > .01) { yo.x += dx / d * (.75 - d) * .3; yo.z += dz / d * (.75 - d) * .3; } } // no atravesar a nadie
}
const sitio = (k, i) => { const m = MESAS[k], s = m.sillas[i % 4]; return [m.x + s[0], m.z + s[1]]; };
function anda(dt) { // devuelve la viveza del paso, de 0 a 1
  let ax = palo.dx + eje(['KeyD'], ['KeyA']), az = palo.dy + eje(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']); const l = Math.hypot(ax, az); if (l > 1) { ax /= l; az /= l; } if (l < .12) ax = az = 0;
  yo.g += eje(['ArrowLeft', 'KeyQ'], ['ArrowRight']) * 1.9 * dt;
  if (yo.silla) { if (l > .6 && reloj - (yo.pide || -9) > 1.5) { yo.pide = reloj; API.alLevantar(); } return 0; }
  if (l > .12) yo.ruta = null;
  if (yo.ruta) {
    const P = yo.ruta.p, [a, b] = P[0], dx = a - yo.x, dz = b - yo.z, d = Math.hypot(dx, dz);
    if (d < .3) { P.shift(); yo.atasco = 0; if (!P.length) { const k = yo.ruta.k; yo.ruta = null; API.alSentar(k); } return 1; }
    const dg = giro(rumbo(yo.x, yo.z, a, b) - yo.g), v = 3.4 * Math.max(.2, Math.cos(dg)), x0 = yo.x, z0 = yo.z; yo.g += dg * suave(6, dt); yo.p += (-.05 - yo.p) * suave(3, dt);
    const p = Math.min(d, v * dt); yo.x += dx / d * p; yo.z += dz / d * p; choca();
    if (Math.hypot(yo.x - x0, yo.z - z0) < .3 * dt) yo.atasco += dt; if (yo.atasco > 1) { [yo.x, yo.z] = P[0]; yo.atasco = 0; } return 1; // atascado contra un mueble: salta al siguiente punto
  }
  const c = Math.cos(yo.g), s = Math.sin(yo.g), v = 2.9, k = suave(9, dt); yo.vx += ((ax * c + az * s) * v - yo.vx) * k; yo.vz += ((az * c - ax * s) * v - yo.vz) * k;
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
    let o = gente.get(p.id); if (o && o.av !== p.a) { quita(p.id, o); o = null; }
    if (!o) { o = { f: figura(p.a), c: cartel(), av: p.a, x: (i - 1.5) * .9, z: 8.2, g: 0, paso: 0 }; const r = remotos.get(p.id); if (p.b) [o.x, o.z] = BARRA[i]; else if (r) [o.x, o.z, o.g] = r; S.add(o.f, o.c); gente.set(p.id, o); }
    const k = p.b ? datos.cita : p.t; let a, b, g;
    if (k) { const m = MESAS[k]; [a, b] = sitio(k, i); g = rumbo(a, b, m.x + m.mira[0], m.z + m.mira[2]); }
    else if (p.b) { [a, b] = BARRA[i]; g = Math.sin(reloj * .13 + i * 2) * .8 + Math.PI; } else [a, b, g] = remotos.get(p.id) || [(i - 1.5) * .95, 3.9, 0];
    let dx = a - o.x, dz = b - o.z, d = Math.hypot(dx, dz); if (d > 9 && !p.b) { o.x = a; o.z = b; d = 0; }
    const n = Math.min(d, Math.max(p.b ? 2.6 : 2.9, p.b ? 0 : d * 5) * dt); if (d > .001) { o.x += dx / d * n; o.z += dz / d * n; }
    const v = dt ? Math.min(1, n / dt / 2.4) : 0; o.g += giro(((k || p.b) && d > .35 ? rumbo(0, 0, dx, dz) : g) - o.g) * suave(8, dt); o.paso += v * dt * 9;
    o.f.position.x = o.x; o.f.position.z = o.z; o.f.rotation.y = o.g + Math.PI; pose(o.f, k && !MESAS[k].pie && d < .4, o.paso, v, dt);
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
  cam.position.set(yo.x, yo.y + (calma.matches ? 0 : Math.abs(Math.cos(yo.paso)) * .028 * v), yo.z); cam.rotation.set(yo.cp, yo.cg, 0); otros(dt);
  let c = null, bd = 2.6; for (const q in MESAS) { const m = MESAS[q], d = Math.hypot(yo.x - m.x, yo.z - m.z - .8); if (d < bd) { bd = d; c = q; } } if (c !== cerca) { cerca = c; API.alAcercarse(c); }
  for (const q in MESAS) {
    const m = MESAS[q], ab = datos.abiertas.includes(q), n = datos.P.filter(p => p.t === q).length, L = letreros[q], e = Math.max(1, Math.min(1.9, Math.hypot(yo.x - m.x, yo.z - m.z) * .22)) * 1.7;
    aros[q].material.opacity = !ab || yo.silla ? 0 : .3 + (cerca === q ? .35 : 0) + .1 * Math.sin(reloj * 2.2); rotula(L, m.n, !ab ? 'Se acaba de jugar' : n ? n === 1 ? 'Espera uno' : 'Esperan ' + n : ''); L.material.opacity = yo.silla || API.sinRotulos || Math.hypot(yo.x - m.x, yo.z - m.z) > 8.5 ? 0 : ab ? 1 : .5; L.scale.set(e, .375 * e, 1); m.emp.userData.c.rotation.x = .025 * Math.sin(reloj + m.x);
  }
  H.rueda.rotation.y -= dt * .5; H.barman.position.x = Math.sin(reloj * .16) * 2.4; H.barman.rotation.y = Math.cos(reloj * .16) * .9; H.llama.intensity = 9 + Math.sin(reloj * 9) * 1.4 + Math.sin(reloj * 23) * .9; H.fuego.forEach((f, j) => f.scale.setScalar(.95 + .2 * Math.sin(reloj * (7 + j * 2) + j))); H.polvo.rotation.y = reloj * .012;
  R.render(S, cam);
  const m = [yo.x, yo.z, giro(yo.g)].map(q => Math.round(q * 50) / 50), s = m.join(); if ((s !== enviado && t - tEnvio > 160) || t - tEnvio > 2500) { enviado = s; tEnvio = t; API.alMover(m); }
}

const nada = () => {};
const API = window.Mundo = {
  alMover: nada, alSentar: nada, alLevantar: nada, alTocar: nada, alAcercarse: nada, alPisar: nada, alFallar: nada,
  listo: () => listo, monta(el) { monta(el); requestAnimationFrame(fotograma); }, datos(d) { datos = d; }, yo, info: () => R.info.render, vistos: () => [...remotos.values()],
  ver(v) { if (v === visible) return; visible = v; palo.id = mira.id = null; palo.dx = palo.dy = 0; document.getElementById('palo').hidden = true; for (const k in tecla) tecla[k] = 0; },
  escena(V, t = 0) { // V: avatares de los arruinados, o null para volver
    if (!V) return acaba(); if (esc || !listo) return; esc = { V, t, f: V.map(figura), m: V.map(figura), l: cartel() };
    for (const f of esc.f) { f.rotation.order = 'YXZ'; S.add(f); } for (const m of esc.m) { m.traverse(o => { if (o.isMesh && o !== m.userData.s) o.material = MAT.alma; }); m.visible = false; S.add(m); }
    rotula(esc.l, 'Tung Tung Tung Sahur', '', '', 'Nada personal'); S.add(esc.l);
  },
  remoto(id, m) { if (typeof id === 'string' && m.length === 3) remotos.set(id, [Math.max(-HW, Math.min(HW, m[0])), Math.max(-HD, Math.min(HD, m[1])), m[2]]); },
  ir(k) { // por el pasillo central, que está siempre libre
    if (yo.silla === k) return; const m = MESAS[k], z = m.z + m.llega, P = []; if (yo.x * m.x < 0 || Math.abs(yo.z - z) > .6) P.push([0, yo.z], [0, z]); P.push([m.x, z]); yo.ruta = { k, p: P }; yo.atasco = 0;
  },
};
dispatchEvent(new Event('mundo'));
