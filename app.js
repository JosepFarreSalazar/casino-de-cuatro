{
const C = window.Casino, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fmt = n => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+$)/g, '.').replace('-', '−');
const sg = n => (n > 0 ? '+' : '') + fmt(n), cls = n => n > 0 ? 'up' : n < 0 ? 'dn' : '';
const ls = { get(k) { try { return localStorage.getItem('casino4.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('casino4.' + k, v); } catch {} } };
const copy = o => JSON.parse(JSON.stringify(o));
const COL = ['#c94a4c', '#d9a441', '#7fa9cc', '#63b088'];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const PHR = ['Respeto', 'Vas de farol', 'Son negocios', 'Te vigilo', 'Todo o nada', 'Paga lo que debes', 'Me arruino', 'Seis siete', 'Facto', 'Skill issue', 'Eres un NPC', 'Más aura que tú', 'Tralalero tralala'];

/* ================= dibujos ================= */
const AV = ['Zorro', 'Tiburón', 'Búho', 'Toro', 'Rana', 'Pulpo'];
const img = a => `background-image:url(img/a${(+a || 0) % 6}.webp)`;
const av = (a, c) => `<span class="av" role="img" aria-label="${AV[(+a || 0) % 6]}" style="${img(a)}${c ? ';--r:' + c : ''}"></span>`;
const SUIT = ['M12 2C9 7 3 10 3 15a4.500 4.500 0 0 0 8 2.700L9.500 22h5L13 17.700A4.500 4.500 0 0 0 21 15c0-5-6-8-9-13z', 'M12 21C5 15.500 2 12 2 8a5.200 5.200 0 0 1 10-2 5.200 5.200 0 0 1 10 2c0 4-3 7.500-10 13z', 'M12 1.500l8 10.500-8 10.500L4 12z', 'M12 2a4.600 4.600 0 0 1 3.900 7A4.700 4.700 0 1 1 13 16.800L14.500 22h-5L11 16.800A4.700 4.700 0 1 1 8.100 9 4.600 4.600 0 0 1 12 2z'];
const RK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const suit = (k, c) => `<svg class="${c}" viewBox="0 0 24 24"><path d="${SUIT[k]}"/></svg>`;
const FACE = { 9: 0, 10: 5, 11: 3 }; // J zorro, Q pulpo, K toro
const card = (c, x = '') => c == null ? `<span class="c no ${x}"></span>` : c < 0 ? `<span class="c bk ${x}"></span>` : `<span class="c ${[1, 2].includes(c / 13 | 0) ? 'r' : ''} ${x}"><b>${RK[c % 13]}</b>${suit(c / 13 | 0, 's1')}${c % 13 in FACE ? `<i style="${img(FACE[c % 13])}"></i>` : suit(c / 13 | 0, 's2')}</span>`;
const DEN = [[500, '#1c191b', '#000'], [100, '#1b5a41', '#07261a'], [50, '#8e1822', '#3a060b'], [10, '#41566b', '#16202b']];
const chipCls = v => 'v' + (DEN.find(d => v >= d[0]) || DEN[3])[0];
const stack = (v, max = 7) => { // montón de fichas dibujado con volumen
  const L = []; for (const [d, c, e] of DEN) while (v >= d && L.length < max) { v -= d; L.push([c, e]); } if (!L.length) L.push(DEN[3].slice(1));
  const H = 34 + L.length * 9;
  return `<svg class="stk" width="70" viewBox="0 0 70 ${H}" aria-hidden="true">${L.map(([c, e], k) => { const y = H - 20 - k * 9, dx = [0, 2, -1, 1, -2, 1, 0][k % 7]; return `<g transform="translate(${dx} 0)"><path d="M3 ${y}v8a32 12 0 0 0 64 0v-8z" fill="${e}"/><path d="M9 ${y + 6}v8l9 4v-8zM30 ${y + 12}v8h10v-8zM52 ${y + 10}v8l9-4v-8z" fill="#fff4dc"/><ellipse cx="35" cy="${y}" rx="32" ry="12" fill="${c}"/><ellipse cx="35" cy="${y}" rx="29" ry="10.500" fill="none" stroke="#fff4dc" stroke-width="4" stroke-dasharray="12 14"/><ellipse cx="35" cy="${y}" rx="20" ry="7" fill="${c}" stroke="#ffe9a6"/><ellipse cx="29" cy="${y - 2}" rx="9" ry="2.500" fill="#fff" opacity=".25"/></g>`; }).join('')}</svg>`;
};
const seen = {}; // cuántas cartas de cada montón ya se han visto, para animar solo las nuevas
const cards = (key, cs, x = () => '') => { const n = seen[key] || 0; seen[key] = cs.length; return cs.map((c, i) => card(c, x(c, i) + (i >= n ? ` nw" style="animation-delay:${(i - n) * 120}ms` : ''))).join(''); };

const ORD = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], STEP = 360 / 37;
const ncol = n => n ? C.RED.has(n) ? '#8f1620' : '#131011' : '#125a3c';
const pol = (r, a) => { a = (a - 90) * Math.PI / 180; return (100 + r * Math.cos(a)).toFixed(2) + ' ' + (100 + r * Math.sin(a)).toFixed(2); };
const ring = (R, r, i) => `M${pol(R, (i - .5) * STEP)}A${R} ${R} 0 0 1 ${pol(R, (i + .5) * STEP)}L${pol(r, (i + .5) * STEP)}A${r} ${r} 0 0 0 ${pol(r, (i - .5) * STEP)}z`;
const DEFS = `<defs><radialGradient id="wd"><stop offset=".82" stop-color="#2a0c06"/><stop offset=".87" stop-color="#451a0d"/><stop offset=".93" stop-color="#7a3a1e"/><stop offset=".97" stop-color="#5a1f0f"/><stop offset="1" stop-color="#220904"/></radialGradient><radialGradient id="wc"><stop offset="0" stop-color="#7a3a1e"/><stop offset=".6" stop-color="#451a0d"/><stop offset="1" stop-color="#2a0c06"/></radialGradient><linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff6cf"/><stop offset=".35" stop-color="#b98d45"/><stop offset=".6" stop-color="#7a4a10"/><stop offset="1" stop-color="#ffe08a"/></linearGradient><radialGradient id="bs" cx=".35" cy=".3"><stop stop-color="#fffbe0"/><stop offset=".4" stop-color="#cfa35a"/><stop offset="1" stop-color="#6b3f0c"/></radialGradient><radialGradient id="bw" cx=".35" cy=".3"><stop stop-color="#fff"/><stop offset=".6" stop-color="#e9e2d2"/><stop offset="1" stop-color="#8d8472"/></radialGradient><linearGradient id="gl" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>`;
const RIM = `<circle cx="100" cy="100" r="99.500" fill="url(#wd)"/><circle cx="100" cy="100" r="98.500" fill="none" stroke="url(#br)" stroke-width="1.600"/>${[22, 67, 112, 157, 202, 247, 292, 337].map(a => `<path d="M100 5.500l2.200 4.500-2.200 4.500-2.200-4.500z" fill="url(#br)" transform="rotate(${a} 100 100)"/>`).join('')}<circle cx="100" cy="100" r="84" fill="none" stroke="url(#br)" stroke-width="3"/>`;
const WH = ORD.map((n, i) => `<path d="${ring(82.5, 64, i)}" fill="${ncol(n)}"/><path d="${ring(64, 46, i)}" fill="${ncol(n)}"/><path d="${ring(64, 46, i)}" fill="#000" opacity=".38"/><text x="100" y="29.500" transform="rotate(${(i * STEP).toFixed(2)} 100 100)">${n}</text><path d="M${pol(82.5, (i + .5) * STEP)}L${pol(46, (i + .5) * STEP)}" stroke="#c79b5a" stroke-width=".8"/>`).join('') +
  `<circle cx="100" cy="100" r="64" fill="none" stroke="#c79b5a" stroke-width=".8"/><circle cx="100" cy="100" r="46" fill="url(#wc)" stroke="url(#br)" stroke-width="2"/>` + [...Array(8)].map((_, k) => `<path d="M100 100L${pol(45, k * 45)}" stroke="#2a0c06" stroke-width=".8" opacity=".7"/>`).join('') +
  [0, 90, 180, 270].map(a => `<g transform="rotate(${a} 100 100)"><path d="M98 100l.6-27h2.800l.6 27z" fill="url(#br)"/><circle cx="100" cy="72" r="4" fill="url(#bs)"/></g>`).join('') + `<circle cx="100" cy="100" r="15" fill="url(#bs)"/><circle cx="100" cy="100" r="8.500" fill="url(#bs)" stroke="#7a4a10" stroke-width=".6"/>`;
const wheel = (n, c = '') => { const i = Math.max(0, ORD.indexOf(n)), to = -i * STEP; return `<svg class="wheel ${c}" viewBox="0 0 200 200" style="--f:${-1080 - 90}deg;--to:${to.toFixed(2)}deg" aria-hidden="true">${DEFS}${RIM}<g class="rot" style="transform:rotate(${to.toFixed(2)}deg)">${WH}</g><circle cx="100" cy="100" r="83" fill="url(#gl)"/>${n == null ? '' : '<g class="ball"><g class="bl"><ellipse cx="101.500" cy="50" rx="5" ry="3.500" fill="#000" opacity=".5"/><circle cx="100" cy="47" r="4.800" fill="url(#bw)"/></g></g>'}</svg>`; };
const cover = g => g === 'ru' ? '' : `background-image:url(img/g-${g}.webp);background-size:cover;background-position:${g === 'cr' ? '82% 60%' : '50% 30%'}`;
const TXT = { ru: 'Un pleno paga 35 a 1', bj: 'La familia contra la banca', cr: 'Bájate antes de que os pillen', pk: 'Texas Hold’em entre vosotros' };

/* ================= estado y red ================= */
let G = C.fresh(), off = 0, solo = false, conn = 'wait', host = false, me = null;
let room = null, acts = [], lastId = 0, soloG = null;
const U = { anduvo: ls.get('anduvo') === '1', chip: 50, rb: [], prev: [], bet: 0, au: 0, raise: 0, rk: '', name: ls.get('name') || '', av: +(ls.get('av') ?? Math.floor(Math.random() * 6)), liga: Red.lee('liga', []), code: '', snd: ls.get('snd') !== '0', orig: ls.get('cancion') !== '0' };
const born = Date.now(); let ready0 = 0, lastLoop = Date.now(), hb = 0, bubbles = {}, dirty = true, savedAt = 0, saving = false;
const hostNow = () => Date.now() + (host || solo ? 0 : off);
const mySeat = () => G.P.findIndex(p => p.id === me);
// entre dos árbitros a la vez gana el turno más reciente, luego quien más ha avanzado
const beats = (p, q) => { const a = p.presence.g, b = q.presence.g; return a.ep !== b.ep ? a.ep > b.ep : a.rev !== b.rev ? a.rev > b.rev : p.peer < q.peer; };
const newer = (a, b) => a.ep !== b.ep ? a.ep > b.ep : a.rev > b.rev;
const livePeers = () => room ? room.peers().filter(p => p.kind === 'viewer' && (p.sameTab ? !document.hidden : p.presence.on === 1 && Date.now() - p.updatedAt < 9000)) : [];
const away = i => { const p = G.P[i]; return !solo && !!p && !p.b && p.id !== me && !livePeers().some(q => q.presence.id === p.id); };

function setP(patch) { if (room) room.presence(patch).catch(() => {}); }
function publish() {
  G.now = Date.now(); if (!solo) { G.rev++; hb = Date.now(); setP({ g: copy(G) }); save(G.ph === 'lobby'); }
  dirty = true;
}
function become() { // este móvil pasa a hacer de árbitro
  const now = Date.now(), gap = now + off - (G.now || 0), sh = G.now ? now - (gap > 4000 || gap < 0 ? G.now : now + off) : 0;
  if (G.dl) G.dl += sh; if (G.t0) G.t0 += sh; if (G.s && G.s.bt) G.s.bt += sh;
  G.ep++; host = true; off = 0; lastLoop = now;
  for (const a of acts) if (a.i > (G.ack[me] || 0)) C.apply(G, me, a, now, away); // lo que pulsé mientras no había árbitro
  acts = []; setP({ act: null }); publish();
}
function step(a) {
  const now = Date.now(); if (C.apply(G, me, a, now, away)) publish(); dirty = true;
}
function send(a) {
  if (solo || host) return step(a);
  if (!room) return;
  lastId = Math.max(Date.now(), lastId + 1, (G.ack[me] || 0) + 1);
  acts.push({ ...a, i: lastId }); acts = acts.slice(-8); setP({ act: acts }); dirty = true;
}
const pending = () => !solo && !host && acts.some(a => a.i > (G.ack[me] || 0));

// si el relevo de árbitro perdió mi silla, vuelvo a pedirla
function resit() { if (U.sit && G.ph === 'lobby' && mySeat() < 0 && !acts.some(a => a.t === 'join')) send({ t: 'join', n: C.clean(U.name), a: U.av }); }
function readPeers() {
  if (!room || solo) return;
  const L = livePeers();
  let bestP = null;
  for (const p of room.peers()) {
    const g = p.presence.g; if (p.sameTab || !g || typeof g !== 'object' || !Array.isArray(g.P) || !L.includes(p)) continue;
    if (!bestP || beats(p, bestP)) bestP = p;
  }
  if (host && bestP) {
    const mine = room.peers().find(p => p.sameTab);
    if (mine && beats(bestP, { peer: mine.peer, presence: { g: G } })) { host = false; setP({ g: null }); G = copy(bestP.presence.g); off = G.now - Date.now(); resit(); }
  }
  if (!host && bestP) {
    const g = bestP.presence.g;
    if (g.ep !== G.ep) off = -Infinity;
    if (g.now !== G.now || g.ep !== G.ep) { off = Math.max(off, g.now - Date.now()); }
    if (newer(g, G) || g.ep !== G.ep) { const e = G.ep; G = copy(g); dirty = true; save(); acts = acts.filter(a => a.i > (G.ack[me] || 0)); if (e !== G.ep) resit(); }
    if (!Number.isFinite(off)) off = 0;
    ready0 = 0;
  }
  if (host) for (const p of L) {
    const q = p.presence, id = q.id;
    if (p.sameTab || !Array.isArray(q.act) || typeof id !== 'string' || (p.by && id.startsWith('u_') && p.by !== id)) continue;
    let ch = false;
    for (const a of q.act.slice(-8)) if (a && a.i > (G.ack[id] || 0)) { G.ack[id] = +a.i; C.apply(G, id, a, Date.now(), away); ch = true; }
    if (ch) { const ks = Object.keys(G.ack); if (ks.length > 8) for (const k of ks) if (C.seat(G, k) < 0 && k !== id) delete G.ack[k]; publish(); }
  }
  for (const p of L) { const e = p.presence.em, id = p.presence.id; if (e && typeof id === 'string' && (bubbles[id]?.i !== e.i)) { bubbles[id] = { i: e.i, t: PHR[+e.p] || '', at: bubbles[id] || Date.now() - born > 4000 ? Date.now() : 0 }; dirty = true; } }
  return bestP;
}
function loop() {
  const now = Date.now(), gap = now - lastLoop; lastLoop = now;
  if (gap > 4000 && (host || solo)) { if (G.dl) G.dl += gap; if (G.t0) G.t0 += gap; if (G.s && G.s.bt) G.s.bt += gap; }
  if (solo) { if (C.tick(G, now, () => false)) { G.now = now; dirty = true; } }
  else if (room && conn === 'on' && !document.hidden) {
    const h = readPeers();
    if (!host && !h) {
      if (!ready0) ready0 = now;
      const c = livePeers().filter(p => p.presence.on === 1 || p.sameTab).sort((a, b) => { const x = a.presence.v || [0, 0], y = b.presence.v || [0, 0]; return y[0] - x[0] || y[1] - x[1] || (a.peer < b.peer ? -1 : 1); })[0]; // manda quien guarda la partida más reciente
      if (now - ready0 > 2500 && c && c.sameTab && room.connected()) become();
    }
    if (host) { if (C.tick(G, now, away)) publish(); else if (now - hb > 2500) { hb = now; G.now = now; setP({ g: copy(G), hb: now }); } }
    else if (now - hb > 2500) { hb = now; setP({ hb: now, v: [G.ep, G.rev] }); }
  }
  for (const k in bubbles) if (bubbles[k].at && now - bubbles[k].at > 3500) { bubbles[k].at = 0; dirty = true; }
  if (now - awT > 1000) { awT = now; const s = G.P.map((_, i) => +away(i)).join(); if (s !== awS) { awS = s; dirty = true; } }
  if (dirty) { dirty = false; render(); }
  const t = $('tm'), T = G.dl - G.t0, L = G.dl - hostNow();
  const q = $('cta'); if (q) q.textContent = Math.max(1, Math.ceil(L / 1000));
  const show = G.dl && T > 6500 && G.ph !== 'ajuste'; t.firstElementChild.style.width = show ? Math.max(0, Math.min(100, L / T * 100)) + '%' : 0; t.classList.toggle('low', !!show && L < 6000); t.classList.toggle('on', !!show);
}
let awT = 0, awS = '';

/* guardado: la mesa sobrevive a recargas y el palmarés a las partidas */
function save(force) {
  if (solo || !code || (!force && Date.now() - savedAt < 3000)) return;
  savedAt = Date.now(); Red.pon('mesa.' + code, { g: G, at: savedAt });
}
let ligaDone = '';
function liga() {
  if (G.ph !== 'end' || ligaDone === G.mid || solo) return;
  ligaDone = G.mid; if (G.P.filter(p => !p.b).length < 2 || U.liga.some(d => d.id === G.mid)) return;
  U.liga = [{ id: G.mid, at: Date.now(), r: G.P.map(p => ({ n: p.n, net: C.net(p), b: p.b })).sort((a, b) => b.net - a.net) }, ...U.liga].slice(0, 100); Red.pon('liga', U.liga);
}
async function net() {
  if (!code) { conn = 'home'; dirty = true; return; }
  const m = Red.lee('mesa.' + code, null);
  if (m && m.g && Array.isArray(m.g.P)) { const g = m.g; if (Date.now() - m.at > 12 * 36e5) { g.ph = 'lobby'; g.s = null; g.dl = 0; g.P = []; } G = g; dirty = true; }
  try { room = await Red.sala(code); } catch { conn = 'off'; dirty = true; return; }
  room.onConnection(on => { if (on && conn !== 'on') { conn = 'on'; U.on = true; ready0 = 0; } else if (!on && conn === 'on') setTimeout(() => { if (!room.connected() && conn === 'on') { conn = 'wait'; dirty = true; } }, 2500); dirty = true; });
  room.onPeers(() => { if (!solo && conn === 'on') { readPeers(); awT = 0; } });
  room.onMove((id, m) => { if (m[0] === 'farmea') { if (duel && id === duel.con && m[1] === me && Number.isFinite(m[2])) duel.su = Math.max(0, Math.min(70, m[2])); } else if (window.Mundo && !solo) typeof m[0] === 'string' ? Mundo.gesto(id, m) : Mundo.remoto(id, m); });
  setP({ id: netId, on: document.hidden ? 0 : 1, v: [G.ep, G.rev] });
}
const code = Red.limpia(location.hash.slice(1)).length === Red.LARGO ? Red.limpia(location.hash.slice(1)) : '';
window.__arb = () => host; // lo usa la prueba automática
let netId = ls.get('dev'); if (!netId) { netId = 'd-' + [...crypto.getRandomValues(new Uint8Array(9))].map(x => x.toString(36)).join(''); ls.set('dev', netId); } me = netId;
const irA = c => { location.hash = c; location.reload(); };
addEventListener('hashchange', () => location.reload());
addEventListener('pagehide', () => save(true));
const enlace = () => location.origin + location.pathname + '#' + code;
let wl = null; const despierto = async () => { try { if (!document.hidden && !wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => wl = null); } } catch {} }; // que no se apague la pantalla jugando
document.addEventListener('visibilitychange', () => {
  if (solo || !room) return;
  if (document.hidden) { if (host) { save(true); host = false; setP({ on: 0, g: null }); } else setP({ on: 0 }); }
  else { ready0 = Date.now() - 1500; hb = 0; setP({ on: 1 }); dirty = true; }
});
function goSolo() { solo = true; soloG = G; if (host) { host = false; } setP({ on: 0, g: null }); me = 'yo'; G = C.fresh(); off = 0; dirty = true; }
function goRoom() { location.reload(); }

/* ================= el salón en 3D ================= */
const IR = { ru: 'a la ruleta', bj: 'al blackjack', cr: 'a La fuga', pk: 'al póker' };
const andando = () => mySeat() >= 0 && (G.ph === 'lobby' || G.ph === 'pick') && (solo || U.on);
let circo = 0, bicho = null;
let salon = ls.get('plano') === '1' ? 'plano' : '', cerca = null, junto = null, lugar = null; // '' sin abrir, 'abre', 'listo' o 'plano' (sin 3D)
function abreSalon() {
  salon = 'abre'; const t0 = Date.now(), va = () => {
    const M = window.Mundo; if (!M) { if (Date.now() - t0 > 20000) { salon = 'plano'; dirty = true; } else setTimeout(va, 100); return; }
    try {
      M.alMover = m => { if (room && !solo && conn === 'on' && andando()) room.move(m); };
      M.alSentar = k => { if (C.open(G).includes(k)) send({ t: 'sit', v: k }); }; M.alLevantar = () => send({ t: 'up' }); M.alTocar = k => ACT.ir(k);
      M.alLado = (p, s) => { junto = p; lugar = s; dirty = true; }; M.alGesto = m => { if (room && !solo && conn === 'on' && andando()) room.move(m); };
      M.alRecibir = (de, k) => { const p = G.P.find(q => q.id === de); if (!p) return; flash('aviso', esc(p.n) + ({ empuja: ' te ha empujado', toca: ' te hace cosquillas', bofeton: ' te ha cruzado la cara', duelo: ' te reta a un duelo de aura' })[k], 1900); toque(k); if (k === 'duelo') duelo(de); try { navigator.vibrate && navigator.vibrate(k !== 'toca' ? 90 : [25, 60, 25]); } catch {} };
      M.alOir = (k, de, d) => { if (!['empuja', 'toca', 'duelo'].includes(k) && !k.startsWith('bebe')) toque(k); const p = k === 'pedo' && d < 4 && G.P.find(q => q.id === de); if (p) flash('aviso', 'Huele a ' + esc(p.n), 2200); };
      M.alHielo = de => { const p = G.P.find(q => q.id === de); jaleo = Date.now() + 5000; flash('aviso', `${esc(p ? p.n : 'Alguien')} ha parado el tiempo`, 3000); };
      M.alCazar = q => { const p = G.P.find(x => x.id === q); if (p) { flash('aviso', `${esc(p.n)} ha pisado tu plátano`, 2600); da('platano', 25, 20); } }; M.alResbalar = de => { const p = G.P.find(x => x.id === de); toque('cae'); flash('aviso', de === me ? 'Has pisado tu propio plátano' : `Plátano de ${esc(p ? p.n : 'alguien')}`, 2400); };
      M.alJuego = juego; M.alCirco = v => { circo = v; dirty = true; tele(); }; M.compas = () => (ac && Musica.compas && Musica.compas(ac)) ?? performance.now() / 1000;
      M.alBicho = k => { bicho = k; dirty = true; }; M.alSolo = k => toque(k);
      M.alBot = (id, k) => { const L = k === 'duelo' ? ['Prepárate, NPC', 'Llevo farmeando desde 2025', 'Mira y aprende'] : k === 'bofeton' ? ['¡Mi honor!', '¡Al amanecer, con pistolas!', '¡Ay!'] : k === 'empuja' ? ['¡Ahora voy yo!', '¡Mi traje!', 'Esta te la devuelvo', '¡Al suelo no!'] : ['¡Para, para!', '¡Ahí no!', 'Jijijí… digo, basta']; bubbles[id] = { i: Date.now(), t: L[Math.random() * L.length | 0], at: Date.now() }; dirty = true; };
      M.alAcercarse = k => { cerca = k; dirty = true; }; M.alPisar = () => { beep(82, .07, 'sine', .07); if (!U.anduvo) { U.anduvo = true; ls.set('anduvo', 1); dirty = true; } }; M.alFallar = lento => { salon = 'plano'; dirty = true; if (lento) dlg('<h2>Mejor sin paseo</h2><p>Este móvil va justo para el salón en 3D. Elige mesa en la pantalla y juega igual que los demás.</p><button class="btn" style="width:100%" data-a="close">Entendido</button>'); };
      M.monta($('mundo')); salon = 'listo';
    } catch (e) { console.warn('Sin 3D:', e.message); salon = 'plano'; }
    dirty = true;
  }; setTimeout(va, 60);
}
const cita = () => (G.gk || '').slice(0, 2); // mesa que está a punto de empezar
function alSalon(i, si) {
  const M = window.Mundo; if (salon !== 'listo') return; const v = G.ph === 'ajuste' && si ? G.v.map(k => G.P[k]).filter(Boolean).map(p => [p.a, p.sk]) : null; M.escena(v, Math.max(0, (hostNow() - G.t0) / 1000)); M.ver(si); if (!si || v) return;
  M.datos({ yo: me, cita: cita(), abiertas: C.open(G), P: G.P.map((p, k) => ({ id: p.id, n: p.n, a: p.a, sk: p.sk || '', b: p.b, t: p.t || '', aus: away(k), col: COL[k], pie: G.ph === 'pick' ? fmt(p.ch) : '', bub: bubbles[p.id] && bubbles[p.id].at ? bubbles[p.id].t : '' })) });
}
const lista = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0] || '';
const largo = () => `<div class="seg" role="group" aria-label="Duración">${[[4, 'Corta, 4 juegos'], [6, 'Media, 6'], [8, 'Larga, 8']].map(([v, t]) => `<button data-a="len" data-v="${v}" aria-pressed="${G.len === v}">${t}</button>`).join('')}</div>`;
function paseo(i, my) {
  const ab = C.open(G), lob = G.ph === 'lobby', pl = salon === 'plano';
  const st = salon === 'listo' ? '' : pl ? `<div class="pick">${Object.keys(C.GAMES).map(g => { const ok = ab.includes(g), q = G.P.filter(p => p.t === g), h = `${g === 'ru' ? wheel(null) : ''}<b>${C.GAMES[g].n}</b><span>${!ok ? 'Se acaba de jugar' : q.length ? lista(q.map(p => p.id === me ? 'Tú' : esc(p.n))) : TXT[g]}</span>`; return ok ? `<button class="pk1 ${my.t === g ? 'mia' : ''}" style="${cover(g)}" data-a="ir" data-v="${g}">${h}</button>` : `<div class="pk1 used" style="${cover(g)}">${h}</div>`; }).join('')}</div>` : '<p class="abre">Abriendo las puertas…</p>';
  if (my.t) {
    const H = G.P.filter((p, k) => !p.b && !away(k)), f = H.filter(p => p.t !== my.t).map(p => esc(p.n)), c = '<b id="cta"></b>';
    const m = G.P.length < 2 ? 'Falta alguien con quien jugar.' : !f.length ? `Estáis todos. Empieza en ${c}` : cita() === my.t ? `Falta ${lista(f)}. Empieza en ${c}` : `Esperando a ${lista(f)} ${IR[my.t].replace(/^a/, 'en').replace('enl', 'en el')}.`;
    return [st, `<p class="msg">${m}</p>${lob ? largo() : ''}<div class="row" style="margin-top:9px">${lob && G.P.length < 4 ? btn('bot', 'Añadir bot', 'alt') : ''}${btn('up', 'Levantarme', 'alt')}</div>${phr()}`];
  }
  const nav = `<div class="nav" role="group" aria-label="Ir a una mesa">${Object.keys(C.GAMES).map(g => { const n = G.P.filter(p => p.t === g).length; return `<button data-a="ir" data-v="${g}" ${ab.includes(g) ? '' : 'disabled'}>${C.GAMES[g].n}${n ? `<i>${n}</i>` : ''}</button>`; }).join('')}</div>`;
  const a = !pl && cerca && ab.includes(cerca) ? btn('sienta', 'Sentarme ' + IR[cerca], '', `style="width:100%" data-v="${cerca}"`) : '';
  const fila = (t, L) => `<div class="nav" role="group" aria-label="${t}" style="grid-template-columns:repeat(${L.length},minmax(0,1fr));margin:0 0 9px">${L.map(([v, x]) => `<button data-a="hace" data-v="${v}">${x}</button>`).join('')}</div>`, q = !pl && G.P.find(p => p.id === junto);
  const ex = pl ? '' : (platanos ? `<button class="btn alt" style="width:100%;margin-bottom:9px" data-a="tira">Tirar piel de plátano<small>${platanos === 1 ? 'Queda una' : 'Quedan ' + platanos}</small></button>` : '') + (q ? fila('Con ' + esc(q.n), [['empuja', 'Empujar'], ['toca', 'Cosquillas'], ['duelo', 'Duelo de aura'], ...(Tienda.tiene('g.bofeton') ? [['bofeton', 'Bofetón']] : [])]) : '') + (bicho && !Mundo.jugando() ? `<button class="btn alt" style="width:100%;margin-bottom:9px" data-a="habla" data-v="${bicho}">${Tienda.FAUNA[bicho][2]}${Tienda.album.includes(bicho) ? '' : '<small>Nuevo</small>'}</button>` : '') + (lugar === 'bar' ? `<div class="phr" role="group" aria-label="Pedir en la barra" style="margin:0 -14px 9px">${[['bebe4', 'Capuchino Assassino'], ['bebe5', 'Chupito 6-7'], ['bebe6', 'Agua de Ohio'], ['bebe7', 'Batido sigma'], ['bebe8', 'Zumo Patapim'], ['bebe3', 'Ponche dudoso']].map(([v, x]) => `<button data-a="hace" data-v="${v}">${x}</button>`).join('')}</div>` : '') + (!pl && lugar === 'circo' ? `<button class="btn alt" style="width:100%;margin-bottom:9px" data-a="orig">${U.orig ? 'Quitar la canción de YouTube' : 'Poner la canción del vídeo'}</button>` : '') + (!pl && (U.gest || lugar === 'espejo' || lugar === 'circo') ? `<div class="phr" style="margin:0 -14px 9px">${[['sombrero', 'Sombrero'], ['saluda', 'Saludar'], ['seis', '6-7'], ['baila', 'Bailar'], ...Tienda.GESTOS.filter(g => g[0] !== 'bofeton' && Tienda.tiene('g.' + g[0]))].map(([v, x]) => `<button data-a="hace" data-v="${v}">${x}</button>`).join('')}</div>` : '');
  return [st, `${ex}${a || (ex ? '' : lob && G.P.length < 4 && !solo ? `<div class="row">${btn('invita', 'Invitar')}${btn('bot', 'Añadir bot', 'alt')}</div>` : `<p class="msg">${U.anduvo || pl ? 'Se juega donde os juntéis todos.' : 'Pulgar izquierdo para andar, derecho para mirar.'}</p>`)}${pl ? '<button class="tx" style="width:100%" data-a="tienda">Tienda</button>' : nav + `<div class="nav cin"><button data-a="sitio" data-v="bar">La barra</button><button data-a="sitio" data-v="espejo">Espejo</button><button data-a="sitio" data-v="circo">Payaso</button><button data-a="gest" aria-pressed="${!!U.gest}">Gestos</button><button data-a="tienda" class="ti">Tienda</button></div>`}`];
}

/* ================= efectos ================= */
const FX = { p: [], on: false };
function burst(kind, n, x, y, pw = 1) {
  if (calm.matches) return;
  const W = innerWidth, H = innerHeight, CF = ['#ffe9a6', '#b98d45', '#c5202c', '#4cc3ff', '#4fe39a', '#fff4dc'];
  for (let k = 0; k < n; k++) {
    const a = Math.random() * 6.283, v = (3 + Math.random() * 11) * pw;
    FX.p.push(kind === 'rain' ? { k: 1, x: Math.random() * W, y: -20 - Math.random() * H * .9, vx: Math.random() * 2 - 1, vy: 2 + Math.random() * 3, g: .015, r: 6 + Math.random() * 5, a, s: .04 + Math.random() * .08, c: CF[k % 6], l: 320 }
      : kind === 'coin' ? { k: 0, x: x * W, y: y * H, vx: Math.cos(a) * v * .8, vy: -Math.abs(Math.sin(a) * v) - 5, g: .42, r: 7 + Math.random() * 7, a, s: .15 + Math.random() * .25, l: 110 }
      : { k: 2, x: x * W, y: y * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .12, r: 2 + Math.random() * 5, a, s: 0, c: ['#fff3cf', '#ff3b3b', '#4f86ff', '#d9a441'][k % 4], l: 40 + Math.random() * 30 });
  }
  const c = $('fx'), d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d; FX.d = d; FX.on = true;
}
function fxStep() {
  if (!FX.on) return; const c = $('fx'), q = c.getContext('2d'); q.setTransform(FX.d, 0, 0, FX.d, 0, 0); q.clearRect(0, 0, innerWidth, innerHeight);
  FX.p = FX.p.filter(p => p.l-- > 0 && p.y < innerHeight + 30);
  for (const p of FX.p) {
    p.vy += p.g; p.x += p.vx; p.y += p.vy; p.a += p.s; if (p.k === 2) { p.vx *= .96; p.vy *= .96; }
    q.save(); q.translate(p.x, p.y); q.globalAlpha = Math.min(1, p.l / 18); const w = Math.abs(Math.cos(p.a));
    if (p.k === 0) { q.scale(Math.max(.12, w), 1); q.fillStyle = '#8a5413'; q.beginPath(); q.arc(0, 1.5, p.r, 0, 7); q.fill(); q.fillStyle = '#f0bf58'; q.beginPath(); q.arc(0, 0, p.r, 0, 7); q.fill(); q.fillStyle = '#ffe9a6'; q.beginPath(); q.arc(0, 0, p.r * .66, 0, 7); q.fill(); q.fillStyle = '#b98d45'; q.fillRect(-p.r * .14, -p.r * .4, p.r * .28, p.r * .8); }
    else if (p.k === 1) { q.rotate(p.a); q.scale(1, Math.max(.15, w)); const b = p.r * 1.7; q.fillStyle = '#c9c79c'; q.fillRect(-b, -b / 2, b * 2, b); q.strokeStyle = '#3f5a3c'; q.lineWidth = 1.2; q.strokeRect(-b + 2, -b / 2 + 2, b * 2 - 4, b - 4); q.fillStyle = '#3f5a3c'; q.beginPath(); q.arc(0, 0, b * .24, 0, 7); q.fill(); }
    else { q.fillStyle = p.c; q.beginPath(); q.arc(0, 0, p.r, 0, 7); q.fill(); }
    q.restore();
  }
  if (!FX.p.length) FX.on = false;
}
function flash(id, html, ms, st = '') { const o = $(id); if (o) o.remove(); const d = document.createElement('div'); d.id = id; d.style.cssText = st; d.innerHTML = html; document.body.append(d); setTimeout(() => d.remove(), ms); }

/* ================= sonido ================= */
let ac = null;
function beep(f, d = .08, t = 'triangle', v = .12, w = 0) {
  if (!U.snd || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + w;
  o.type = t; o.frequency.value = f; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d);
}
const TOC = {
  cae: () => { for (let i = 0; i < 9; i++) beep(1300 - i * 110, .05, 'sine', .09, i * .035); beep(70, .25, 'sine', .35, .34); beep(160, .08, 'square', .08, .35); }, piel: () => { beep(500, .06, 'sine', .12); beep(240, .1, 'sine', .14, .07); }, tiempo: () => { for (let i = 0; i < 10; i++) beep(900 - i * 80, .12, 'triangle', .1, i * .07); for (let i = 0; i < 5; i++) beep(1800, .03, 'square', .05, .8 + i); },
  mewing: () => { beep(3200, .25, 'sine', .03, .4); [220, 277, 330].forEach(f => beep(f, 1.2, 'sawtooth', .03, 1.2)); }, npc: () => { for (let i = 0; i < 12; i++) beep([660, 880, 660, 550][i % 4], .07, 'square', .05, i / 3); }, seis: () => [0, .27, .84, 1.11, 1.68, 1.95].forEach((w, i) => beep(i % 2 ? 392 : 330, .2, 'square', .06, .2 + w)),
  aura: () => { for (let i = 0; i < 9; i++) { beep(110, .3, 'sine', .22, i * .5); beep([587, 698, 880][i % 3], .16, 'square', .05, i * .5 + .25); } }, duelo: () => [196, 233, 294, 392].forEach((f, i) => beep(f, .3, 'sawtooth', .06, i * .12)), crash: () => { for (let i = 0; i < 18; i++) beep(300 + Math.random() * 700, .09, 'sawtooth', .06, .1 + i * .17); },
  pedo: () => { for (let i = 0; i < 16; i++) beep(105 - i * 3 + Math.random() * 26, .055, 'sawtooth', .15, .7 + i * .042); }, llora: () => { for (let i = 0; i < 6; i++) [640, 560, 470].forEach((f, j) => beep(f, .13, 'triangle', .07, .3 + i * .48 + j * .1)); },
  beso: () => { beep(1500, .05, 'sine', .14, .75); beep(2300, .09, 'sine', .12, .8); }, muerto: () => { [392, 370, 349, 262].forEach((f, i) => beep(f, i === 3 ? .9 : .28, 'triangle', .1, i * .26)); beep(60, .25, 'sine', .3, .72); },
  risa: () => { for (let i = 0; i < 12; i++) beep(i % 4 === 3 ? 0.1 : 420 - (i % 4) * 45, .1, 'square', .045, .25 + i * .19); }, gallina: () => { for (let i = 0; i < 14; i++) beep(i % 4 === 3 ? 900 : 560, i % 4 === 3 ? .2 : .06, 'square', .04, .2 + i * .24); },
  mangas: () => { beep(140, .1, 'square', .14, .42); beep(70, .2, 'sine', .3, .44); }, billetes: () => { for (let i = 0; i < 26; i++) beep(2400 + Math.random() * 1800, .02, 'square', .025, .3 + i * .12); }, bofeton: () => { beep(1900, .03, 'square', .16, .28); beep(420, .07, 'sawtooth', .16, .29); beep(120, .12, 'sine', .25, .3); },
};
const toque = k => TOC[k] ? TOC[k]() : k === 'empuja' ? (beep(75, .22, 'sine', .32), beep(190, .06, 'triangle', .12)) : k === 'toca' ? [0, .1, .2, .3, .4].forEach((w, i) => beep(620 + (i % 2) * 160, .06, 'triangle', .13, w)) : k.startsWith('bebe') ? [0, .09].forEach((w, i) => beep(2300 + i * 500, .3, 'sine', .05, .3 + w)) : 0;
const sfx = { chip: () => beep(900, .05), win: () => [440, 523, 659, 880, 1319].forEach((f, i) => beep(f, .5, 'sine', .12, i * .09)), lose: () => [260, 200].forEach((f, i) => beep(f, .22, 'sawtooth', .05, i * .14)), boom: () => { beep(1100, .35, 'sawtooth', .05); [720, 540, 720, 540].forEach((f, i) => beep(f, .24, 'square', .05, .2 + i * .24)); }, intro: () => [110, 131, 165, 220].forEach(f => beep(f, 1.5, 'sawtooth', .035)), turn: () => [660, 880].forEach((f, i) => beep(f, .1, 'sine', .15, i * .1)), card: () => beep(420, .04, 'square', .04) };
/* puntos: por jugar, por ganar y por acabar arriba. Aparte de las fichas */
function gana(i, s) {
  if (i < 0) return; let n = 0, t = '';
  if (G.ph === 'play' && s && s.k === 'res' && s.w[i] != null) { n = s.w[i] > 0 ? 25 + Math.min(50, s.w[i] / 20 | 0) : 10; }
  else if (G.ph === 'between' || G.ph === 'end') { const r = G.P.filter(p => C.net(p) > C.net(G.P[i])).length; n = G.ph === 'end' ? [200, 100, 60, 40][r] : [50, 30, 20, 10][r]; t = G.ph === 'end' ? ' por la partida' : ''; }
  else if (G.ph === 'ajuste' && G.v.includes(i)) { n = 30; t = ' de pésame'; }
  if (n) { Tienda.suma(n); setTimeout(() => flash('puntos', `+${n} puntos${t}`, 2200), 900); }
}
/* fiesta brainrot al ganar: el jazz se calla y vuelve luego */
let jaleo = 0; 
/* la canción del vídeo, con el reproductor de YouTube a la vista: no copiamos nada, la pone quien la publicó */
const CANCION = 'IdjOXRZ5Wmk'; let tv = null;
const orden = (f, ...a) => { try { tv.w.contentWindow.postMessage(JSON.stringify({ event: 'command', func: f, args: a }), 'https://www.youtube-nocookie.com'); } catch {} };
function tele() {
  const cerca = U.orig && U.snd && andando() && salon === 'listo', si = cerca && circo > 0;
  if (!si) { // al alejarse aguanta un momento, por si vuelve
    if (!tv) return; if (cerca) { if (!tv.ido) { tv.ido = Date.now(); setTimeout(tele, 1600); } if (Date.now() - tv.ido < 1500) return; }
    tv.d.remove(); tv = null; dirty = true; Mundo.lado = 0; return;
  }
  if (!tv) {
    const d = document.createElement('div'); d.id = 'tele'; d.innerHTML = `<iframe title="Payaso 67 en YouTube" width="200" height="200" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${CANCION}?autoplay=1&playsinline=1&loop=1&playlist=${CANCION}&enablejsapi=1&rel=0&origin=${encodeURIComponent(location.origin)}"></iframe>`;
    tv = { d, w: d.firstChild, on: 0, sono: 0, t: Date.now() }; setTimeout(() => { dirty = true; if (tv && !tv.sono && lugar === 'circo') flash('aviso', 'Dale al play para oír la canción', 3000); }, 5100); tv.w.addEventListener('load', () => { try { tv && tv.w.contentWindow.postMessage('{"event":"listening","id":1}', 'https://www.youtube-nocookie.com'); } catch {} }); document.body.append(d);
  }
  tv.ido = 0; Mundo.lado = lugar === 'circo' ? Math.max(0, Math.round(104 - Math.max(0, innerWidth - 420) / 2)) : 0;
  const v = Math.max(4, Math.round(circo * 100)); if (tv.on && tv.v !== v) { tv.v = v; orden('setVolume', v); }
}
addEventListener('message', e => { if (!tv || e.source !== tv.w.contentWindow || e.origin !== 'https://www.youtube-nocookie.com') return; try { const m = JSON.parse(e.data), s = m.info && m.info.playerState; if (s != null) { const on = s === 1 ? 1 : s === 3 ? tv.on : 0; if (on) tv.sono = 1; if (on !== tv.on) { tv.on = on; tv.v = -1; dirty = true; tele(); } } } catch {} });
const uno = L => { const q = bolsa.get(L.join()) || []; if (!q.length) q.push(...L.slice().sort(() => Math.random() - .5)); bolsa.set(L.join(), q); return q.pop(); }, bolsa = new Map(); // sin repetir hasta gastarlas todas
function fiesta(seg) { if (!ac || !U.snd || !window.Musica || !Musica.fiesta) return; const p = G.P[mySeat()]; Musica.fiesta(ac, p && p.sk === 'sahur' ? 'tung' : uno(Musica.ESTILOS), seg, .3, .35); jaleo = Date.now() + seg * 1000; setTimeout(() => dirty = true, seg * 1000 + 60); }
const calla = () => { if (ac && jaleo > Date.now() && Musica.calla) Musica.calla(ac); jaleo = 0; };
const seis7 = t => { flash('seis7', `<b>6</b><b>7</b><p>${t}</p>`, 2600); toque('seis'); };
/* duelo de aura: cinco segundos dándole al botón; cada móvil cuenta lo suyo y se lo dice al otro */
let duel = null, premio = 0;
function duelo(con) {
  const p = G.P.find(q => q.id === con); if (duel || !p || $('dlg').open || !andando()) return; const D = duel = { con, n: 0, su: p.b ? 16 + (Math.random() * 22 | 0) : null }, d = document.createElement('div'); d.id = 'duelo';
  d.innerHTML = `<p>Duelo de aura con <b>${esc(p.n)}</b></p><button type="button">¡Farmea!<small>Toca sin parar</small></button><i></i>`; document.body.append(d);
  const b = d.querySelector('button'); b.addEventListener('pointerdown', () => { if (D.fin) return; D.n = Math.min(70, D.n + 1); b.firstChild.data = '+' + fmt(D.n * 100); beep(300 + D.n * 14, .05, 'square', .05); }); b.addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); }); b.addEventListener('click', e => { if (!e.detail && !D.fin) D.n = Math.min(70, D.n + 1); });
  const cierra = () => { d.remove(); duel = null; }, manda = () => { if (!p.b && room && !solo && conn === 'on') room.move(['farmea', con, D.n]); };
  setTimeout(() => {
    D.fin = 1; if (!andando()) return cierra(); manda(); setTimeout(manda, 500); const t0 = Date.now(), v = setInterval(() => {
      if (D.su == null && Date.now() - t0 < 2500) return; clearInterval(v); cierra(); if (!andando()) return;
      const g = D.su == null ? 0 : D.n - D.su, t = D.su == null ? `${esc(p.n)} se ha rajado` : g > 0 ? `Ganas: +${fmt(D.n * 100)} de aura` : g < 0 ? `Pierdes: ${esc(p.n)} tiene más aura` : 'Empate de aura'; flash('aviso', t, 3000);
      if (g > 0) fiesta(3.5); else if (g < 0) sfx.lose(); if (g && Date.now() - premio > 60000) { premio = Date.now(); const n = g > 0 ? 25 : 5; Tienda.suma(n); flash('puntos', `+${n} puntos`, 2600); }
    }, 100);
  }, 5000);
}
/* los juegos de los bichos */
let platanos = 0; const premios = {};
const da = (k, n, seg = 60) => { if (Date.now() - (premios[k] || 0) < seg * 1000) return; premios[k] = Date.now(); Tienda.suma(n); flash('puntos', `+${n} puntos`, 2600); };
function juego(k, v) {
  if (k === 'cuenta') { flash('ban', v || '¡Ya!', 900); beep(v ? 440 : 880, v ? .12 : .4, 'square', .08); if (!v) pista('Pasa por los aros antes que él'); }
  else if (k === 'anillo') { beep(880 + v * 110, .15, 'square', .08); pista(`Aro ${v} de 4`); }
  else if (k === 'carrera') { pista(); dirty = true; if (v === 'gana') { flash('aviso', 'Le has ganado a un tiburón con zapatillas', 3200); da('carrera', 70); fiesta(4); } else if (v === 'dopado') { flash('aviso', 'Ganas, pero vas hasta arriba de capuchino', 3200); da('carrera', 35); fiesta(3); } else if (v === 'pierde') { flash('aviso', 'Tralalero: «Tres piernas, cero excusas»', 3200); sfx.lose(); } }
  else if (k === 'pista') { pista('El sombrero: ' + ['frío, frío', 'templado', 'caliente', '¡te quemas!'][v]); beep(300 + v * 200, .1, 'sine', .1); }
  else if (k === 'sombrero') { pista(); dirty = true; if (v) { flash('aviso', 'Patapim recupera su sombrero', 3000); da('sombrero', 70); fiesta(4); } else flash('aviso', 'Se acabó el tiempo. Patapim sigue calvo', 2800); }
}
function pista(t) { let d = $('pista'); if (!t) { if (d) d.remove(); return; } if (!d) { d = document.createElement('div'); d.id = 'pista'; document.body.append(d); } d.textContent = t; }
const espera = ms => new Promise(r => setTimeout(r, ms));
let panel = null;
function abrePanel(h) { if (panel || duel || $('dlg').open) return null; const d = panel = document.createElement('div'); d.className = 'panel'; d.innerHTML = `<div class="pcab"><b></b><button class="tx" type="button">Dejarlo</button></div>${h}`; d.querySelector('.tx').onclick = () => cierraPanel(d); document.body.append(d); return d; }
function cierraPanel(d) { d.remove(); if (panel === d) panel = null; }
const sigue = d => { if (panel !== d) return false; if (andando() && !G.P[mySeat()].t) return true; cierraPanel(d); return false; };
async function baile() { // Cappuccina hace los pasos y tú los repites
  const N = ['Izquierda', 'Derecha', 'Salto', 'Giro'], d = abrePanel(`<div class="pasos">${N.map((n, i) => `<button type="button" data-p="${i}">${n}</button>`).join('')}</div>`); if (!d) return;
  const B = [...d.querySelectorAll('[data-p]')], T = d.querySelector('b'), luz = async (i, ms) => { B[i].classList.add('on'); beep([330, 392, 523, 659][i], ms / 1000, 'triangle', .14); Mundo.paso(i); await espera(ms); B[i].classList.remove('on'); }, S = [Math.random() * 4 | 0, Math.random() * 4 | 0]; let bien = 0;
  for (let r = 1; r <= 5; r++) {
    S.push(Math.random() * 4 | 0); T.textContent = `Mira. Baile ${r} de 5`; await espera(700); for (const i of S) { if (!sigue(d)) return; await luz(i, 520 - r * 45); await espera(130); }
    T.textContent = 'Te toca'; let k = 0; const ok = await new Promise(res => { let t = 0; const v = setInterval(() => { if (!sigue(d)) { clearInterval(v); res(null); } else if (++t > 40) { clearInterval(v); res(false); } }, 200); B.forEach((b, i) => { b.onpointerdown = () => { t = 0; luz(i, 160); if (i !== S[k]) { clearInterval(v); res(false); } else if (++k === S.length) { clearInterval(v); res(true); } }; b.onclick = e => { if (!e.detail) b.onpointerdown(); }; }); });
    B.forEach(b => { b.onpointerdown = b.onclick = null; }); if (ok === null) return; if (!ok) break; bien = r; T.textContent = uno(['Qué arte', 'Con espuma', 'Divino', 'Eso es rizz']); await espera(500);
  }
  if (!sigue(d)) return; cierraPanel(d); if (bien) da('baile', bien === 5 ? 100 : bien * 12); flash('aviso', bien === 5 ? 'Cappuccina quiere casarse contigo' : bien ? `Aguantas ${bien} de 5 bailes` : 'Dos pies izquierdos', 3000); if (bien === 5) fiesta(5); else if (!bien) sfx.lose();
}
let racha = 0;
async function trile() { // tres vasos y una bola: se puede seguir con la vista, y cada vez va más rápido
  const d = abrePanel(`<div class="vasos">${[0, 1, 2].map(i => `<button type="button" aria-label="Vaso ${i + 1}" disabled><i></i><span></span></button>`).join('')}</div><div class="nav" style="grid-template-columns:repeat(3,1fr)">${[20, 50, 100].map(n => `<button type="button" data-n="${n}" ${Tienda.pts < n ? 'disabled' : ''}>${n} puntos</button>`).join('')}</div>`); if (!d) return;
  const T = d.querySelector('b'), V = [...d.querySelectorAll('.vasos button')], pos = [0, 1, 2], pinta = () => V.forEach((v, i) => { v.style.transform = `translateX(${pos[i] * 100}%)`; }); pinta(); T.textContent = 'Si aciertas, doblas. ¿Cuánto?';
  const n = await new Promise(r => { d.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => r(+b.dataset.n); }); const v = setInterval(() => { if (!sigue(d)) { clearInterval(v); r(0); } }, 300); }); if (!n || !sigue(d)) return; d.querySelector('.nav').remove(); Tienda.suma(-n);
  const b = Math.random() * 3 | 0; V[b].classList.add('bola'); T.textContent = 'La bola está aquí'; V[b].classList.add('alza'); await espera(900); V[b].classList.remove('alza'); await espera(300); T.textContent = 'No la pierdas de vista';
  const ms = Math.max(170, 420 * .84 ** racha); d.style.setProperty('--ms', ms + 'ms'); for (let k = 0; k < 6 + Math.min(8, racha * 2); k++) { const x = Math.random() * 3 | 0, y = (x + 1 + (Math.random() * 2 | 0)) % 3; [pos[x], pos[y]] = [pos[y], pos[x]]; pinta(); beep(200 + Math.random() * 80, .05, 'triangle', .1); await espera(ms + 40); }
  T.textContent = '¿Dónde está?'; const e = await new Promise(r => { V.forEach((v, i) => { v.disabled = false; v.onclick = () => r(i); }); const t = setInterval(() => { if (panel !== d) { clearInterval(t); r(-1); } }, 300); });
  if (e < 0) return; V.forEach(v => { v.disabled = true; }); V[e].classList.add('alza'); if (e === b) { racha++; Tienda.suma(n * 2); T.textContent = `Ganas ${n} puntos`; sfx.win(); } else { racha = 0; T.textContent = `Bobrito se queda ${n} puntos`; sfx.lose(); await espera(500); V[b].classList.add('alza'); }
  await espera(1700); cierraPanel(d); dirty = true;
}
let tiempoT = 0;
const TRATO = {
  cappuccina: baile, bobrito: trile, tralalero: () => { if (Mundo.carrera()) dirty = true; }, patapim: () => { if (Mundo.busca()) { dirty = true; } },
  bananini: () => { platanos = 3; dirty = true; }, lirili: () => { const f = Math.ceil((45000 - Date.now() + tiempoT) / 1000); if (f > 0) return flash('aviso', `Lirili descansa. Vuelve en ${f} s`, 2200); if (Mundo.tiempo()) { tiempoT = Date.now(); jaleo = Date.now() + 5000; toque('tiempo'); setTimeout(() => dirty = true, 5100); flash('aviso', 'Tiempo parado: cinco segundos', 2600); } },
};
let ropaT = 0;
function ponRopa(ya) { const p = G.P[mySeat()]; if (!p || (p.sk || '') === Tienda.sk || (!ya && Date.now() - ropaT < 4000)) return; ropaT = Date.now(); send({ t: 'sk', v: Tienda.sk }); }
const retratos = {};
function tienda(v) {
  if (v) U.secc = v; const g = U.secc === 'g', L = g ? Tienda.GESTOS : [['', 'Tu traje de siempre', 0], ...Tienda.SKINS], a = (G.P[mySeat()] || { a: U.av }).a;
  const h = `<h2>La tienda</h2><p>Tienes <b>${fmt(Tienda.pts)} puntos</b>. Se ganan jugando y no tocan tus fichas.</p><div class="seg" role="group" aria-label="Sección"><button data-a="secc" data-v="s" aria-pressed="${!g}">Skins</button><button data-a="secc" data-v="g" aria-pressed="${g}">Animaciones</button></div><div class="${g ? 'lis' : 'esc'}">${L.map(([k, n, c]) => {
    const id = (g ? 'g.' : 's.') + k, mio = !k || Tienda.tiene(id), foto = g || salon !== 'listo' ? '' : `<img alt="" width="132" height="176" src="${retratos[a + k] ||= Mundo.retrato(a, k)}">`;
    const b = !mio ? `<button data-a="compra" data-v="${id}" ${Tienda.pts < c ? 'disabled' : ''}>${Tienda.pts < c ? `Faltan ${fmt(c - Tienda.pts)}` : `${fmt(c)} puntos`}</button>` : g ? (k === 'bofeton' || salon !== 'listo' || !andando() ? '<span>Tuya</span>' : `<button data-a="prueba" data-v="${k}">Hacerla</button>`) : Tienda.sk === k ? '<span>Puesta</span>' : `<button data-a="viste" data-v="${k}">Ponérmela</button>`;
    return `<div>${foto}<b>${n}${g && k === 'bofeton' ? '<small>Acércate a alguien</small>' : ''}</b>${b}</div>`; }).join('')}</div>${salon === 'plano' ? '<p>Sin 3D no ves las skins, pero los demás sí te las ven.</p>' : ''}<button class="btn alt" style="width:100%;margin-top:14px" data-a="close">Cerrar</button>`;
  if ($('dlg').open) { const y = $('dlg').scrollTop; $('dlgb').innerHTML = h; $('dlg').scrollTop = v ? 0 : y; } else dlg(h);
}
let sk = '';
function sounds() {
  const s = G.s, i = mySeat(), k = [G.mid, G.ph, G.blk, G.sub, s && s.k, s && G.game === 'pk' && s.t === i && s.tn].join('|');
  if (k === sk) return; const first = !sk; sk = k; if (first) return; if (!(G.ph === 'end' || (s && s.k === 'res'))) calla();
  gana(i, s);
  if (G.ph === 'ajuste') { ajusteSon(); return; }
  if (G.ph === 'end') { sfx.win(); fiesta(10); burst('rain', 90); setTimeout(() => burst('coin', 40, .5, .45, 1.2), 500); return; }
  if (!s || G.ph !== 'play') return;
  if (G.sub === 1 && blkS !== G.mid + G.blk) { blkS = G.mid + G.blk; sfx.intro(); flash('splash', `${G.game === 'ru' ? wheel(null) : ''}<h2>${C.GAMES[G.game].n}</h2><p>Juego ${G.blk} de ${G.len}</p>`, calm.matches ? 1000 : 1900, cover(G.game)); }
  if (s.k === 'spin') for (let t = 0, d = .07; t < 5; t += d, d *= 1.075) beep(1500, .02, 'square', .035, t);
  if (s.k === 'res') {
    if (G.game === 'cr' && !s.all && Object.keys(s.b).length) { sfx.boom(); burst('spark', 36, .5, .7, 1.1); }
    const w = s.w[i], won = w > 0 && !(G.game === 'cr' && !s.o[i]);
    if ((G.game === 'ru' && (s.n === 6 || s.n === 7)) || (G.game === 'cr' && !s.all && s.m >= 6 && s.m < 8)) seis7(G.game === 'ru' ? 'Ha salido el ' + s.n : 'Os pillan en ×' + s.m.toFixed(2).replace('.', ','));
    else if (i >= 0 && w && /67/.test(G.P[i].ch)) { Tienda.suma(67); seis7(`Tienes ${fmt(G.P[i].ch)} fichas: +67 puntos`); }
    if (won) { sfx.win(); fiesta(Math.min(5, 3 + w / 250)); burst('coin', Math.min(70, 16 + w / 12), .5, .5); if (G.game !== 'cr') flash('ban', `${sg(w)}<small>${w >= 500 ? uno(['Aura infinita', 'Sigma del club', 'Los has mogueado']) : uno(['+1.000 de aura', 'Facto', 'Cocinaste'])}</small>`, 1700); } else if (w < 0 && G.game !== 'cr') { sfx.lose(); flash('aviso', uno(['−1.000 de aura', 'Skill issue', 'Eso ha sido muy Ohio', 'Te han cobrado la tasa Fanum', 'Momento NPC']), 1700); }
  }
  else if (G.game === 'pk' && s.k === 'bet' && s.t === i) { sfx.turn(); try { navigator.vibrate && navigator.vibrate(60); } catch {} }
  else if (s.k === 'bet' && G.game !== 'pk') sfx.turn(); else sfx.card();
}
let blkS = '';

