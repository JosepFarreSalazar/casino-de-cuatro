/* Puntos y tienda. Se ganan jugando, no son fichas, y se guardan en este móvil. */
{
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem('casino4.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('casino4.' + k, JSON.stringify(v)); } catch {} } };
const SKINS = [['preso', 'Fuga de la trena', 150], ['rosa', 'Rosa chicle', 250], ['calzones', 'En calzoncillos', 400], ['leopardo', 'Leopardo hortera', 600], ['flamenca', 'La Faraona', 800], ['gallina', 'Gallina', 1000], ['oro', 'Oro macizo', 1800], ['sahur', 'Tung Tung Tung', 2500]];
const GESTOS = [['pedo', 'Tirarse un pedo', 100], ['llora', 'Llorar a moco tendido', 150], ['beso', 'Beso volado', 200], ['muerto', 'Hacerse el muerto', 200], ['risa', 'Reírse en la cara', 250], ['gallina', 'Baile de la gallina', 300], ['mangas', 'Corte de mangas', 350], ['billetes', 'Lluvia de billetes', 500], ['bofeton', 'Bofetón con guante', 700]];
let tengo = ls.get('tengo', []); if (!Array.isArray(tengo)) tengo = [];
const n0 = Number(ls.get('pts', 100)), T = window.Tienda = {
  SKINS, GESTOS, pts: Number.isFinite(n0) ? n0 : 100, sk: String(ls.get('sk', '')),
  tiene: k => tengo.includes(k),
  suma(n) { T.pts += n; ls.set('pts', T.pts); },
  compra(k) { // 's.oro' o 'g.pedo'
    const it = (k[0] === 's' ? SKINS : GESTOS).find(x => x[0] === k.slice(2)); if (!it || T.tiene(k) || T.pts < it[2]) return false;
    T.pts -= it[2]; tengo.push(k); ls.set('pts', T.pts); ls.set('tengo', tengo); return true;
  },
  viste(s) { if (s && !T.tiene('s.' + s)) return; T.sk = s; ls.set('sk', s); },
};
if (T.sk && !T.tiene('s.' + T.sk)) T.sk = '';
}
