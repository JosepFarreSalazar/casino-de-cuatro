// Cuatro móviles simulados entran en una sala por código y juegan.
//   node test/salas.mjs          -> con los servidores públicos reales
//   LOCAL=1 node test/salas.mjs  -> con servidores MQTT locales, y además provoca averías
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), LOCAL = !!process.env.LOCAL, SHOT = process.env.SHOT;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), MIME = { html: 'text/html', css: 'text/css', js: 'text/javascript', webp: 'image/webp', png: 'image/png', webmanifest: 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0] === '/' ? 'index.html' : path.normalize(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0);
const url = `http://localhost:${srv.address().port}/`, T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1), ...a), brokers = [];
let fallos = 0; const ok = (c, t) => { if (!c) fallos++; log(c ? 'OK   ' : 'FALLO', t); };
if (LOCAL) { const { Aedes } = require('aedes'), ws = require('ws'); for (let k = 0; k < 3; k++) { const a = await Aedes.createBroker(), h = http.createServer(), w = new ws.WebSocketServer({ server: h }); w.on('connection', (c, q) => a.handle(ws.createWebSocketStream(c), q)); await new Promise(r => h.listen(0, r)); brokers.push({ url: `ws://localhost:${h.address().port}/mqtt`, para: () => { w.clients.forEach(c => c.terminate()); h.close(); } }); } }
const b = await chromium.launch(), N = ['Lucía', 'Marcos', 'Irene', 'Dani'], pg = [];
const movil = async (n, u) => { const c = await b.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true }); if (LOCAL) await c.addInitScript(`window.CASINO_BROKERS=${JSON.stringify(brokers.map(x => x.url))}`); const p = await c.newPage(); p.nombre = n; p.on('pageerror', e => { fallos++; log('ERROR', n, e.message); }); await p.goto(u); return p; };
const ve = p => p.evaluate(() => ({ t: document.getElementById('ttl').textContent, s: [...document.querySelectorAll('.st b,.fan4 b')].map(x => x.textContent).join(), aus: [...document.querySelectorAll('.st em')].filter(x => x.textContent === 'Ausente').length, m: [...document.querySelectorAll('.st .ch')].map(x => x.textContent).join() }));
const espera = async (f, ms, t) => { const f0 = Date.now(); while (Date.now() - f0 < ms) { if (await f().catch(() => false)) { ok(true, `${t} (${((Date.now() - f0) / 1000).toFixed(1)} s)`); return true; } await new Promise(r => setTimeout(r, 150)); } ok(false, t); return false; };
const todos = async f => (await Promise.all(pg.map(ve))).every(f), foto = (p, n) => SHOT && p.screenshot({ path: `${SHOT}/${n}.png` });
const sienta = async p => { await p.fill('#name', p.nombre); await p.click(`.avs button:nth-child(${N.indexOf(p.nombre) + 1})`); await p.click('[data-a=join]'); };
// juega solo: pulsa lo primero que se ofrezca
const juega = async (ms, hasta) => { const f0 = Date.now(); while (Date.now() - f0 < ms) { if (hasta && await hasta()) return true; await Promise.all(pg.map(p => p.evaluate(() => { const q = s => { const e = [...document.querySelectorAll(s)].find(e => !e.disabled); if (e) e.click(); return !!e; }; q('button[data-a=pick]') || q('[data-a=rok][data-v="1"]') || q('[data-a=bb]') || q('[data-a=cb]') || q('[data-a=bh][data-v=s]') || (document.getElementById('mx') && parseFloat(document.getElementById('mx').textContent.slice(1).replace(',', '.')) > 1.15 && q('[data-a=co]')) || q('[data-a=pa][data-v=c]') || q('[data-a=ready]'); }).catch(() => {}))); await new Promise(r => setTimeout(r, 250)); } return false; };

