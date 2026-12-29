// Reglas sin red ni pantalla: partidas enteras y la reunión en las mesas.  node test/motor.mjs
import '../engine.js';
const C = globalThis.Casino; let fallos = 0; const ok = (c, t) => { if (!c) fallos++; console.log(c ? 'OK   ' : 'FALLO', t); };
const no = () => false, corre = (G, t, ms, away = no) => { for (const f = t + ms; t < f; t += 100) C.tick(G, t, away); return t; }, sit = (G, i, v, t) => C.apply(G, 'h' + i, { t: 'sit', v }, t, no);
const mesa = (h, bots) => { const G = C.fresh(); for (let i = 0; i < h; i++) C.apply(G, 'h' + i, { t: 'join', n: 'H' + i, a: i }, 0, no); for (let i = 0; i < bots; i++) C.apply(G, 'h0', { t: 'bot' }, 0, no); return G; };
{ const G = mesa(4, 0); let t = 1000; sit(G, 0, 'bj', t); sit(G, 1, 'bj', t); t = corre(G, t, 40000); ok(G.ph === 'lobby', 'dos de cuatro no arrancan la mesa');
  sit(G, 2, 'bj', t); t = corre(G, t, 20000); ok(G.ph === 'lobby', 'la mayoría espera al que falta'); sit(G, 3, 'bj', t); t = corre(G, t, 3000); ok(G.ph === 'lobby', 'cuenta atrás'); t = corre(G, t, 3000); ok(G.ph === 'play' && G.game === 'bj' && G.blk === 1, 'los cuatro en el blackjack: empieza'); }
{ const G = mesa(3, 0); let t = 1000; sit(G, 0, 'pk', t); sit(G, 1, 'pk', t); t = corre(G, t, 24000); ok(G.ph === 'lobby', 'mayoría: 25 s de cortesía'); corre(G, t, 2500); ok(G.game === 'pk', 'y empieza sin esperar más'); }
{ const G = mesa(3, 0); let t = 1000; for (let i = 0; i < 3; i++) sit(G, i, 'ru', t); t = corre(G, t, 2000); C.apply(G, 'h1', { t: 'up' }, t, no); C.apply(G, 'h2', { t: 'up' }, t, no); t = corre(G, t, 9000); ok(G.ph === 'lobby' && !G.dl, 'levantarse para la cuenta'); }
{ const G = mesa(1, 0); sit(G, 0, 'ru', 1000); corre(G, 1000, 30000); ok(G.ph === 'lobby', 'uno solo no empieza'); }
{ const G = mesa(2, 0); sit(G, 0, 'cr', 1000); corre(G, 1000, 6000, i => i === 1); ok(G.game === 'cr', 'no se espera a un ausente'); }
{ const G = mesa(2, 1); let t = 1000; sit(G, 0, 'ru', t); sit(G, 1, 'ru', t); t = corre(G, t, 6000); G.P[1].ch = 0; let n = 0; while (G.ph === 'play' && n++ < 2000) t = corre(G, t, 100);
  ok(G.ph === 'ajuste' && G.v.join() === '1' && G.P[1].ch === C.LOAN && G.P[1].d === C.LOAN, 'a cero: visita de Tung Tung Tung Sahur y préstamo'); const s = G.sub; t = corre(G, t, 12000); ok(G.ph === 'ajuste', 'nadie pierde turno mientras tanto'); corre(G, t, 700); ok(G.ph === 'play' && G.sub === s && G.s.k === 'bet', 'y la partida sigue'); }
{ const G = mesa(1, 0); ok(C.apply(G, 'h0', { t: 'sk', v: 'oro' }, 0, no) && G.P[0].sk === 'oro' && !C.apply(G, 'h0', { t: 'sk', v: '<x>' }, 0, no), 'la skin viaja y solo valen las de la tienda'); }
{ const G = mesa(1, 0), a = v => C.apply(G, 'h0', { t: 'cam', v }, 0, no); ok(a(400) && G.P[0].ch === 600 && G.P[0].cj === 400 && !a(501) && !a(-5) && a(500) && !a(1) && G.P[0].ch === 100, 'cambiar fichas en el salón deja siempre 100');
  G.ph = 'pick'; G.P[0].ch = 900; G.P[0].d = 300; ok(C.canje(G, 0) === 500 && a(500) && G.P[0].ch === 400, 'lo prestado no se cambia'); G.ph = 'play'; ok(!a(10), 'en plena partida no se cambia'); }
let mal = 0;
for (let k = 0; k < 40; k++) { const G = mesa(1, 3); G.len = 4; let t = 1000, n = 0, last = '', roto = false;
  while (G.ph !== 'end' && n++ < 60000) {
    if (G.ph === 'lobby' || G.ph === 'pick') { const o = C.open(G); if (!G.P[0].t) sit(G, 0, o[n % o.length], t); if (G.ph === 'pick') last = G.last; }
    if (G.ph === 'between') C.apply(G, 'h0', { t: 'ready' }, t, no);
    if (G.ph === 'play' && G.blk > 1 && last === G.game) roto = true; if (G.P.some(p => p.ch < 0 || !Number.isInteger(p.ch))) roto = true;
    C.tick(G, t, no); t += 100;
  } if (G.ph !== 'end' || G.blk !== 4 || roto) mal++; }
ok(!mal, `40 partidas completas, sin repetir mesa ni fichas negativas (${mal} mal)`); console.log(fallos ? fallos + ' fallos' : 'TODO BIEN'); process.exit(fallos ? 1 : 0);
