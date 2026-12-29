/* Puntos y tienda. Se ganan jugando, no son fichas, y se guardan en este móvil. */
{
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem('casino4.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('casino4.' + k, JSON.stringify(v)); } catch {} } };
const SKINS = [['preso', 'Fuga de la trena', 150], ['rosa', 'Rosa chicle', 250], ['calzones', 'En calzoncillos', 400], ['leopardo', 'Leopardo hortera', 600], ['flamenca', 'La Faraona', 800], ['gallina', 'Gallina', 1000], ['oro', 'Oro macizo', 1800], ['bananini', 'Chimpanzini Bananini', 900], ['bobrito', 'Bobrito Bandito', 1200], ['lirili', 'Lirili Larila', 1400], ['patapim', 'Brr Brr Patapim', 1600], ['cappuccina', 'Ballerina Cappuccina', 2000], ['sahur', 'Tung Tung Tung Sahur', 2500], ['payaso', 'Payaso 67', 2670], ['tralalero', 'Tralalero Tralala', 3000]];
const GESTOS = [['pedo', 'Tirarse un pedo', 100], ['mewing', 'Mewing', 150], ['npc', 'Modo NPC', 200], ['aura', 'Farmear aura', 300], ['crash', 'Crash out', 350], ['llora', 'Llorar a moco tendido', 150], ['beso', 'Beso volado', 200], ['muerto', 'Hacerse el muerto', 200], ['risa', 'Reírse en la cara', 250], ['gallina', 'Baile de la gallina', 300], ['mangas', 'Corte de mangas', 350], ['billetes', 'Lluvia de billetes', 500], ['bofeton', 'Bofetón con guante', 700]];
let tengo = ls.get('tengo', []); if (!Array.isArray(tengo)) tengo = [];
SKINS.sort((a, b) => a[2] - b[2]); GESTOS.sort((a, b) => a[2] - b[2]);
const n0 = Number(ls.get('pts', 100)), T = window.Tienda = {
  SKINS, GESTOS, pts: Number.isFinite(n0) ? n0 : 100, sk: String(ls.get('sk', '')),
  tiene: k => tengo.includes(k),
  suma(n) { T.pts += n; ls.set('pts', T.pts); },
  compra(k) { // 's.oro' o 'g.pedo'
    const it = (k[0] === 's' ? SKINS : GESTOS).find(x => x[0] === k.slice(2)); if (!it || T.tiene(k) || T.pts < it[2]) return false;
    T.pts -= it[2]; tengo.push(k); ls.set('pts', T.pts); ls.set('tengo', tengo); return true;
  },
  album: (x => Array.isArray(x) ? x : [])(ls.get('album', [])),
  cromo(k) { if (T.album.includes(k)) return 0; T.album.push(k); ls.set('album', T.album); const n = T.album.length >= 6 ? 367 : 40; T.suma(n); return n; }, // hablar con cada bicho
  FAUNA: {
    bobrito: ['Bobrito Bandito', ['Yo no robo. Cobro la tasa Fanum.', 'Bonito coche. Lástima que sea mío.', 'Dame el 67 por ciento y no he visto nada.'], 'Jugar al trile con Bobrito'],
    cappuccina: ['Ballerina Cappuccina', ['Mimimimi. Con espuma, por favor.', 'Mi ex era ninja. No se lo vi venir.', 'Bailo mejor que tú apuestas.'], 'Bailar con Cappuccina'],
    bananini: ['Chimpanzini Bananini', ['Me pelo, pero no me rompo.', '¡Uh, uh! Eso en mono es all-in.', 'Tres pieles. Tú sabrás a quién.'], 'Pedirle plátanos a Bananini'],
    patapim: ['Brr Brr Patapim', ['Brr, brr. ¡Me han robado el sombrero!', 'Se me cayó. Tengo los pies grandes, no la vista.', 'Sin sombrero soy solo un árbol con nariz.'], 'Buscar el sombrero de Patapim'],
    tralalero: ['Tralalero Tralala', ['Tres zapatillas. Pagué dos.', 'Corro más que La fuga.', 'Aquí el pez gordo soy yo.'], 'Echar una carrera a Tralalero'],
    lirili: ['Lirili Larila', ['Paro el tiempo, no tus pérdidas.', 'Sandalias en un club. Eso es aura.', 'Cinco segundos. Empuja a quien quieras.'], 'Parar el tiempo con Lirili'],
  },
  viste(s) { if (s && !T.tiene('s.' + s)) return; T.sk = s; ls.set('sk', s); },
};
if (T.sk && !T.tiene('s.' + T.sk)) T.sk = '';
}