const a = await movil('Lucía', url); await foto(a, 'w-inicio'); await a.click('[data-a=crea]'); await a.waitForSelector('.cod b', { timeout: 15000 });
const code = await a.textContent('.cod b'); pg.push(a); log('sala creada'); await a.waitForSelector('#name', { timeout: 20000 }); await sienta(a); await espera(async () => (await ve(a)).s.includes('Lucía'), 9000, 'quien crea la sala se sienta'); await foto(a, 'w-sala');
const m = await movil('Marcos', url); await m.fill('#code', ' ' + code.toLowerCase()); await foto(m, 'w-codigo'); await m.click('[data-a=entra]'); pg.push(m); // uno teclea el código en minúsculas
for (const n of N.slice(2)) pg.push(await movil(n, url + '#' + code)); // los otros abren el enlace
for (const p of pg.slice(1)) { await p.waitForSelector('#name', { timeout: 20000 }); await p.waitForTimeout(400); await sienta(p); }
await espera(() => todos(x => N.every(n => x.s.includes(n))), 12000, 'los cuatro se ven sentados'); await foto(pg[2], 'w-llena');
if (LOCAL) { const o = await movil('Otro', url + '#BBBBB'); await o.waitForSelector('#name', { timeout: 15000 }); ok(!(await ve(o)).s.includes('Lucía'), 'otra sala no ve esta mesa'); await o.context().close(); }
await pg[3].click('[data-a=start]'); await espera(() => todos(x => x.t.startsWith('Prueba 1')), 6000, 'empieza en los cuatro móviles');
await juega(9000, () => todos(x => /\d\/\d/.test(x.t))); ok(await todos(x => /\d\/\d/.test(x.t)), 'están jugando: ' + (await ve(a)).t);
if (LOCAL) {
  const arb = async () => { for (const p of pg) if (await p.evaluate(() => window.__arb && window.__arb())) return p; return pg[0]; };
  brokers[0].para(); log('cae el servidor 1'); await juega(3500); const x = await Promise.all(pg.map(ve)); ok(x.every(v => !v.aus && v.t === x[0].t), 'la partida sigue sin él');
  const h = await arb(), i = pg.indexOf(h), n = h.nombre, c = h.context(); await h.close(); pg.splice(i, 1); log('se cierra el móvil del árbitro', n);
  await espera(() => todos(v => v.aus === 1), 12000, 'otro móvil toma el mando y sale ausente'); await juega(2500);
  const v = await c.newPage(); v.nombre = n; v.on('pageerror', e => { fallos++; log('ERROR', e.message); }); await v.goto(url + '#' + code); pg.push(v); await espera(() => todos(x => x.s.includes('Tú') && !x.aus && x.s.split(',').length === 4), 12000, 'vuelve a su silla con el enlace');
  await pg[0].context().setOffline(true); await pg[0].evaluate(() => 0); brokers[1].para(); log('cae el servidor 2'); await juega(2500); await pg[0].context().setOffline(false); await espera(() => todos(x => !x.aus), 15000, 'siguen con un solo servidor');
  await Promise.all(pg.map(p => p.reload())); await espera(() => todos(x => /Prueba|\d\/\d/.test(x.t) && x.s.includes('Tú') && !x.aus), 15000, 'recargan todos y la partida continúa');
}
await foto(pg[0], 'w-juego'); await juega(LOCAL ? 3000 : 25000); const z = await Promise.all(pg.map(ve)); ok(z.every(v => v.t.split(' ')[0] === z[0].t.split(' ')[0] && v.m === z[0].m), 'los cuatro ven las mismas fichas: ' + z[0].m);
if (!LOCAL) for (const u of ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt']) { const p = await b.newPage(); await p.goto(url); log('servidor', u, await p.evaluate(u => new Promise(r => { const t0 = Date.now(), c = mqtt.connect(u, { connectTimeout: 7000, reconnectPeriod: 0 }); c.on('connect', () => { r('responde en ' + (Date.now() - t0) + ' ms'); c.end(true); }); c.on('error', () => r('error')); c.on('close', () => r('no conecta')); setTimeout(() => r('sin respuesta'), 9000); }), u)); await p.close(); }
await b.close(); log(fallos ? fallos + ' fallos' : 'TODO BIEN'); process.exit(fallos ? 1 : 0);