/* ================= vista ================= */
function set(el, h) { if (el._h === h) return false; el._h = h; el.innerHTML = h; return true; }
const btn = (a, t, c = '', x = '') => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
const phr = () => `<div class="phr">${PHR.map((p, i) => `<button data-a="em" data-v="${i}">${p}</button>`).join('')}</div>`;
const rk = () => [G.mid, G.blk, G.sub, G.ph === 'ajuste'].join('.');
const chips = (sel) => [10, 50, 100, 500].map(v => `<button class="chip v${v}" data-a="chip" data-v="${v}" ${sel ? `aria-pressed="${U.chip === v}"` : `aria-label="Añadir ${v}"`}>${v}</button>`).join('');
const total = () => U.rb.reduce((a, e) => a + e[1], 0);

function render() {
  const i = mySeat(), my = G.P[i], s = G.s, inG = G.ph !== 'lobby' && (solo || (U.on && conn !== 'off'));
  liga(); sounds(); if (my && (solo || conn === 'on')) ponRopa(); if (my && inG) despierto();
  if (U.rk !== rk()) { U.rk = rk(); if (U.rb.length) U.prev = U.rb; U.rb = s && G.game === 'ru' && s.b[i] ? copy(s.b[i]) : []; U.bet = my ? Math.min(my.ch, U.lb || 50) : 0; U.tn = 0; for (const k in seen) delete seen[k]; }
  const g = C.GAMES[G.game], pasea = andando(), aj = inG && G.ph === 'ajuste', viva = (pasea || aj) && salon === 'listo'; if ((pasea || aj) && !salon) abreSalon(); alSalon(i, viva); document.body.classList.toggle('paseo', viva); document.body.dataset.f = G.ph;
  const cv = pasea && salon === 'listo' && U.snd ? circo : 0; tele();
  if (ac && window.Musica) { Musica.toca(ac, !U.snd || (!my && !solo) || aj || cv > .3 || jaleo > Date.now() ? 0 : pasea ? cv ? .1 : .2 : .07); if (Musica.circo) Musica.circo(ac, jaleo > Date.now() || (tv && (tv.sono || Date.now() - tv.t < 5000)) ? 0 : cv); }
  $('ttl').textContent = G.ph === 'play' && g ? `${g.n} ${G.sub}/${g.r}` : inG && G.ph !== 'end' ? `Juego ${G.blk} de ${G.len}` : pasea && !solo ? 'Sala ' + code : 'Casino de cuatro';
  $('quit').hidden = !my && !solo && conn !== 'on'; const gone = G.P.every((p, k) => p.b || away(k)); $('rst').hidden = !(solo || conn === 'on') || !G.P.length || (!my && !gone) || (!inG && !G.P.some((p, k) => p.b || away(k))); $('snd').setAttribute('aria-pressed', U.snd);
  const N = $('note'); N.hidden = !(solo || (conn === 'wait' && room && inG));
  set(N, solo ? `Modo práctica. <button data-a="room">Volver al inicio</button>` : 'Reconectando con la sala…');
  set($('seats'), (inG || pasea) && G.ph !== 'end' && !aj ? seats(i) : '');
  const [st, dk] = pasea ? paseo(i, my) : !inG ? lobby(i, my) : ({ pick: mirando, ajuste, between, end, play })[G.ph](i, my);
  document.body.dataset.g = pasea ? 'salon' : !inG ? 'lobby' : G.ph === 'end' ? 'fin' : aj ? 'ajuste' : G.ph === 'play' ? G.game : ''; $('ttl').style.opacity = inG || pasea ? 1 : 0;
  const S = $('stage'), D = $('dock'), top = S.scrollTop;
  if (set(S, st)) S.scrollTop = top;
  if (set(D, dk)) {
    const n = $('name'); if (n) n.value = U.name; const cd = $('code'); if (cd) cd.value = U.code;
    document.querySelectorAll('.avs button').forEach((b, k) => b.setAttribute('aria-pressed', k === U.av));
    const r = $('raise'); if (r) { r.value = U.raise; r.nextElementSibling.textContent = fmt(U.raise); }
  }
}
const shown = []; // fichas que se ven: corren hacia la cifra real
function count() {
  G.P.forEach((p, i) => { const a = shown[i]; if (a === p.ch) return; const d = p.ch - (a ?? p.ch), n = Math.abs(d) < 2 || calm.matches ? p.ch : Math.round(a + d * .14 + Math.sign(d)); shown[i] = n; const el = document.querySelector(`[data-n="${i}"]`); if (el) el.textContent = fmt(n); });
}
function seats(me_) {
  const s = G.s, ord = G.P.map((p, i) => i).sort((a, b) => C.net(G.P[b]) - C.net(G.P[a]));
  return G.P.map((p, i) => {
    let e = '', c = ''; const b = bubbles[p.id];
    if (G.ph === 'pick' || G.ph === 'lobby') { e = p.t ? C.GAMES[p.t].n : p.b ? 'Bot' : 'Paseando'; if (p.t) c = 'turn'; }
    else if (G.ph === 'between') { e = G.ok[i] ? 'Listo' : ''; }
    else if (s) {
      if (s.k === 'res' && s.w[i] != null) e = `<span class="${cls(s.w[i])}">${sg(s.w[i])}</span>`;
      else if (G.game === 'pk') { if (s.f[i]) { e = 'No va'; c = 'out'; } else e = esc(s.la[i] || (s.sb[i] ? fmt(s.sb[i]) : '')); if (s.t === i) { c = 'turn'; if (!s.la[i] || s.sb[i]) e = s.sb[i] ? 'Lleva ' + fmt(s.sb[i]) : i === me_ ? 'Tu turno' : 'Su turno'; } }
      else if (G.game === 'cr' && s.o[i]) e = `<span class="up">×${s.o[i].toFixed(2).replace('.', ',')}</span>`;
      else if (s.k === 'bet') e = s.ok[i] ? 'Listo' : G.game === 'ru' && (s.b[i] || []).length ? 'Apostando' : 'Pensando';
      else if (G.game === 'ru') e = fmt((s.b[i] || []).reduce((x, y) => x + y[1], 0)); else e = s.b[i] ? 'Va con ' + fmt(s.b[i]) : 'No juega';
    }
    if (away(i)) { e = 'Ausente'; c += ' out'; }
    const r = ord.indexOf(i) + 1;
    return `<div class="st ${c}" style="${img(p.a)};--r:${COL[i]}"><span class="rk r${r}">${r}</span><b>${i === me_ ? 'Tú' : esc(p.n)}</b><div class="ch" data-n="${i}">${fmt(shown[i] ?? p.ch)}</div><em>${e || (p.d ? 'Debe ' + fmt(p.d) : '')}</em>${b && b.at ? `<span class="bub">${esc(b.t)}</span>` : ''}</div>`;
  }).join('');
}
const joinForm = t => `<input id="name" maxlength="12" placeholder="Tu apodo" aria-label="Tu apodo" autocomplete="off" enterkeyhint="done"><div class="avs">${AV.map((a, k) => `<button data-a="av" data-v="${k}" aria-label="${a}">${av(k)}</button>`).join('')}</div>${btn('join', t, '', 'style="width:100%"')}`;
function lobby(i, my) {
  const ch = k => { const p = G.P[k]; return p ? `<div class="pc in" style="${img(p.a)};box-shadow:0 0 0 2.500px ${COL[k]},0 0 0 4px #1b0c0f,0 10px 18px #000a"><b>${esc(p.n)}</b>${my && k !== i && (p.b || away(k)) ? `<button class="x" data-a="kick" data-id="${esc(p.id)}" aria-label="Quitar a ${esc(p.n)}"></button>` : ''}</div>` : '<div class="pc bk0"><b>Libre</b></div>'; };
  const f = 4 - G.P.length;
  let st = `<div class="hero"><div class="sign"><h2>Casino</h2><p>de cuatro</p></div>${solo || !code ? '' : `<button class="cod" data-a="copia" aria-label="Copiar el enlace de la sala ${code}"><small>${U.cop > Date.now() ? 'Enlace copiado' : 'Código de sala'}</small><b>${code}</b></button>`}<p class="pill">${!G.P.length ? 'Pasa, te esperábamos' : f > 1 ? `Faltan ${f}` : f ? 'Falta uno' : 'Mesa completa'}</p><div class="fan4">${[0, 1, 2, 3].map(ch).join('')}</div></div>`;
  const T = {}; for (const d of U.liga) if (Array.isArray(d.r)) d.r.forEach((x, k) => { if (!x || x.b) return; const q = String(x.n).toLowerCase(), t = T[q] ||= { n: x.n, w: 0, g: 0, b: -1e9 }; t.g++; if (!k) t.w++; t.b = Math.max(t.b, +x.net || 0); });
  const L = Object.values(T).sort((a, b) => b.w - a.w || b.b - a.b).slice(0, 8);
  st += pal(L);
  if (!solo && conn === 'home') return home(L);
  if (!solo && conn !== 'on') return [st, conn === 'wait' ? `<p class="msg">${Date.now() - born > 9000 ? 'Sigo sin conexión. Mira si tienes internet; algunas wifis de clase o del trabajo bloquean el juego, prueba con datos móviles.' : 'Entrando en la sala ' + code + '…'}</p>${btn('salir', 'Volver al inicio', 'alt', 'style="width:100%"')}` : `<p class="msg">Este navegador no puede conectarse. Abre el enlace en Chrome o Safari.</p>${btn('salir', 'Volver al inicio', '', 'style="width:100%"')}`];
  return [st, G.P.length < 4 || G.P.some(p => p.b) ? joinForm('Entrar al salón') : '<p class="msg">Ya sois cuatro en esta sala. Puedes mirar la partida.</p>'];
}
const sitDock = my => my ? phr() : G.P.length < 4 || G.P.some(p => p.b) ? joinForm(G.P.length < 4 ? 'Entrar al salón' : 'Sentarme en lugar de un bot') : '<p class="msg">Estás mirando la partida.</p>';
function mirando(i, my) { // quien aún no tiene sitio y llega entre dos juegos
  return [`<h2 class="big">Eligiendo mesa</h2><p class="hint" style="text-align:center;padding:0 20px">Los demás pasean por el salón. ${G.P.length < 4 || G.P.some(p => p.b) ? 'Entra y únete.' : ''}</p>`, sitDock(my)];
}
function ranks(delta) {
  const L = G.P.map((p, i) => [p, i]).sort((a, b) => C.net(b[0]) - C.net(a[0])), M = Math.max(1, ...L.map(x => C.net(x[0])));
  return `<div class="rank">${L.map(([p, i], k) => `<div>${av(p.a, COL[i])}<b>${esc(p.n)}${delta ? `<small class="${cls(C.net(p) - p.bs)}">${sg(C.net(p) - p.bs)}</small>` : `<small class="ti">${['Don, aura infinita', 'Consigliere sigma', 'Capo, le falta rizz', 'NPC'][k]}</small>`}</b><span class="tot">${fmt(C.net(p))}</span><div class="bar"><i style="width:${Math.max(1, C.net(p) / M * 100)}%;background:${COL[i]}"></i></div></div>`).join('')}</div>`;
}
/* alguien se queda sin fichas: Tung Tung Tung Sahur y los policías Seis y Siete saldan la cuenta, y la familia le despide */
function ajuste(i) {
  const V = G.v.map(k => G.P[k]).filter(Boolean), uno = V.length < 2, tu = G.v.includes(i), n = lista(V.map(p => esc(p.n)));
  return [`<div class="adios ${salon === 'listo' ? '' : 'ya'}"><div class="fotos">${V.map(p => `<div class="pc" style="${img(p.a)}"></div>`).join('')}</div><h2>${n}</h2><p class="dep">${uno ? 'Descansa' : 'Descansad'} en paz</p><p>${uno ? 'Te has jugado' : 'Os habéis jugado'} hasta la última ficha, y con elegancia. Esta noche el club baja las luces, la banda toca más despacio y ${uno ? 'tu copa se queda llena en la barra' : 'vuestras copas se quedan llenas en la barra'}.</p><p>La familia nunca olvida a los suyos.</p><p class="fir">Tung Tung Tung Sahur</p><small>${tu ? `Vuelves como tu primo, con ${C.LOAN} fichas prestadas.` : uno ? `Su primo hereda la silla y una deuda de ${C.LOAN} fichas.` : `Sus primos heredan las sillas y una deuda de ${C.LOAN} fichas cada uno.`}</small></div>`, ''];
}
function ajusteSon() { // solo suena lo que aún no ha pasado
  const t = Math.max(0, (hostNow() - G.t0) / 1000), a = (s, f) => { if (s >= t) f(s - t); };
  for (let k = 0; k < 6; k++) a(.2 + k * .38, w => beep(70, .09, 'sine', .16, w)); for (const q of [1.2, 1.5, 1.8, 5.04, 5.42, 5.8]) a(q, w => { beep(q < 3 ? 300 : 230, .16, 'sine', .32, w); beep(q < 3 ? 610 : 470, .06, 'triangle', .16, w); }); // tung, tung, tung
  a(2.7, w => [98, 117, 147].forEach(f => beep(f, 2.2, 'sawtooth', .035, w)));
  for (let k = 0; k < 13; k++) a(5.2 + k * .1, w => { beep(95 + Math.random() * 40, .09, 'square', .13, w); beep(1700 + Math.random() * 900, .03, 'sawtooth', .05, w); });
  a(6.4, w => beep(48, .35, 'sine', .3, w)); for (const s of [7.6, 9.6]) a(s, w => [[262, .13], [524, .06], [629, .045], [786, .03]].forEach(([f, v]) => beep(f, 2.6, 'sine', v, w)));
  if (G.v.includes(mySeat())) setTimeout(() => { try { if (G.ph === 'ajuste') navigator.vibrate && navigator.vibrate([60, 40, 60, 40, 60, 40, 200]); } catch {} }, Math.max(0, 5200 - t * 1000));
}
function between(i, my) {
  const L = G.P.slice().sort((a, b) => C.net(b) - C.net(a)), debt = G.P.filter(p => p.d);
  return [`<h2 class="big" style="font-size:32px">${esc(L[0].n)} manda</h2><p class="hint" style="text-align:center">Tras ${C.GAMES[G.game].n.replace(/^[RBP]/, x => x.toLowerCase())}, juego ${G.blk} de ${G.len}</p>${ranks(true)}${debt.length ? `<p class="hint" style="padding:4px 16px 14px">Ya descontados los préstamos: ${debt.map(p => esc(p.n) + ' debe ' + fmt(p.d)).join(', ')}.</p>` : ''}`,
    my ? (G.ok[i] ? '<p class="msg">Esperando a los demás…</p>' : btn('ready', G.blk < G.len ? 'Volver al salón' : 'Ver el podio', '', 'style="width:100%"')) + phr() : sitDock(my)];
}
function end(i, my) {
  const L = G.P.map((p, k) => [p, k]).sort((a, b) => C.net(b[0]) - C.net(a[0])), O = [1, 0, 2];
  const hit = L.slice().sort((a, b) => b[0].mx - a[0].mx)[0][0], deb = L.slice().sort((a, b) => b[0].d - a[0].d)[0][0];
  return [`<div class="fin"><h2 class="big">Gana ${esc(L[0][0].n)}</h2><div class="pod">${O.map(k => L[k] ? `<div class="p${k + 1}"><div class="pc" style="${img(L[k][0].a)}"></div><p><span>${k + 1}</span>${esc(L[k][0].n)}<br>${fmt(C.net(L[k][0]))}</p></div>` : '<div></div>').join('')}</div></div><div style="background:var(--deep);flex:1 0 auto">${ranks(false)}<div class="aw">${hit.mx > 0 ? `<p>Mejor golpe: <b>${esc(hit.n)}</b>, ${sg(hit.mx)} de una vez.</p>` : ''}${deb.d ? `<p>Le debe favores a la familia: <b>${esc(deb.n)}</b>, ${fmt(deb.d)} en préstamos.</p>` : ''}</div></div>`,
    my ? btn('stop', 'Otra partida', '', 'style="width:100%"') + phr() : sitDock(my)];
}
function play(i, my) {
  const [st, dk] = ({ ru: vRu, bj: vBj, cr: vCr, pk: vPk })[G.game](i, my, G.s); return [st, my ? dk : sitDock(my)];
}
const winsL = s => `<div class="wins">${G.P.map((p, i) => [p, i]).filter(([, i]) => s.w[i] != null).sort((a, b) => s.w[b[1]] - s.w[a[1]]).map(([p, i]) => `<div>${av(p.a, COL[i])}<b>${esc(p.n)}</b><span class="${cls(s.w[i])}">${sg(s.w[i])}</span></div>`).join('') || '<p class="msg">Nadie apostó.</p>'}</div>`;

