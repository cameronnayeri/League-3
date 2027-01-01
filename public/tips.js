'use strict';
/* The numbers on the hover cards. Each row: label, one value per rank, then what your stats add.
   ad = share of your damage, plus = share of the damage you gained since level 1, hp = share of your max health */
(root => { const D = (v, o) => ({ n: 'Damage', v, dmg: 1, ...o }), F = (n, v, u) => ({ n, v: Array.isArray(v) ? v : [v], u });
/* a damage row whose numbers are sliders (dk, see dmg in champs.js) shows what they are set to now */
const live = (d, r) => !r.dk ? r : { ...r, v: r.v.map((_, i) => d.kit[r.dk + 'Dmg'] + i * d.kit[r.dk + 'Up']), ad: d.kit[r.dk + 'Ad'] / 100 };
const ROWS = {}, GLOBAL = { 'eon.r': 1, 'clobber.r': 1 };
/* cards for everyone in champs.js are made from the same numbers the engine uses */
for (const [key, o] of Object.entries(root.Cast.LIST)) { const of = (id, k) => k === 'passive' ? id[0] === 'p' || id[0] === 'l' : id[0] === k, up = s => s[0].toUpperCase() + s.slice(1);
  ROWS[key] = Object.fromEntries(['passive', 'q', 'w', 'e', 'r'].map(k => [k, [...Object.entries(o.dmg).filter(([id]) => of(id, k)).map(([id, [n, v, q = {}]]) => D(v, { n, id, dk: q.kit, ad: q.ad, plus: q.plus, hp: q.pct, more: q.more })), ...Object.entries(o.kit).filter(([id]) => of(id, k) && !(o.quiet || []).includes(id)).map(([id, [n, v, u]]) => ({ n: up(k === 'passive' ? n.replace(/^Passive /, '') : n.slice(2)), v: [v], u, kit: id, up: (o.per || {})[id] }))]])); }
/* summoner spells: the card for one, at a level. key is D or F, or empty in the pickers */
const spell = (s, key, level = 1) => { const N = root.Tips.num || root.Moba, { BLINK, RUSH } = N, S = N.SPELLS[s] || {}, L = level - 1, cd = F('Cooldown', s === 'blink' ? BLINK.cd : s === 'rush' ? RUSH.cd : S.cd, ' s'), card = (name, text, rows) => ({ id: 'spell.' + s, key, name, text, rank: 1, rows: [...rows, cd] });
  switch (s) {
    case 'blink': return card('Blink', 'Blink toward the cursor. Goes over walls.', [F('Range', BLINK.len, ' units')]);
    case 'rush': return card('Rush', 'Gain move speed.', [F('Move speed', RUSH.up * 100, '% more'), F('Lasts', RUSH.dur, ' s')]);
    case 'ignite': return card('Ignite', 'Sets the enemy champion nearest the cursor on fire. They take damage over time, heal less and can be seen.', [F('Damage', S.dmg + S.dmgLv * L), F('Lasts', S.dur, ' s'), F('Heals less', S.cut, '%'), F('Range', S.range, ' units')]);
    case 'heal': return card('Heal', 'Heals you and the most hurt ally nearby, and gives you both a burst of speed.', [F('Heals', S.hp + S.hpLv * L), F('Move speed', S.up, '% more'), F('Ally within', S.ally, ' units')]);
    case 'barrier': return card('Barrier', 'Shields you for a moment.', [F('Shield', S.hp + S.hpLv * L), F('Lasts', S.dur, ' s')]);
    case 'exhaust': return card('Exhaust', 'Slows the enemy champion nearest the cursor and cuts the damage they deal.', [F('Slow', S.slow, '%'), F('Damage cut', S.weak, '%'), F('Lasts', S.dur, ' s'), F('Range', S.range, ' units')]);
    case 'cleanse': return card('Cleanse', 'Removes stuns, slows, roots, Ignite and Exhaust from you, even while stunned. New ones are shorter for a while.', [F('Shorter by', S.less, '%'), F('Lasts', S.dur, ' s')]);
    case 'teleport': return card('Teleport', 'Point at one of your towers, minions or allies. After a channel you appear there. Press again or S to stop.', [F('Channel', S.chan, ' s')]); } };
root.Tips = { ROWS, spell, value: (u, r, rank) => { const i = Math.min(r.v.length, Math.max(1, rank)) - 1; return r.now ? r.now(u, i) : r.v[i] + (r.ad || 0) * u.ad + (r.plus || 0) * (u.ad - u.def.ad) + (r.hp || 0) * u.max; },
  num: null, get(u, k, cool) { const d = u.def, { BLINK, RUSH } = root.Tips.num || root.Moba;
    if (k === 't') { const T = (root.Tips.num || root.Moba).TRINKET; return { id: 'trinket', key: 'Trinket, key 4', name: 'Lookout', text: 'Shows a place to your team at once, over walls and into smoke. Enemy champions in it stay revealed for a moment, even if they leave.', rank: 1, rows: [F('Lasts', T.dur, ' s'), F('Circle size', T.size, ' units'), F('Range', T.range, ' units'), F('Revealed for', T.show, ' s'), F('Cooldown', T.cd, ' s')] }; }
    if (k === 'd' || k === 'f') return root.Tips.spell((u.spells || { d: 'blink', f: 'rush' })[k], k.toUpperCase(), u.level);
    const id = u.key + '.' + k, kind = d.kit[k + 'Kind'] || d.kit.vKind /* a whole second kit: Snorkel */, worn = (d.worn && d.worn[u.chroma || 0]) || {} /* Rook's weapon */, said = worn.text || {}, text = (kind === 2 && (said[k + '2'] || d[k + '2'])) || said[k] || d[k], /* an ability made in two kinds: `only` says which rows go with which */ rows = ROWS[u.key][k].filter(r => { const o = d.only && d.only[r.kit || r.id]; return (!o || o === kind) && !(worn.off || []).includes(r.kit); }).map(r => r.kit ? { ...r, v: r.up ? Array.from({ length: k === 'r' ? 3 : 5 }, (_, i) => +(d.kit[r.kit] + i * d.kit[r.up]).toFixed(3)) : [d.kit[r.kit]] } : live(d, r)); if (k === 'passive') return { id: (kind === 2 && d.pics2 && d.pics2.passive) || id, key: 'Passive', name: text[0], text: text[1], rank: 1, rows };
    const fits = n => !d.only || !d.only[n] || d.only[n] === kind, far = (kind === 2 && d.kit[k + 'Far']) || (fits(k + 'Len') && d.kit[k + 'Len']) || 0, cds = (kind === 2 && d.cd2 && d.cd2[k] && d.cd2) || d.cd, pic = (kind === 2 && d.pics2 && d.pics2[k]) || id; /* a second kit with its abilities on other keys brings the pictures along */ if (GLOBAL[id]) rows.push({ n: 'Range', say: 'The whole map' }); if (cds[k][0]) rows.push({ n: 'Cooldown', v: cds[k], u: ' s', now: u.rank[k] && Math.abs(cool(u, k) - cds[k][u.rank[k] - 1]) > .01 ? () => cool(u, k) : null });
    return { id: pic, key: k.toUpperCase(), name: text[0], text: text[1], rank: u.rank[k], max: k === 'r' ? 3 : 5, rows, reach: far }; } };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Tips;
