/* Red del casino: salas por código sobre servidores MQTT públicos (WebSocket seguro).
   - Cada móvil publica su "presencia" (un objeto pequeño y completo) en todos los servidores a la vez;
     quien recibe se queda con la más nueva, así que si un servidor cae la partida sigue por los otros.
   - Todo viaja cifrado (AES-GCM) con una clave que sale del código de sala. El servidor no ve apodos ni jugadas. */
{
const BROKERS = window.CASINO_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const LETRAS = 'BCDFGHJKLMNPQRTVWXYZ', LARGO = 5; // sin vocales ni letras que se confundan
const VIVO = 12000; // sin noticias en este tiempo (ms), el móvil sale de la lista
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const limpia = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').split('').filter(c => LETRAS.includes(c)).join('').slice(0, LARGO);
const nuevo = () => { let s = ''; while (s.length < LARGO) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 240) s += LETRAS[b % 20]; } return s; };

async function claves(code) {
  const te = new TextEncoder(), base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  const p = salt => ({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('casino-de-cuatro/' + salt), iterations: 60000 });
  const id = [...new Uint8Array(await crypto.subtle.deriveBits(p('tema'), base, 96))].map(x => x.toString(16).padStart(2, '0')).join('');
  return { tema: 'casino4/v1/' + id, key: await crypto.subtle.deriveKey(p('clave'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
}

async function sala(code) {
  const { tema, key } = await claves(code), te = new TextEncoder(), td = new TextDecoder();
  const yo = rnd(8), mio = { peer: yo, by: null, isMe: true, sameTab: true, kind: 'viewer', presence: {}, updatedAt: Date.now() };
  const otros = new Map(), alCambiar = [], alConectar = [], cli = [];
  const alMover = [];
  let seq = 0, pasos = 0, timer = 0, on = false, ultimo = 0;
  const avisa = () => { for (const f of alCambiar) f(); };
  const hayRed = () => cli.some(c => c.m && c.m.connected && c.sub);
  const estado = () => { const v = hayRed(); if (v !== on) { on = v; for (const f of alConectar) f(on); } };

  // paso corto: solo la posición en el salón, sin reenviar la presencia entera
  async function mueve(m) { const q = ++pasos; await manda({ p: yo, q, m }); }
  async function envia(extra) { const s = ++seq; ultimo = Date.now(); await manda({ p: yo, s, d: mio.presence, ...extra }); }
  async function manda(o) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o))));
    const buf = new Uint8Array(12 + ct.length); buf.set(iv); buf.set(ct, 12);
    for (const c of cli) if (c.m && c.m.connected && c.sub) c.m.publish(tema, buf, { qos: 0 });
  }
  const pronto = () => { if (!timer) timer = setTimeout(() => { timer = 0; envia().catch(() => {}); }, Math.max(20, 120 - (Date.now() - ultimo))); };

  async function llega(c, buf) {
    c.rx = Date.now(); if (buf.length < 30 || buf.length > 12000) return;
    let o; try { o = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12)))); } catch { return; } // no es de esta sala
    if (!o || typeof o.p !== 'string' || o.p === yo) return;
    if (Array.isArray(o.m)) { const x = otros.get(o.p); if (!x || !(o.q > (x.q || 0)) || o.m.length > 6 || !o.m.every(v => Number.isFinite(v) || (typeof v === 'string' && v.length < 40))) return; x.q = o.q; x.updatedAt = Date.now(); for (const f of alMover) f(x.presence.id, o.m); return; }
    if (!Number.isFinite(o.s) || !o.d || typeof o.d !== 'object') return;
    const q = otros.get(o.p); if (q && o.s <= q.s) return; // repetido por otro servidor, o viejo
    if (!q && otros.size > 40) return;
    otros.set(o.p, { s: o.s, q: q ? q.q : 0, peer: o.p, by: null, isMe: false, sameTab: false, kind: 'viewer', presence: o.d, updatedAt: Date.now() });
    if (o.hi && seq) pronto(); // alguien acaba de llegar: le cuento cómo estoy
    avisa();
  }
  function conecta(c) {
    if (c.m) { try { c.m.end(true); } catch {} }
    c.sub = false; c.rx = Date.now();
    const m = c.m = mqtt.connect(c.url, { clientId: 'c4' + rnd(9), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 7000, protocolVersion: 4 });
    m.on('connect', () => { if (c.m !== m) return; m.subscribe(tema, { qos: 0 }, e => { if (e || c.m !== m) return; c.sub = true; c.rx = Date.now(); estado(); envia({ hi: 1 }).catch(() => {}); }); });
    m.on('message', (t, buf) => { if (c.m === m) llega(c, new Uint8Array(buf)); });
    m.on('close', () => { if (c.m === m) { c.sub = false; estado(); } }); m.on('error', () => {});
  }
  for (const url of BROKERS) { const c = { url }; cli.push(c); conecta(c); }

  setInterval(() => {
    const now = Date.now(); let ch = false;
    for (const [k, p] of otros) if (now - p.updatedAt > VIVO) { otros.delete(k); ch = true; }
    // mis propios mensajes vuelven siempre; si llevo rato sin oír nada, el móvil ha dejado la conexión colgada
    if (!document.hidden) for (const c of cli) if (c.sub && now - c.rx > 9000 && now - ultimo < 4000) conecta(c);
    estado(); if (ch) avisa();
  }, 1000);
  const despierta = () => { if (document.hidden) return; for (const c of cli) if (!c.m.connected || Date.now() - c.rx > 6000) conecta(c); else envia({ hi: 1 }).catch(() => {}); };
  document.addEventListener('visibilitychange', despierta); addEventListener('online', despierta);
  addEventListener('pagehide', () => { mio.presence = { ...mio.presence, on: 0, g: null }; envia().catch(() => {}); });

  return {
    connected: () => on, move: m => { mueve(m).catch(() => {}); }, onMove: f => alMover.push(f),
    peers: () => [mio, ...otros.values()],
    onPeers: f => { alCambiar.push(f); setTimeout(f, 0); }, onConnection: f => { alConectar.push(f); setTimeout(() => f(on), 0); },
    presence: async patch => { const p = { ...mio.presence }; for (const k in patch) if (patch[k] === null) delete p[k]; else p[k] = patch[k]; mio.presence = p; mio.updatedAt = Date.now(); pronto(); },
  };
}

/* memoria de este móvil: la mesa de cada sala y el palmarés */
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem('casino4.' + k)) ?? d; } catch { return d; } };
const pon = (k, v) => { try { localStorage.setItem('casino4.' + k, JSON.stringify(v)); } catch {} };
window.Red = { nuevo, limpia, LARGO, sala, lee, pon };
}
