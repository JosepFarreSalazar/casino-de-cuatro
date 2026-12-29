/* Motor del casino: estado puro, sin DOM. Solo lo ejecuta el móvil que hace de árbitro.
   apply(G, pid, accion, ahora, ausente) aplica una jugada; tick(G, ahora, ausente) hace avanzar el tiempo.
   Los asientos se identifican por su índice en G.P; las cartas son 0..51 (valor = c%13, palo = c/13). */
(function (root) {
  const GAMES = {
    ru: { n: 'Ruleta', r: 3, u: 'tirada' },
    bj: { n: 'Blackjack', r: 3, u: 'mano' },
    cr: { n: 'La fuga', r: 3, u: 'huida' },
    pk: { n: 'Póker', r: 4, u: 'mano' },
  };
  const START = 1000, LOAN = 300, MIN = 10, SEATS = 4, GROW = 0.13, CAP = 100;
  const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const BOTS = [['Paca', 2], ['Rulo', 5], ['Chelo', 3], ['Tino', 1], ['Nela', 4], ['Goyo', 0]];

  const u32 = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const rf = () => (u32() + 1) / 4294967297; // (0,1)
  const rnd = n => { const lim = Math.floor(4294967296 / n) * n; let x; do x = u32(); while (x >= lim); return x % n; };
  const net = p => p.ch - p.d;
  const int = x => Number.isFinite(+x) ? Math.floor(+x) : 0;
  const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e<>]/g, '').trim().slice(0, 12);
  const seat = (G, pid) => G.P.findIndex(p => p.id === pid);
  const phase = (G, now, ms) => { G.t0 = now; G.dl = ms ? now + ms : 0; };
  const mult = ms => Math.exp(GROW * Math.max(0, ms) / 1000);

  const fresh = () => ({ v: 1, ep: 0, rev: 0, ph: 'lobby', P: [], len: 6, ack: {}, blk: 0, sub: 0, dl: 0, t0: 0, now: 0 });
  const SK = ['', 'preso', 'rosa', 'calzones', 'leopardo', 'flamenca', 'gallina', 'oro', 'sahur', 'cappuccina', 'bobrito', 'bananini', 'patapim', 'tralalero', 'lirili', 'payaso']; // ropa; solo adorno
  const mkBot = G => {
    const b = BOTS.find(([n]) => !G.P.some(p => p.n === n)) || BOTS[0];
    return { id: 'bot-' + u32().toString(36), n: b[0], a: b[1], ch: START, d: 0, b: 1, mx: 0, bs: START, sk: rnd(3) ? '' : SK[1 + rnd(4)] };
  };
  /* fichas que se pueden cambiar por puntos: solo entre juegos y dejando siempre 100 */
  const canje = (G, i) => { const p = G.P[i]; return !p || (G.ph !== 'lobby' && G.ph !== 'pick') ? 0 : Math.max(0, (G.ph === 'lobby' ? START - (p.cam || 0) : net(p)) - 100); };
  const pay = (G, i, w) => { const p = G.P[i]; if (w > p.mx) p.mx = w; };

  /* ---------- partida ---------- */
  const open = G => G.ph === 'pick' ? G.op : Object.keys(GAMES); // mesas abiertas ahora
  const stand = G => { G.gk = ''; G.dl = 0; G.P.forEach(p => { p.t = ''; }); };
  function startPick(G) { // todos de pie: la siguiente prueba es la mesa donde os juntéis
    G.blk++; G.ph = 'pick'; G.s = null; stand(G);
    G.op = Object.keys(GAMES).filter(g => g !== G.last);
  }
  /* Paseando por el salón. Todos en la misma mesa: empieza en 5 s. Mayoría: 25 s de cortesía para el resto. */
  function gather(G, now, away) {
    const H = G.P.filter((p, i) => !p.b && !away(i)); let g = '', all = false;
    if (G.P.length > 1 && H.length) for (const k of open(G)) { const n = H.filter(p => p.t === k).length; if (n * 2 > H.length) { g = k; all = n === H.length; } }
    const key = g && g + (all ? 1 : 0);
    if (key !== (G.gk || '')) {
      const was = (G.gk || '').slice(0, 2) === g ? G.dl : 0; G.gk = key; G.t0 = now;
      G.dl = !g ? 0 : all ? Math.min(was || Infinity, now + 5000) : now + 25000; return true;
    }
    if (!g || now < G.dl) return false;
    if (G.ph === 'lobby') {
      G.P.forEach(p => Object.assign(p, { ch: START - (p.cam || 0), d: 0, mx: 0, bs: START - (p.cam || 0), cam: 0 }));
      G.mid = 'p' + now.toString(36) + u32().toString(36); G.blk = 1; delete G.last; delete G.bt;
    }
    stand(G); startBlock(G, g, now); return true;
  }
  function startBlock(G, g, now) {
    G.game = G.last = g; G.sub = 0; G.ph = 'play';
    G.P.forEach(p => { p.bs = net(p); });
    nextRound(G, now);
  }
  function nextRound(G, now) {
    G.sub++;
    const V = G.P.map((p, i) => i).filter(i => G.P[i].ch < 2 * MIN); // arruinados: visita de Tung Tung Tung Sahur, y su primo sigue con un préstamo
    if (V.length) {
      V.forEach(i => { G.P[i].ch += LOAN; G.P[i].d += LOAN; }); G.v = V;
      G.ph = 'ajuste'; G.s = { k: 'fin', b: {}, w: {}, n: G.s && G.s.n != null ? G.s.n : null }; phase(G, now, 12500); return;
    }
    ronda(G, now);
  }
  function ronda(G, now) {
    if (G.sub > GAMES[G.game].r) { G.ph = 'between'; G.s = null; G.ok = {}; phase(G, now, 15000); return; }
    G.ph = 'play';
    ({ ru: ruInit, bj: bjInit, cr: crInit, pk: pkInit })[G.game](G, now);
  }
  const allOk = (G, ok, away) => G.P.every((p, i) => ok[i] || away(i));
  const botReady = (G, i, now) => now > G.t0 + 1200 + i * 800;

  /* ---------- ruleta ---------- */
  const okBet = c => /^n([0-9]|[12]\d|3[0-6])$/.test(c) || /^(r|b|e|o|l|h|d[123])$/.test(c);
  function ruPay(c, n) { // multiplicador total devuelto
    if (c[0] === 'n') return +c.slice(1) === n ? 36 : 0;
    if (!n) return 0;
    if (c[0] === 'd') return Math.ceil(n / 12) === +c[1] ? 3 : 0;
    return { r: RED.has(n), b: !RED.has(n), e: n % 2 === 0, o: n % 2 === 1, l: n < 19, h: n > 18 }[c] ? 2 : 0;
  }
  function ruInit(G, now) { G.s = { k: 'bet', b: {}, ok: {}, w: {}, n: G.s && G.s.n != null ? G.s.n : null }; phase(G, now, 35000); }
  function ruAct(G, i, a) {
    const s = G.s; if (a.t !== 'rb' || s.k !== 'bet' || !Array.isArray(a.b) || a.b.length > 14) return false;
    const m = new Map();
    for (const e of a.b) {
      if (!Array.isArray(e) || !okBet(String(e[0])) || int(e[1]) < 1) return false;
      m.set(e[0], (m.get(e[0]) || 0) + int(e[1]));
    }
    const b = [...m]; if (b.reduce((x, e) => x + e[1], 0) > G.P[i].ch) return false;
    s.b[i] = b; if (a.ok) s.ok[i] = 1; else delete s.ok[i];
    return true;
  }
  function ruTick(G, now, away) {
    const s = G.s; let c = false;
    if (s.k === 'bet') {
      G.P.forEach((p, i) => {
        if (!p.b || s.ok[i] || !botReady(G, i, now)) return;
        const opts = ['r', 'b', 'e', 'o', 'l', 'h', 'd1', 'd2', 'd3', 'n' + rnd(37), 'n' + rnd(37)], b = [];
        for (let k = 1 + rnd(3), left = p.ch; k--;) {
          const x = Math.min(left, Math.max(MIN, Math.round(p.ch * (.03 + rf() * .1) / 10) * 10)); left -= x;
          const o = opts.splice(rnd(opts.length), 1)[0]; if (x > 0) b.push([o, x]);
        }
        s.b[i] = b; s.ok[i] = 1; c = true;
      });
      if (now >= G.dl || allOk(G, s.ok, away)) {
        for (const i in s.b) G.P[i].ch -= s.b[i].reduce((x, e) => x + e[1], 0);
        s.n = rnd(37); s.k = 'spin'; phase(G, now, 7000); c = true;
      }
    } else if (now >= G.dl) {
      c = true;
      if (s.k === 'spin') {
        for (const i in s.b) {
          let t = 0, w = 0; for (const [q, x] of s.b[i]) { t += x; w += x * ruPay(q, s.n); }
          G.P[i].ch += w; if (t) { s.w[i] = w - t; pay(G, i, w - t); }
        }
        s.k = 'res'; phase(G, now, 5500);
      } else nextRound(G, now);
    }
    return c;
  }

  /* ---------- blackjack ---------- */
  const bv = c => { const r = c % 13; return r === 12 ? 11 : Math.min(10, r + 2); };
  function bjVal(cs) { let t = 0, a = 0; for (const c of cs) { t += bv(c); if (c % 13 === 12) a++; } while (t > 21 && a) { t -= 10; a--; } return { t, soft: a > 0 }; }
  function bjInit(G, now) { G.s = { k: 'bet', b: {}, ok: {}, H: {}, D: [], w: {} }; phase(G, now, 25000); }
  const bjHand = (s, i) => (s.H[i] || []).find(h => !h.x);
  const bjCan = (G, i) => { // qué puede hacer el asiento i ahora
    const s = G.s, h = s.k === 'play' && bjHand(s, i); if (!h) return null;
    const two = h.c.length === 2, ch = G.P[i].ch >= h.b;
    return { h, d: two && ch, p: two && ch && s.H[i].length === 1 && bv(h.c[0]) === bv(h.c[1]) };
  };
  function bjMove(G, i, m) { // x: 0 en juego, 1 plantada, 2 pasada, 3 blackjack
    const o = bjCan(G, i); if (!o) return false; const h = o.h;
    if (m === 's') h.x = 1;
    else if (m === 'h' || (m === 'd' && o.d)) {
      if (m === 'd') { G.P[i].ch -= h.b; h.b *= 2; }
      h.c.push(rnd(52)); const v = bjVal(h.c).t; h.x = v > 21 ? 2 : (v === 21 || m === 'd') ? 1 : 0;
    } else if (m === 'p' && o.p) {
      G.P[i].ch -= h.b;
      const n = { c: [h.c.pop(), rnd(52)], b: h.b, x: 0 }; h.c.push(rnd(52)); G.s.H[i].push(n);
      for (const q of G.s.H[i]) if (bjVal(q.c).t === 21) q.x = 1;
    } else return false;
    return true;
  }
  function bjAct(G, i, a, now) {
    const s = G.s;
    if (a.t === 'bb' && s.k === 'bet') {
      const b = int(a.b); if (b < MIN || b > G.P[i].ch) return false;
      s.b[i] = b; s.ok[i] = 1; return true;
    }
    if (a.t === 'bh' && s.k === 'play') {
      const h = bjHand(s, i); if (!h || a.c !== h.c.length) return false;
      if (!bjMove(G, i, a.m)) return false;
      G.dl = Math.max(G.dl, now + 12000); return true;
    }
    return false;
  }
  function bjBot(G, i) {
    const { h, d, p } = bjCan(G, i), { t, soft } = bjVal(h.c), up = bv(G.s.D[0]);
    if (p && (h.c[0] % 13 === 12 || t === 16)) return 'p';
    if (d && (t === 11 || (t === 10 && up < 10))) return 'd';
    if (soft) return t < 18 ? 'h' : 's';
    return t < 12 || (t < 17 && up > 6) ? 'h' : 's';
  }
  function bjTick(G, now, away) {
    const s = G.s; let c = false;
    if (s.k === 'bet') {
      G.P.forEach((p, i) => { if (p.b && !s.ok[i] && botReady(G, i, now)) { s.b[i] = Math.min(p.ch, Math.max(MIN, Math.round(p.ch * (.05 + rf() * .15) / 10) * 10)); s.ok[i] = 1; c = true; } });
      if (now >= G.dl || allOk(G, s.ok, away)) {
        c = true;
        if (!Object.keys(s.b).length) { s.k = 'res'; phase(G, now, 2500); return c; }
        for (const i in s.b) { G.P[i].ch -= s.b[i]; const h = { c: [rnd(52), rnd(52)], b: s.b[i], x: 0 }; if (bjVal(h.c).t === 21) h.x = 3; s.H[i] = [h]; }
        s.D = [rnd(52)]; s.k = 'play'; s.bt = now + 1800; phase(G, now, 30000);
      }
    } else if (s.k === 'play') {
      for (const i in s.H) if (now >= G.dl || away(+i)) { if (bjHand(s, i) && (now >= G.dl || now > G.t0 + 4000)) { s.H[i].forEach(h => { if (!h.x) h.x = 1; }); c = true; } }
      if (now > s.bt) {
        const i = Object.keys(s.H).find(i => G.P[i].b && bjHand(s, i));
        if (i != null) { bjMove(G, +i, bjBot(G, +i)); s.bt = now + 900; c = true; }
      }
      if (!Object.keys(s.H).some(i => bjHand(s, i))) { s.k = 'deal'; phase(G, now, 1200); c = true; }
    } else if (now >= G.dl) {
      c = true;
      if (s.k === 'deal') {
        if (s.D.length < 2 || bjVal(s.D).t < 17) { s.D.push(rnd(52)); phase(G, now, 1100); return c; }
        const dv = bjVal(s.D).t, dbj = dv === 21 && s.D.length === 2;
        for (const i in s.H) {
          let w = 0; for (const h of s.H[i]) {
            const v = bjVal(h.c).t;
            const r = h.x === 2 ? 0 : h.x === 3 ? (dbj ? 1 : 2.5) : dbj ? 0 : dv > 21 || v > dv ? 2 : v === dv ? 1 : 0;
            const g = Math.floor(h.b * r); G.P[i].ch += g; w += g - h.b;
          }
          s.w[i] = w; pay(G, i, w);
        }
        s.k = 'res'; phase(G, now, 6000);
      } else nextRound(G, now);
    }
    return c;
  }

  /* ---------- cohete ---------- */
  function crInit(G, now) { G.s = { k: 'bet', b: {}, au: {}, ok: {}, o: {}, w: {}, m: 1 }; phase(G, now, 25000); }
  function crOut(G, i, m) { const s = G.s, g = Math.floor(s.b[i] * m); s.o[i] = Math.floor(m * 100) / 100; G.P[i].ch += g; s.w[i] = g - s.b[i]; pay(G, i, s.w[i]); }
  function crAct(G, i, a, now) {
    const s = G.s;
    if (a.t === 'cb' && s.k === 'bet') {
      const b = int(a.b), au = +a.au || 0; if (b < MIN || b > G.P[i].ch) return false;
      s.b[i] = b; s.ok[i] = 1; if (au > 1 && au <= CAP) s.au[i] = au; else delete s.au[i]; return true;
    }
    if (a.t === 'co' && s.b[i] && !s.o[i]) {
      const m = +a.m; if (!(m >= 1)) return false;
      if (s.k === 'fly') { crOut(G, i, Math.max(1, Math.min(m, mult(now - G.t0)))); return true; }
      // margen de red: pulsó antes de la explosión, pero el aviso llegó tarde
      if (s.k === 'res' && !s.all && now - G.t0 < 1500 && m <= s.m) { crOut(G, i, m); return true; }
    }
    return false;
  }
  function crTick(G, now, away) {
    const s = G.s; let c = false;
    if (s.k === 'bet') {
      G.P.forEach((p, i) => {
        if (!p.b || s.ok[i] || !botReady(G, i, now)) return;
        s.b[i] = Math.min(p.ch, Math.max(MIN, Math.round(p.ch * (.05 + rf() * .15) / 10) * 10));
        s.au[i] = Math.round((1.2 + rf() * rf() * 5) * 100) / 100; s.ok[i] = 1; c = true;
      });
      if (now >= G.dl || allOk(G, s.ok, away)) {
        c = true;
        if (!Object.keys(s.b).length) { s.k = 'res'; s.all = 1; phase(G, now, 2500); return c; }
        for (const i in s.b) { G.P[i].ch -= s.b[i]; s.w[i] = -s.b[i]; }
        s.k = 'fly'; s.m = 1; G.t0 = now + 1500; G.dl = 0;
      }
    } else if (s.k === 'fly') {
      if (now < G.t0) return false;
      let m = Math.min(CAP, mult(now - G.t0)), boom = false;
      // P(llegar a m) = 1/m: el punto de explosión se sortea sobre la marcha, así nadie puede mirarlo antes
      const cr = !s.go && rf() < .03 ? 1 : s.m / rf(); s.go = 1;
      if (cr <= m) { m = cr; boom = true; }
      for (const i in s.b) if (!s.o[i] && s.au[i] && s.au[i] <= m) { crOut(G, i, s.au[i]); c = true; }
      if (m >= CAP) { for (const i in s.b) if (!s.o[i]) crOut(G, i, CAP); boom = true; }
      s.m = m;
      if (!boom && Object.keys(s.b).every(i => s.o[i])) { s.m = Math.min(CAP, m / rf()); s.all = 1; boom = true; }
      if (boom) { s.k = 'res'; phase(G, now, 5000); c = true; }
    } else if (now >= G.dl) { nextRound(G, now); c = true; }
    return c;
  }

  /* ---------- póker ---------- */
  const HN = ['Carta alta', 'Pareja', 'Doble pareja', 'Trío', 'Escalera', 'Color', 'Full', 'Póker', 'Escalera de color'];
  function eval5(h) {
    const r = h.map(c => c % 13).sort((a, b) => b - a), fl = h.every(c => (c / 13 | 0) === (h[0] / 13 | 0));
    const n = {}; r.forEach(x => { n[x] = (n[x] || 0) + 1; });
    const g = Object.keys(n).map(Number).sort((a, b) => n[b] - n[a] || b - a);
    let st = -1; if (g.length === 5) { if (r[0] - r[4] === 4) st = r[0]; else if (r[0] === 12 && r[1] === 3) st = 3; }
    const a = n[g[0]], b = n[g[1]];
    const k = st >= 0 && fl ? 8 : a === 4 ? 7 : a === 3 && b === 2 ? 6 : fl ? 5 : st >= 0 ? 4 : a === 3 ? 3 : a === 2 && b === 2 ? 2 : a === 2 ? 1 : 0;
    let v = k; const t = st >= 0 && (k === 8 || k === 4) ? [st] : g;
    for (let i = 0; i < 5; i++) v = v * 13 + (t[i] || 0);
    return v;
  }
  function best(cs) { // mejor jugada de 5..7 cartas
    let v = -1, h = null; const n = cs.length;
    if (n < 5) return null;
    const rec = (from, pick) => {
      if (pick.length === 5) { const e = eval5(pick); if (e > v) { v = e; h = pick.slice(); } return; }
      for (let i = from; i <= n - (5 - pick.length); i++) { pick.push(cs[i]); rec(i + 1, pick); pick.pop(); }
    };
    rec(0, []);
    return { v, h, k: Math.floor(v / 371293) };
  }
  const pot = s => Object.values(s.tot).reduce((a, b) => a + b, 0);
  const live = s => Object.keys(s.H).map(Number).filter(i => !s.f[i]);
  function draw(s, extra) {
    const used = new Set(s.C.concat(...Object.values(s.H), extra || [])); let c; do c = rnd(52); while (used.has(c)); return c;
  }
  function put(G, i, x) { const s = G.s, p = G.P[i]; x = Math.min(x, p.ch); p.ch -= x; s.sb[i] = (s.sb[i] || 0) + x; s.tot[i] = (s.tot[i] || 0) + x; }
  function pkInit(G, now) {
    const n = G.P.length, bb = 20 * Math.ceil(G.blk / 2);
    G.bt = ((G.bt == null ? rnd(n) : G.bt) + 1) % n;
    const s = G.s = { k: 'bet', st: 0, C: [], H: {}, sb: {}, tot: {}, f: {}, ac: {}, la: {}, w: {}, bb, cur: bb, mr: bb, tn: 1 };
    G.P.forEach((p, i) => { const a = draw(s); s.H[i] = [a]; s.H[i].push(draw(s)); });
    const sb = n === 2 ? G.bt : (G.bt + 1) % n, b = (sb + 1) % n;
    put(G, sb, bb / 2); put(G, b, bb);
    s.t = b; pkNext(G, now);
  }
  function pkNext(G, now) {
    const s = G.s, n = G.P.length, L = live(s);
    if (L.length === 1) return pkEnd(G, now, false);
    const others = i => L.some(j => j !== i && G.P[j].ch > 0);
    for (let k = 1; k <= n; k++) {
      const i = (s.t + k) % n;
      if (!L.includes(i) || G.P[i].ch <= 0) continue;
      const owes = (s.sb[i] || 0) < s.cur;
      if (owes || (!s.ac[i] && others(i))) { s.t = i; s.tn++; s.k = 'bet'; phase(G, now, 28000); return; }
    }
    s.k = 'run'; s.t = -1; s.tn++; phase(G, now, L.filter(i => G.P[i].ch > 0).length > 1 ? 500 : 1500); // fin de ronda: se reparte tras una pausa
  }
  function pkStreet(G, now) {
    const s = G.s;
    if (s.st === 3) return pkEnd(G, now, true);
    s.st++; for (let k = s.st === 1 ? 3 : 1; k--;) s.C.push(draw(s));
    s.sb = {}; s.ac = {}; s.la = {}; s.cur = 0; s.mr = s.bb; s.t = G.bt;
    pkNext(G, now);
  }
  function pkMove(G, i, m, to, now) {
    const s = G.s, p = G.P[i], mine = s.sb[i] || 0, owe = s.cur - mine;
    if (m === 'f') { if (owe > 0) { s.f[i] = 1; s.la[i] = 'No va'; } else s.la[i] = 'Pasa'; }
    else if (m === 'c') { put(G, i, Math.max(0, owe)); s.la[i] = p.ch === 0 ? 'All-in' : owe > 0 ? 'Iguala' : 'Pasa'; }
    else if (m === 'r') {
      const max = mine + p.ch; to = Math.min(int(to), max);
      if (to <= s.cur || (to < s.cur + s.mr && to < max)) return false;
      s.mr = Math.max(s.mr, to - s.cur); put(G, i, to - mine); s.la[i] = p.ch === 0 ? 'All-in' : (s.cur ? 'Sube a ' : 'Apuesta ') + to;
      s.cur = to; s.ac = {};
    } else return false;
    s.ac[i] = 1; pkNext(G, now); return true;
  }
  function pkEnd(G, now, show) {
    const s = G.s, L = live(s), won = {}; s.p = pot(s);
    if (!show) won[L[0]] = s.p;
    else {
      s.v = {}; const e = {}; L.forEach(i => { e[i] = best(s.H[i].concat(s.C)); s.v[i] = e[i].k; });
      let prev = 0;
      for (const lv of [...new Set(L.map(i => s.tot[i]))].sort((a, b) => a - b)) {
        let side = 0; for (const i in s.tot) side += Math.max(0, Math.min(s.tot[i], lv) - prev);
        const el = L.filter(i => s.tot[i] >= lv), top = Math.max(...el.map(i => e[i].v)), W = el.filter(i => e[i].v === top);
        const each = Math.floor(side / W.length); W.forEach((i, k) => { won[i] = (won[i] || 0) + each + (k === 0 ? side - each * W.length : 0); });
        prev = lv;
      }
      const top = L.reduce((a, b) => e[b].v > e[a].v ? b : a); s.hl = e[top].h;
    }
    for (const i in s.H) { const g = won[i] || 0; G.P[i].ch += g; s.w[i] = g - (s.tot[i] || 0); pay(G, +i, s.w[i]); }
    s.k = 'res'; s.t = -1; s.sh = show ? 1 : 0; phase(G, now, show ? 8000 : 3500);
  }
  function pkAct(G, i, a, now) {
    const s = G.s; if (a.t !== 'pa' || s.k !== 'bet' || s.t !== i || a.n !== s.tn) return false;
    return pkMove(G, i, a.m, a.to, now);
  }
  function equity(s, i) {
    const opp = live(s).length - 1, N = 60; let w = 0;
    for (let k = 0; k < N; k++) {
      const used = new Set([...s.H[i], ...s.C]), d = () => { let c; do c = rnd(52); while (used.has(c)); used.add(c); return c; };
      const C = s.C.slice(); while (C.length < 5) C.push(d());
      const me = best(s.H[i].concat(C)).v; let r = 1;
      for (let o = 0; o < opp; o++) { const v = best([d(), d()].concat(C)).v; if (v > me) { r = 0; break; } if (v === me) r = .5; }
      w += r;
    }
    return w / N;
  }
  function pkBot(G, i, now) {
    const s = G.s, mine = s.sb[i] || 0, owe = Math.min(s.cur - mine, G.P[i].ch), P = pot(s), n = live(s).length;
    const eq = equity(s, i), fair = 1 / n, edge = eq - fair, od = owe / (P + owe || 1), z = rf();
    const raise = f => { const to = Math.max(s.cur + s.mr, Math.round((s.cur + P * f) / 10) * 10); return pkMove(G, i, 'r', to, now) || pkMove(G, i, 'c', 0, now); };
    if (owe <= 0) return (edge > .12 && z < .7) || z < .07 ? raise(.4 + rf() * .4) : pkMove(G, i, 'c', 0, now);
    if (edge > .28 && z < .55) return raise(.6 + rf() * .5);
    if (eq > od + .04 + (owe > G.P[i].ch * .5 ? .08 : 0)) return pkMove(G, i, 'c', 0, now);
    return pkMove(G, i, 'f', 0, now);
  }
  function pkTick(G, now, away) {
    const s = G.s;
    if (s.k === 'bet') {
      const i = s.t, d = now - G.t0;
      if (G.P[i].b) { if (d > 1100 + (s.tn * 397 % 1100)) { pkBot(G, i, now); return true; } }
      else if (now >= G.dl || (away(i) && d > 4000)) { pkMove(G, i, 'f', 0, now); return true; }
      return false;
    }
    if (now < G.dl) return false;
    if (s.k === 'run') pkStreet(G, now); else nextRound(G, now);
    return true;
  }

  /* ---------- entrada única ---------- */
  function apply(G, pid, a, now, away) {
    if (!a || typeof a !== 'object') return false;
    const i = seat(G, pid), me = G.P[i];
    if (a.t === 'join') {
      if (typeof pid !== 'string' || !pid || pid.length > 90) return false;
      const n = clean(a.n) || 'Jugador', av = Math.abs(int(a.a)) % 6;
      if (me) { me.n = n; me.a = av; return true; }
      if (G.P.length < SEATS) { G.P.push({ id: pid, n, a: av, ch: START, d: 0, b: 0, mx: 0, bs: START }); return true; }
      const b = G.P.find(p => p.b); if (!b) return false;
      Object.assign(b, { id: pid, n, a: av, b: 0, t: '', sk: '' }); return true; // hereda la silla y las fichas del bot
    }
    if (a.t === 'reset') { // corta la partida y vacía las sillas de bots y ausentes; desde fuera, solo si no queda nadie de verdad
      if (!me && G.P.some((p, k) => !p.b && !away(k))) return false;
      G.P = G.P.filter((p, k) => !p.b && (p.id === pid || !away(k))); G.ph = 'lobby'; G.s = null; stand(G); return true;
    }
    if (!me) return false;
    switch (a.t) {
      case 'leave': if (G.ph === 'lobby') G.P.splice(i, 1); else { const b = mkBot(G); Object.assign(me, { id: b.id, n: b.n, a: b.a, b: 1, t: '', sk: b.sk }); } return true;
      case 'bot': if (G.ph !== 'lobby' || G.P.length >= SEATS) return false; G.P.push(mkBot(G)); return true;
      case 'kick': { const k = seat(G, a.id); if (G.ph !== 'lobby' || k < 0 || !(G.P[k].b || away(k))) return false; G.P.splice(k, 1); return true; }
      case 'cam': { const v = int(a.v), i = G.P.indexOf(me); if (v < 1 || v > canje(G, i)) return false; if (G.ph === 'lobby') { me.cam = (me.cam || 0) + v; me.ch = START - me.cam; } else me.ch -= v; me.cj = (me.cj || 0) + v; return true; } // cj: total cambiado, para que su móvil sume los puntos
      case 'sk': if (!SK.includes(a.v) || (me.sk || '') === a.v) return false; me.sk = a.v; return true;
      case 'len': if (G.ph !== 'lobby' || ![4, 6, 8].includes(a.v)) return false; G.len = a.v; return true;
      case 'sit': if (!['lobby', 'pick'].includes(G.ph) || !open(G).includes(a.v) || me.t === a.v) return false; me.t = a.v; return true;
      case 'up': if (!['lobby', 'pick'].includes(G.ph) || !me.t) return false; me.t = ''; return true;
      case 'stop': if (G.ph === 'lobby') return false; G.ph = 'lobby'; G.s = null; stand(G); return true;
      case 'ready': if (G.ph !== 'between') return false; G.ok[i] = 1; return true;
    }
    if (G.ph !== 'play' || !G.s) return false;
    return ({ ru: ruAct, bj: bjAct, cr: crAct, pk: pkAct })[G.game](G, i, a, now);
  }
  function tick(G, now, away) {
    if (G.ph === 'lobby' || G.ph === 'pick') return gather(G, now, away);
    if (G.ph === 'between') {
      if (now >= G.dl || (now > G.t0 + 1500 && G.P.every((p, i) => p.b || G.ok[i] || away(i)))) {
        if (G.blk < G.len) startPick(G); else { G.ph = 'end'; G.at = now; phase(G, now, 0); }
        return true;
      }
      return false;
    }
    if (G.ph === 'ajuste') { if (now < G.dl) return false; ronda(G, now); return true; }
    if (G.ph !== 'play') return false;
    return ({ ru: ruTick, bj: bjTick, cr: crTick, pk: pkTick })[G.game](G, now, away);
  }
  root.Casino = { GAMES, START, LOAN, MIN, SEATS, RED, HN, fresh, apply, tick, open, seat, net, canje, mult, bjVal, bjCan, best, pot, live, ruPay, clean, eval5 };
})(typeof window === 'undefined' ? globalThis : window);
