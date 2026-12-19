'use strict';
/* The numbers on the hover cards. Each row: label, one value per rank, then what your stats add.
   ad = share of your damage, plus = share of the damage you gained since level 1, hp = share of your max health */
(root => { const { VN, EZ, JX, SK, CHAMPS, BLINK, RUSH } = root.Moba, pc = a => a.map(v => +(v * 100).toFixed(2));
const D = (v, o) => ({ n: 'Damage', v, dmg: 1, ...o }), F = (n, v, u) => ({ n, v: Array.isArray(v) ? v : [v], u });
const K = (n, k, u) => ({ n, v: [CHAMPS.snork.kit[k]], u, kit: k }); // a number that has its own slider
const ROWS = {
  snork: { passive: [K('Sees them for', 'see', ' s')], q: [D(SK.q, { n: 'Each shot', ad: .65 }), K('Range', 'qLen', ' units'), K('Wait between shots', 'qGap', ' s'), K('Time for the second', 'qTime', ' s')], w: [F('Attack speed', SK.w, '% more'), K('Range through it', 'wLong', '% more'), K('Damage through it', 'wHurt', '% more'), { n: 'Sniper shot', say: 'The whole map' }, K('Stands for', 'wTime', ' s')], e: [D(SK.e, { ad: .5 }), K('Dash', 'eLen', ' units'), K('Splash reaches back', 'eWake', ' units')],
    r: [D(SK.r1, { n: 'First shot', plus: .5 }), D(SK.r2, { n: 'Second shot', plus: .7 }), D(SK.r3, { n: 'Sniper shot', plus: .9, more: '20 / 25 / 30% of health they are missing' }), K('Left at full range, shots 1 and 2', 'far', '% of the damage'), K('First shot slow', 'r1Slow', '% for 1.5 s'), K('Second shot slow', 'r2Slow', '% for 1.5 s'), K('Sniper range', 'r3Len', ' units'), K('Time for all three', 'rTime', ' s')] },
  wren: { passive: [F('Next attack', 35, '% more')], q: [D([50, 80, 110, 140, 170], { ad: .6 })], w: [D([60, 100, 140, 180, 220], { ad: .7, more: '40% of what you blocked' }), F('Around you', 300, ' units')],
    e: [D([50, 85, 120, 155, 190], { n: 'Knife', ad: .5 }), D([30, 55, 80, 105, 130], { n: 'Leap', ad: .5 })], r: [D([160, 280, 400], { ad: .9, more: '25% of health they are missing' }), F('Slow', 50, '%')] },
  anvil: { passive: [F('Shield per catch', 3, '% of max health')], q: [D([60, 105, 150, 195, 240], { ad: .8 }), F('Slow', 40, '% for 1.25 s')], w: [D([80, 130, 180, 230, 280], { n: 'Shield', hp: .08 }), D([20, 32, 44, 56, 68], { n: 'Burn each second', hp: .02 }), F('Lasts', 3.5, ' s')],
    e: [D([60, 100, 140, 180, 220], { ad: .6 }), D([60], { n: 'Into a wall', ad: .4 }), F('Wall stun', 1.25, ' s')], r: [D([90, 140, 190], { n: 'Each slam', ad: .4 }), F('Knock up', .8, ' s'), F('Around you', 420, ' units')] },
  vayne: { passive: [], q: [{ n: 'Next shot adds', v: pc(VN.pct), u: '% of your damage', now: (u, i) => VN.pct[i] * u.ad }], w: [F('True damage', pc(VN.w), '% of their max health'), F('At least', VN.wMin), F('At most on monsters', 200)],
    e: [D(VN.e, { plus: .5 }), F('Into a wall', VN.wall, ' more'), F('Wall stun', 1.5, ' s')], r: [F('Lasts', VN.rDur, ' s'), F('Extra damage', VN.rAd), F('Tumble cooldown', pc(VN.cut), '% shorter')] },
  ezreal: { passive: [F('Attack speed', 10, '% per stack')], q: [D(EZ.q, { ad: 1.3 })], w: [D(EZ.w, { n: 'When popped', plus: 1.15 }), F('Mark lasts', 4, ' s')], e: [D(EZ.e, { plus: .6 })], r: [D(EZ.r, { n: 'Champions', plus: 1.1 }), D(EZ.rMin, { n: 'Everyone else', plus: 1.1 })] },
  jinx: { passive: [F('Lasts', 6, ' s')], q: [F('Rocket range', JX.reach, ' more'), F('Rocket damage', 10, '% more'), F('Full minigun speed', [0, 1, 2, 3, 4].map(i => +((JX.first[i] + 2 * JX.more[i]) * 100).toFixed(1)), '% more')], w: [D(JX.w, { ad: 1.4 }), F('Slow', pc(JX.slow), '% for 2 s')],
    e: [D(JX.e), F('Holds for', 1.5, ' s')], r: [D(JX.r, { n: 'At full distance', plus: 1.2 }), F('Plus', pc(JX.miss), '% of missing health'), F('Up close', 10, '% of the damage')] } };
const GLOBAL = { 'ezreal.r': 1, 'jinx.r': 1 };
/* cards for everyone in champs.js are made from the same numbers the engine uses */
for (const [key, o] of Object.entries((root.Cast || require('./champs.js')).LIST)) { const of = (id, k) => k === 'passive' ? id[0] === 'p' || id[0] === 'l' : id[0] === k, up = s => s[0].toUpperCase() + s.slice(1);
  ROWS[key] = Object.fromEntries(['passive', 'q', 'w', 'e', 'r'].map(k => [k, [...Object.entries(o.dmg).filter(([id]) => of(id, k)).map(([, [n, v, q = {}]]) => D(v, { n, ad: q.ad, plus: q.plus, hp: q.pct, more: q.more })), ...Object.entries(o.kit).filter(([id]) => of(id, k)).map(([id, [n, v, u]]) => ({ n: up(k === 'passive' ? n.replace(/^Passive /, '') : n.slice(2)), v: [v], u, kit: id }))]])); }
root.Tips = { ROWS, value: (u, r, rank) => { const i = Math.min(r.v.length, Math.max(1, rank)) - 1; return r.now ? r.now(u, i) : r.v[i] + (r.ad || 0) * u.ad + (r.plus || 0) * (u.ad - u.def.ad) + (r.hp || 0) * u.max; },
  num: null, get(u, k, cool) { const d = u.def, { BLINK, RUSH } = root.Tips.num || root.Moba;
    if (k === 'd') return { id: 'd', key: 'D', name: 'Blink', text: 'A short hop toward the cursor, even over walls.', rank: 1, rows: [F('Range', BLINK.len, ' units'), F('Cooldown', BLINK.cd, ' s')] };
    if (k === 'f') return { id: 'f', key: 'F', name: 'Rush', text: 'Run faster for a while.', rank: 1, rows: [F('Move speed', RUSH.up * 100, '% more'), F('Lasts', RUSH.dur, ' s'), F('Cooldown', RUSH.cd, ' s')] };
    const id = u.key + '.' + k, rows = ROWS[u.key][k].map(r => r.kit ? { ...r, v: [d.kit[r.kit]] } : r); if (k === 'passive') return { id, key: 'Passive', name: d.passive[0], text: d.passive[1], rank: 1, rows };
    const far = d.reach[k]; if (GLOBAL[id]) rows.push({ n: 'Range', say: 'The whole map' }); else if (far) rows.push(F('Range', far, ' units')); if (d.cd[k][0]) rows.push({ n: 'Cooldown', v: d.cd[k], u: ' s', now: u.rank[k] && Math.abs(cool(u, k) - d.cd[k][u.rank[k] - 1]) > .01 ? () => cool(u, k) : null });
    return { id, key: k.toUpperCase(), name: d[k][0], text: d[k][1], rank: u.rank[k], max: k === 'r' ? 3 : 5, rows, reach: GLOBAL[id] ? 0 : far || (id === 'wren.w' ? 300 : id === 'anvil.w' ? 290 : 0) }; } };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Tips;