function vRu(i, my, s) {
  if (s.k === 'bet') {
    const cell = (c, t, k = '') => { const m = U.rb.find(e => e[0] === c), o = G.P.map((p, j) => j).filter(j => j !== i && (s.b[j] || []).some(e => e[0] === c)); return `<button class="${k}" data-a="rb" data-v="${c}">${t}${m ? `<span class="tok chip ${chipCls(m[1])}">${m[1] >= 1000 ? (m[1] / 1000).toFixed(1).replace('.0', '').replace('.', ',') + 'k' : m[1]}</span>` : ''}${o.length ? `<span class="dots">${o.map(j => `<i style="background:${COL[j]}"></i>`).join('')}</span>` : ''}</button>`; };
    let b = cell('n0', '0', 'z');
    for (let r = 0; r < 6; r++) { for (let k = 1; k < 7; k++) { const n = r * 6 + k; b += cell('n' + n, n, C.RED.has(n) ? 'R' : 'B'); } if (r % 2 === 0) b += cell('d' + (r / 2 + 1), ['1–12', '13–24', '25–36'][r / 2], 'd'); }
    b += `<div class="outs">${cell('l', '1–18')}${cell('e', 'Par')}${cell('r', 'Rojo', 'R')}${cell('b', 'Negro', 'B')}${cell('o', 'Impar')}${cell('h', '19–36')}</div>`;
    const ok = s.ok[i], t = total();
    return [`<div class="rw">${wheel(s.n)}${s.n != null ? `<span class="last">Salió ${s.n}</span>` : ''}</div><div class="board">${b}</div>`,
      ok ? `<p class="msg">Apostado ${fmt(t)}. Esperando a los demás…</p>${btn('rok', 'Cambiar apuesta', 'alt', 'style="width:100%" data-v="0"')}` :
        `<div class="chips">${chips(true)}${t ? '<button class="tx" data-a="rundo">Deshacer</button><button class="tx" data-a="rclr">Borrar</button>' : U.prev.length ? '<button class="tx" data-a="rprev">Repetir apuesta</button>' : ''}</div>${btn('rok', t ? `Jugar ${fmt(t)}<small>Te quedan ${fmt((my ? my.ch : 0) - t)}</small>` : 'Pasar esta tirada', t ? '' : 'alt', 'style="width:100%" data-v="1"')}`];
  }
  if (s.k === 'spin') return [`<div class="rw full">${wheel(s.n, 'spin')}</div><h2 class="big" style="font-size:32px">No va más</h2>`, `<p class="msg">${(s.b[i] || []).length ? 'Llevas ' + fmt((s.b[i]).reduce((a, e) => a + e[1], 0)) + ' en juego' : 'No juegas esta tirada'}</p>${phr()}`];
  return [`<div class="rw">${wheel(s.n)}</div><div class="num" style="background:${ncol(s.n)}">${s.n}</div>${winsL(s)}`, phr()];
}
const betDock = (a, my, cash, extra = '') => `${extra}<div class="chips">${chips(false)}<button class="chip all" data-a="allin">Todo</button><button class="tx" data-a="bclr">Borrar</button></div>${btn(a, U.bet >= C.MIN ? `${cash} ${fmt(U.bet)}<small>de ${fmt(my ? my.ch : 0)}</small>` : 'Pon al menos ' + C.MIN, '', `style="width:100%" ${U.bet >= C.MIN ? '' : 'disabled'}`)}`;

