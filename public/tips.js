'use strict';
/* The numbers on the hover cards. Each row: label, one value per rank, then what your stats add.
   ad = share of your damage, plus = share of the damage you gained since level 1, hp = share of your max health */
(root => { const D = (v, o) => ({ n: 'Damage', v, dmg: 1, ...o }), F = (n, v, u) => ({ n, v: Array.isArray(v) ? v : [v], u });
const ROWS = {}, GLOBAL = { 'eon.r': 1 };
/* cards for everyone in champs.js are made from the same numbers the engine uses */
for (const [key, o] of Object.entries(root.Cast.LIST)) { const of = (id, k) => k === 'passive' ? id[0] === 'p' || id[0] === 'l' : id[0] === k, up = s => s[0].toUpperCase() + s.slice(1);
  ROWS[key] = Object.fromEntries(['passive', 'q', 'w', 'e', 'r'].map(k => [k, [...Object.entries(o.dmg).filter(([id]) => of(id, k)).map(([, [n, v, q = {}]]) => D(v, { n, ad: q.ad, plus: q.plus, hp: q.pct, more: q.more })), ...Object.entries(o.kit).filter(([id]) => of(id, k)).map(([id, [n, v, u, names]]) => ({ n: up(k === 'passive' ? n.replace(/^Passive /, '') : n.slice(2)), v: [v], u, kit: id, names }))]])); }
root.Tips = { ROWS, value: (u, r, rank) => { const i = Math.min(r.v.length, Math.max(1, rank)) - 1; return r.now ? r.now(u, i) : r.v[i] + (r.ad || 0) * u.ad + (r.plus || 0) * (u.ad - u.def.ad) + (r.hp || 0) * u.max; },
  num: null, get(u, k, cool) { const d = u.def, { BLINK, RUSH } = root.Tips.num || root.Moba;
    if (k === 'd') return { id: 'd', key: 'D', name: 'Blink', text: 'A short hop toward the cursor, even over walls.', rank: 1, rows: [F('Range', BLINK.len, ' units'), F('Cooldown', BLINK.cd, ' s')] };
    if (k === 'f') return { id: 'f', key: 'F', name: 'Rush', text: 'Run faster for a while.', rank: 1, rows: [F('Move speed', RUSH.up * 100, '% more'), F('Lasts', RUSH.dur, ' s'), F('Cooldown', RUSH.cd, ' s')] };
    const id = u.key + '.' + k, rows = ROWS[u.key][k].map(r => r.kit ? { ...r, v: [d.kit[r.kit]], say: r.names && r.names[Math.round(d.kit[r.kit]) - 1] } : r); if (k === 'passive') return { id, key: 'Passive', name: d.passive[0], text: d.passive[1], rank: 1, rows };
    const far = d.kit[k + 'Len'] || 0; if (GLOBAL[id]) rows.push({ n: 'Range', say: 'The whole map' }); if (d.cd[k][0]) rows.push({ n: 'Cooldown', v: d.cd[k], u: ' s', now: u.rank[k] && Math.abs(cool(u, k) - d.cd[k][u.rank[k] - 1]) > .01 ? () => cool(u, k) : null });
    return { id, key: k.toUpperCase(), name: d[k][0], text: d[k][1], rank: u.rank[k], max: k === 'r' ? 3 : 5, rows, reach: far }; } };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Tips;