function vBj(i, my, s) {
  const lab = h => h.x === 2 ? 'Se pasa' : h.x === 3 ? 'Blackjack' : (v => v.soft && !h.x ? `${v.t - 10} o ${v.t}` : v.t)(C.bjVal(h.c));
  const D = `<section class="sec"><h2>Banca</h2><div class="cs md">${s.D.length ? cards('D', s.D) + (s.D.length < 2 ? card(-1) : '') : card(null) + card(null)}</div>${s.D.length ? `<span class="val">${C.bjVal(s.D).t > 21 ? 'Se pasa' : C.bjVal(s.D).t}</span>` : ''}</section>`;
  const O = `<div class="oth">${G.P.map((p, j) => j).filter(j => j !== i).map(j => `<div><b>${esc(G.P[j].n)}</b>${s.H[j] ? s.H[j].map((h, q) => `<div class="cs ov sm">${cards('o' + j + q, h.c)}</div>${lab(h)}`).join('') : `<br>${s.ok[j] ? 'Apuesta ' + fmt(s.b[j]) : s.k === 'bet' ? 'Pensando' : 'No juega'}`}</div>`).join('')}</div>`;
  const H = s.H[i], cur = H && H.find(h => !h.x);
  const M = H ? `<section class="sec grow"><div class="hands">${H.map((h, q) => `<div class="${H.length > 1 && h === cur ? 'cur' : ''}"><div class="cs ${h.c.length > 3 || H.length > 1 ? 'ov' : ''} ${H.length > 1 ? 'md' : 'lg'}">${cards('m' + q, h.c)}</div><span class="val">${lab(h)}</span></div>`).join('')}</div>${s.k === 'res' && s.w[i] != null ? `<p class="res ${cls(s.w[i])}">${s.w[i] ? sg(s.w[i]) : 'Empate'}</p>` : ''}</section>`
    : `<section class="sec grow"><svg class="arc" viewBox="0 0 360 74" aria-hidden="true"><path id="ar" d="M10 10Q180 84 350 10" fill="none"/><text><textPath href="#ar" startOffset="50%">Blackjack paga 3 a 2</textPath></text></svg>${s.k === 'bet' && my ? `<div class="spot">${(s.ok[i] ? s.b[i] : U.bet) ? stack(s.ok[i] ? s.b[i] : U.bet) : ''}</div><p class="amt" style="margin-top:8px">${fmt(s.ok[i] ? s.b[i] : U.bet)}</p>` : ''}<p class="hint">${s.k === 'bet' && my ? s.ok[i] ? 'Apuesta puesta' : 'Tu apuesta' : my ? 'No juegas esta mano' : ''}</p></section>`;
  let dk = phr();
  if (s.k === 'bet') dk = s.ok[i] ? `<p class="msg">Esperando a los demás…</p>${phr()}` : betDock('bb', my, 'Apostar');
  else if (s.k === 'play') { const o = i >= 0 && C.bjCan(G, i), d = pending() ? 'disabled' : ''; dk = o ? `<div class="row bjb">${btn('bh', 'Pedir', '', 'data-v="h" ' + d)}${btn('bh', 'Plantarse', 'lt', 'data-v="s" ' + d)}${o.d ? btn('bh', 'Doblar', 'alt', 'data-v="d" ' + d) : ''}${o.p ? btn('bh', 'Separar', 'alt', 'data-v="p" ' + d) : ''}</div>` : `<p class="msg">${H ? 'Esperando a los demás…' : 'Esta mano la miras.'}</p>${phr()}`; }
  return [D + O + M, dk];
}
function vCr(i, my, s) {
  const outs = `<div class="outs2">${G.P.map((p, j) => s.o[j] ? `<div>${av(p.a, COL[j])}×${s.o[j].toFixed(2).replace('.', ',')}</div>` : '').join('')}</div>`;
  const lv = m => m >= 10 ? 'l4' : m >= 5 ? 'l3' : m >= 2 ? 'l2' : '';
  const X = d => [['cf', 550, .25], ['cn', 650, .6], ['rl', 120, 1.6]].map(([k, w, f]) => `<div class="${k}" id="${k}" style="transform:translateX(${-(d * f % w).toFixed(1)}px)"></div>`).join('');
  const car = (id, c = '', cop = false) => `<svg class="car ${c}" id="${id}" viewBox="0 0 260 100" aria-hidden="true">${carSVG(cop)}</svg>`;
  const sky = (x, c, t, sub, d = 0) => `<div class="sky ${c}"><div class="bg"></div>${X(d)}<div class="rd"></div>${x}<div class="mx ${s.k === 'res' ? lv(s.m) : ''}" id="mx">${t}</div><p class="sub" id="mxs">${sub}</p>${outs}</div>`;
  if (s.k === 'bet') {
    const au = [[0, 'Sin tope'], [1.5, '×1,5'], [2, '×2'], [3, '×3'], [5, '×5'], [10, '×10']];
    return [sky(car('rkt'), '', my && !s.ok[i] ? fmt(U.bet) : '×1,00', my && !s.ok[i] ? 'Tu apuesta' : 'Motor en marcha'), s.ok[i] ? `<p class="msg">Llevas ${fmt(s.b[i])}${s.au[i] ? ', retirada automática en ×' + String(s.au[i]).replace('.', ',') : ''}</p>${phr()}` : betDock('cb', my, 'Subir con', `<div class="seg" role="group" aria-label="Retirada automática" style="margin-bottom:10px">${au.map(([v, t]) => `<button data-a="au" data-v="${v}" aria-pressed="${U.au === v}">${t}</button>`).join('')}</div>`)];
  }
  if (s.k === 'fly') return [sky(car('cop', 'k1', true) + car('rkt'), 'go', '×1,00', 'Arrancando…'), s.b[i] ? s.o[i] ? `<p class="msg"><b class="up">Fuera a tiempo: ${sg(s.w[i])}</b></p>${phr()}` : btn('co', '<span id="cot">Retirar</span><small>Pulsa antes de que llegue la policía</small>', 'co', `style="width:100%" ${pending() ? 'disabled' : ''}`) : `<p class="msg">Esta huida la miras.</p>${phr()}`];
  return [sky(s.all ? car('rkt') : car('cop', 'k1', true) + car('cop2', 'k2', true) + car('rkt'), s.all ? 'boom calm' : 'boom', '×' + (+s.m).toFixed(2).replace('.', ','), Object.keys(s.b).length ? s.all ? 'Todos a salvo. Aquí os pillaban' : 'Os han pillado' : 'Nadie se subió', road(Math.log(Math.max(1, s.m)) / .13)), `<p class="msg">${s.w[i] != null ? `<b class="${cls(s.w[i])}" style="font-size:22px">${sg(s.w[i])}</b>` : 'Esta huida la mirabas'}</p>${phr()}`];
}
function vPk(i, my, s) {
  const hl = c => s.sh && s.hl ? s.hl.includes(c) ? 'win' : 'dim' : '', P = s.k === 'res' ? s.p : C.pot(s);
  const O = `<div class="oth">${G.P.map((p, j) => j).filter(j => j !== i && s.H[j]).map(j => `<div class="${s.f[j] ? 'fo' : ''}"><b>${esc(G.P[j].n)}${G.bt === j ? '<span class="dl" title="Reparte">D</span>' : ''}</b><div class="cs sm" style="margin:4px 0">${s.sh && !s.f[j] ? s.H[j].map(c => card(c, hl(c))).join('') : card(-1) + card(-1)}</div>${s.sh && s.v[j] != null ? C.HN[s.v[j]] : esc(s.la[j] || '')}</div>`).join('')}</div>`;
  const W = s.k === 'res' ? G.P.map((p, j) => j).filter(j => s.w[j] > 0) : [];
  const T = `<section class="sec grow tabl"><p class="slab potl">${stack(P, 5)}${W.length ? W.length > 1 ? 'A medias' : W[0] === i ? 'Ganas tú' : 'Gana ' + esc(G.P[W[0]].n) : 'Bote ' + fmt(P)}</p><div class="cs md">${cards('b', s.C, hl) + Array(5 - s.C.length).fill(card(null)).join('')}</div><p class="hint" style="margin-top:7px">${s.k === 'res' ? (s.sh ? '' : 'Los demás no han ido. ') + 'Bote de ' + fmt(P) : 'Ciegas ' + s.bb / 2 + ' y ' + s.bb}</p></section>`;
  const H = i >= 0 && s.H[i], b = H && s.C.length >= 3 && !s.f[i] ? C.HN[C.best(H.concat(s.C)).k] : '';
  const M = H ? `<section class="sec" ${s.f[i] ? 'style="opacity:.5"' : ''}><div class="cs lg fan">${cards('h', H, hl)}</div><span class="val">${s.f[i] ? 'No vas' : (b || 'Tus cartas') + (G.bt === i ? ' · repartes tú' : '')}</span></section>` : '';
  let dk;
  if (s.k === 'bet' && s.t === i && my) {
    const m = s.sb[i] || 0, owe = Math.min(s.cur - m, my.ch), max = m + my.ch, min = Math.min(max, s.cur + s.mr), can = max > s.cur;
    if (U.tn !== s.tn) { U.tn = s.tn; U.raise = min; }
    const q = f => Math.max(min, Math.min(max, Math.round((s.cur + (P + owe) * f) / 5) * 5)), d = pending() ? 'disabled' : '';
    dk = `${can ? `<div class="qs">${[['Mínimo', min], ['½ bote', q(.5)], ['Bote', q(1)], ['All-in', max]].map(([t, v]) => `<button data-a="rq" data-v="${v}">${t}</button>`).join('')}</div><div class="rs"><input id="raise" type="range" min="${min}" max="${max}" step="${max - min > 400 ? 10 : 5}" aria-label="Cantidad"><b></b></div>` : ''}<div class="row">${owe > 0 ? btn('pa', 'No ir', 'alt', 'data-v="f" ' + d) : ''}${btn('pa', owe > 0 ? `Igualar<small>${fmt(owe)}</small>` : 'Pasar', 'lt', 'data-v="c" ' + d)}${can ? btn('pa', s.cur ? 'Subir' : 'Apostar', '', 'data-v="r" ' + d) : ''}</div>`;
  } else dk = `<p class="msg">${s.k === 'res' ? (H ? `<b class="${cls(s.w[i])}" style="font-size:22px">${sg(s.w[i])}</b>` : '') : s.k === 'run' ? 'Se reparte…' : s.t >= 0 ? 'Le toca a ' + esc(G.P[s.t].n) : ''}</p>${phr()}`;
  return [O + T + M, dk];
}
/* la fuga se mueve cada fotograma; la distancia del coche de policía es solo teatro, no da pistas */
let tickN = -1;
const road = u => 180 * u + 22 * u * u;
function fly() {
  requestAnimationFrame(fly); count(); fxStep();
  const s = G.s, r = $('rkt'), cop = $('cop'); if (G.ph !== 'play' || G.game !== 'cr' || !s || s.k !== 'fly' || !r || !cop || !$('cf')) return;
  const t = hostNow() - G.t0, m = Math.min(100, C.mult(t)), u = Math.max(0, t) / 1000, d = road(u), j = calm.matches ? 0 : Math.sin(t / 55) * .8;
  for (const [k, w, f] of [['cf', 550, .25], ['cn', 650, .6], ['rl', 120, 1.6]]) $(k).style.transform = `translateX(${-(d * f % w)}px)`;
  r.style.transform = `translate(${(Math.sin(u * .9) * 5).toFixed(1)}%,${j}px) rotate(${t < 0 ? 0 : -Math.min(1.4, u)}deg)`;
  cop.style.transform = `translate(${(Math.min(1, u / 4) * (34 + Math.sin(u * .7) * 14)).toFixed(1)}%,${-j}px)`;
  if (t > 0 && Math.floor(t / 420) !== tickN) { tickN = Math.floor(t / 420); beep(70 + Math.min(120, m * 9), .16, 'sawtooth', .06); if (tickN % 4 < 2 && u > 2) beep(tickN % 2 ? 540 : 720, .3, 'sine', .018); }
  $('mx').textContent = '×' + m.toFixed(2).replace('.', ','); $('mx').className = 'mx ' + (m >= 10 ? 'l4' : m >= 5 ? 'l3' : m >= 2 ? 'l2' : ''); $('mxs').textContent = t < 0 ? 'Arrancando…' : 'Huyendo';
  const c = $('cot'), i = mySeat(); if (c && s.b[i]) c.textContent = t < 0 ? 'Prepárate' : 'Retirar ' + fmt(Math.floor(s.b[i] * m));
}

const pal = L => L.length ? `<section class="pal"><h2>Palmarés</h2>${L.map(t => `<div><b>${esc(t.n)}</b><span>${t.w} ${t.w === 1 ? 'victoria' : 'victorias'} de ${t.g}</span><span>Récord ${fmt(t.b)}</span></div>`).join('')}</section>` : '';
function home(L) {
  return [`<div class="hero"><div class="sign"><h2>Casino</h2><p>de cuatro</p></div><div class="fan4">${[0, 1, 2, 3].map(k => `<div class="pc" style="${img(k)}"></div>`).join('')}</div></div>${pal(L)}`,
    `${btn('crea', 'Crear sala', '', 'style="width:100%"')}<div class="row ent"><input id="code" maxlength="8" placeholder="Código" aria-label="Código de sala" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go">${btn('entra', 'Entrar', 'lt')}</div><button class="tx" style="width:100%" data-a="solo">Practicar con bots</button>`];
}
/* ================= acciones ================= */
const RULES = `<h2>Cómo se juega</h2><p>Todos empezáis con ${C.START} fichas. Gana quien tenga más al final.</p><h3>El salón</h3><p>Anda con el pulgar izquierdo y mira con el derecho. En ordenador, flechas o WASD y arrastrar con el ratón. Toca una mesa, o su nombre abajo, y vas solo.</p><p>Cuando estéis todos en la misma mesa, empieza el juego. Si ya está la mayoría, espera 25 segundos a los demás. No se repite la mesa que se acaba de jugar.</p><p>Mientras tanto, pide algo en la barra, mírate en el espejo o acércate a alguien para hacerle cosquillas, tirarlo de un empujón o retarlo a un duelo de aura: cinco segundos tocando el botón, gana quien más toque.</p><p>Por la puerta de la izquierda, según miras a la barra, se pasa a la carpa del Payaso 67. Su música se oye más cuanto más te acercas.</p><p>Por el club andan seis bichos y cada uno tiene su juego: Tralalero corre, Cappuccina baila, Patapim ha perdido el sombrero, Bobrito hace el trile, Bananini da pieles de plátano para tirar al suelo y Lirili para el tiempo a los demás. Con los seis te llevas un premio. Y cuidado con lo que pides en la barra: cada bebida brainrot hace algo.</p><h3>Puntos y tienda</h3><p>Cada jugada da puntos: 10 por jugar, 25 o más por ganar, y un extra al acabar cada juego y la partida. Con ellos compras skins y animaciones en la tienda del salón. Se guardan en este móvil.</p><p>Si te quedas a cero, vienen a verte Tung Tung Tung Sahur y los policías Seis y Siete, y no lo cuentas. Tu primo hereda la silla con ${C.LOAN} fichas prestadas, que se descuentan al final.</p><h3>Ruleta</h3><p>Elige ficha y toca el tapete. Pleno paga 35 a 1, docena 2 a 1; rojo, negro, par, impar y mitades, 1 a 1.</p><h3>Blackjack</h3><p>Jugáis a la vez contra la banca, que se planta en 17. Blackjack paga 3 a 2. Puedes doblar y separar parejas.</p><h3>La fuga</h3><p>El premio crece mientras el coche huye. Bájate antes de que os pille la policía o lo pierdes todo. La mitad de las huidas no llega a ×2.</p><h3>Póker</h3><p>Texas Hold’em sin límite, cuatro manos. Las ciegas suben cada dos juegos. Si se acaba tu tiempo, pasas o no vas.</p><h3>La sala</h3><p>Uno crea la sala y pasa el enlace o el código de cinco letras. Si se te cierra la página, vuelve a abrir el enlace: tu sitio te espera.</p><h3>Si llega alguien tarde</h3><p>Puede sentarse en lugar de un bot y sigue con sus fichas. O pulsad la flecha circular para reiniciar la sala y dejar sitio.</p><h3>Si alguien se va</h3><p>Sale como ausente y la partida sigue sin esperarle. Al volver recupera su sitio y sus fichas.</p><div class="row"><button class="btn" data-a="close">Entendido</button></div>`;
function dlg(h) { $('dlgb').innerHTML = h; $('dlg').showModal(); }
const sendRb = ok => send({ t: 'rb', b: U.rb, ok: ok ? 1 : 0 });
let rbT = 0; const lateRb = () => { clearTimeout(rbT); const k = rk(); rbT = setTimeout(() => { if (k === rk() && G.s && G.s.k === 'bet') sendRb(0); }, 350); };
const ACT = {
  rules: () => dlg(RULES), close: () => $('dlg').close(),
  snd: () => { U.snd = !U.snd; ls.set('snd', U.snd ? 1 : 0); if (!U.snd) calla(); },
  solo: goSolo, room: goRoom,
  quit: () => dlg(solo ? `<h2>¿Dejar la práctica?</h2><p>Se pierde esta partida de prueba.</p><div class="row"><button class="btn alt" data-a="close">Seguir</button><button class="btn" data-a="room">Dejarla</button></div>` : `<h2>Sala ${code}</h2>${G.ph === 'lobby' && mySeat() >= 0 ? `<div class="quien">${G.P.map((p, k) => `<div>${av(p.a, COL[k])}<b>${esc(p.n)}</b>${p.id !== me && (p.b || away(k)) ? `<button class="tx" data-a="kick" data-id="${esc(p.id)}">Quitar</button>` : ''}</div>`).join('')}</div>${largo()}` : ''}<p style="margin-top:12px">${G.ph === 'lobby' ? 'Si dejas tu sitio, queda libre para otra persona.' : 'Si dejas tu sitio, un bot sigue con tus fichas.'}</p><div class="row"><button class="btn alt" data-a="close">Seguir</button><button class="btn lt" data-a="leave">Dejar mi sitio</button></div><div class="row" style="margin-top:10px"><button class="btn alt" data-a="invita">Invitar</button><button class="btn alt" data-a="salir">Salir de la sala</button></div>${G.ph === 'lobby' ? '' : '<button class="tx" style="width:100%;margin-top:8px" data-a="ask">Reiniciar la sala para todos</button>'}<button class="tx" style="width:100%" data-a="plano">${salon === 'plano' ? 'Pasear en 3D' : 'Jugar sin 3D, si el móvil va lento'}</button>`),
  ask: () => { if ($('dlg').open) $('dlg').close(); dlg(`<h2>¿Reiniciar la sala?</h2><p>${G.ph === 'lobby' || G.ph === 'end' ? '' : 'La partida se acaba ahora, sin ganador. '}Se van los bots y los ausentes, y sus sitios quedan libres para tus amigos. El palmarés se conserva.</p><div class="row"><button class="btn alt" data-a="close">Cancelar</button><button class="btn" data-a="reset">Reiniciar</button></div>`); },
  reset: () => send({ t: 'reset' }),
  ir: v => { if (!C.open(G).includes(v)) return; if (salon === 'listo') Mundo.ir(v); else send({ t: 'sit', v }); }, sienta: v => send({ t: 'sit', v }), sitio: v => Mundo.sitio(v), gest: () => { U.gest = !U.gest; }, tienda: () => tienda(), secc: v => tienda(v),
  compra: v => { if (Tienda.compra(v)) { sfx.win(); if (v[0] === 's') { Tienda.viste(v.slice(2)); ponRopa(true); } else U.gest = true; } tienda(); }, viste: v => { Tienda.viste(v); ponRopa(true); tienda(); },
  prueba: v => { $('dlg').close(); ACT.hace(v); }, hace: v => { if (v === 'duelo' && duel) return; const con = junto; if (Mundo.hace(v, ['empuja', 'toca', 'bofeton', 'duelo'].includes(v) ? con : '')) { toque(v); if (v === 'duelo') duelo(con); } },
  orig: () => { U.orig = !U.orig; ls.set('cancion', U.orig ? 1 : 0); tele(); },
  tira: () => { if (Mundo.tira()) { platanos--; toque('piel'); dirty = true; } },
  habla: v => { if (panel || duel) return; const [, L] = Tienda.FAUNA[v]; Mundo.habla(v); flash('aviso', uno(L), 2600); setTimeout(() => { if (andando()) TRATO[v](); }, v === 'bananini' ? 0 : 900); [0, .12, .24, .4].forEach(w => beep(260 + Math.random() * 380, .09, 'square', .05, w)); const g = Tienda.cromo(v); if (g) { sfx.win(); flash('puntos', Tienda.album.length > 5 ? `Los seis bichos: +${g} puntos` : `Bicho ${Tienda.album.length} de 6: +${g} puntos`, 2600); dirty = true; } }, up: () => send({ t: 'up' }),
  plano: () => { ls.set('plano', salon === 'plano' ? 0 : 1); location.reload(); },
  crea: () => irA(Red.nuevo()),
  entra: () => { const c = Red.limpia(U.code), n = $('code'); if (c.length === Red.LARGO) return irA(c); n.focus(); n.value = ''; U.code = ''; n.placeholder = 'Son 5 letras'; },
  copia: () => { const p = navigator.clipboard ? navigator.clipboard.writeText(enlace()) : Promise.reject(); p.then(() => { U.cop = Date.now() + 2200; dirty = true; setTimeout(() => dirty = true, 2300); }, () => dlg(`<h2>Sala ${code}</h2><p style="user-select:text;-webkit-user-select:text;overflow-wrap:anywhere">${esc(enlace())}</p><div class="row"><button class="btn" data-a="close">Cerrar</button></div>`)); },
  invita: () => { if (navigator.share) navigator.share({ title: 'Casino de cuatro', text: `Siéntate a la mesa. Sala ${code}`, url: enlace() }).catch(() => {}); else ACT.copia(); },
  salir: () => { if (mySeat() >= 0) { U.sit = false; send({ t: 'leave' }); } setTimeout(() => { history.replaceState(null, '', location.pathname); location.reload(); }, room ? 500 : 0); },
  leave: () => { U.sit = false; send({ t: 'leave' }); }, stop: () => send({ t: 'stop' }),
  av: v => { U.av = +v; ls.set('av', v); document.querySelectorAll('.avs button').forEach((b, k) => b.setAttribute('aria-pressed', k === U.av)); },
  join: () => { const n = C.clean(U.name); if (!n) { $('name').focus(); $('name').placeholder = 'Escribe un apodo'; return; } ls.set('name', n); U.sit = !solo; send({ t: 'join', n, a: U.av }); if (solo) for (let k = 0; k < 3; k++) send({ t: 'bot' }); },
  bot: () => send({ t: 'bot' }), kick: (v, b) => send({ t: 'kick', id: b.dataset.id }), len: v => send({ t: 'len', v: +v }),
  ready: () => send({ t: 'ready' }),
  em: v => { const e = { p: +v, i: Date.now() }; bubbles[me] = { i: e.i, t: PHR[v], at: Date.now() }; if (!solo) setP({ em: e }); },
  chip: v => { v = +v; const my = G.P[mySeat()]; if (G.game === 'ru') U.chip = v; else U.bet = Math.min(my.ch, U.bet + v); },
  allin: () => { U.bet = G.P[mySeat()].ch; }, bclr: () => { U.bet = 0; },
  rb: v => { const my = G.P[mySeat()]; if (!my || G.s.ok[mySeat()]) return; const x = Math.min(U.chip, my.ch - total()); if (x <= 0) return; const e = U.rb.find(e => e[0] === v); if (!e && U.rb.length >= 14) return; U.rb = e ? U.rb.map(q => q === e ? [v, e[1] + x] : q) : [...U.rb, [v, x]]; (U.hist ||= []).push([v, x, rk()]); lateRb(); },
  rundo: () => { const h = (U.hist || []).pop(); if (!h || h[2] !== rk()) U.rb = U.rb.slice(0, -1); else U.rb = U.rb.map(e => e[0] === h[0] ? [e[0], e[1] - h[1]] : e).filter(e => e[1] > 0); lateRb(); },
  rclr: () => { U.rb = []; U.hist = []; lateRb(); },
  rprev: () => { const my = G.P[mySeat()]; let l = my.ch; U.rb = U.prev.map(([c, x]) => { const y = Math.min(x, l); l -= y; return [c, y]; }).filter(e => e[1] > 0); lateRb(); },
  rok: v => { clearTimeout(rbT); sendRb(+v); },
  bb: () => { U.lb = U.bet; send({ t: 'bb', b: U.bet }); }, cb: () => { U.lb = U.bet; send({ t: 'cb', b: U.bet, au: U.au }); }, au: v => { U.au = +v; },
  bh: v => { if (pending()) return; const h = C.bjCan(G, mySeat()); if (h) send({ t: 'bh', m: v, c: h.h.c.length }); },
  co: () => { if (!pending() && G.s && G.s.k === 'fly' && hostNow() > G.t0) burst('coin', 34, .5, .86, 1.2); if (pending() || !G.s || G.s.k !== 'fly' || hostNow() < G.t0) return; send({ t: 'co', m: C.mult(hostNow() - G.t0) }); },
  rq: v => { U.raise = +v; const r = $('raise'); r.value = v; r.nextElementSibling.textContent = fmt(v); },
  pa: v => { if (!pending()) send({ t: 'pa', n: G.s.tn, m: v, to: U.raise }); },
};
document.addEventListener('click', e => {
  try { if (!ac && U.snd) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac && ac.state === 'suspended') ac.resume(); } catch {}
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a; if (['leave', 'stop', 'room', 'reset', 'salir', 'invita', 'kick', 'len'].includes(a) && $('dlg').open) $('dlg').close();
  ACT[a](b.dataset.v, b); if (a !== 'co') sfx.chip(); dirty = true; render();
});
document.addEventListener('input', e => { if (e.target.id === 'name') U.name = e.target.value; if (e.target.id === 'code') U.code = e.target.value; if (e.target.id === 'raise') { U.raise = +e.target.value; e.target.nextElementSibling.textContent = fmt(U.raise); } });
document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'name') { e.target.blur(); ACT.join(); } if (e.target.id === 'code') ACT.entra(); });

setInterval(loop, 100); setTimeout(() => dirty = true, 9200); fly(); net();
}
