/* Fungo's bomb and bat (key beebo), the kit "Get under it": a toss comes to his bat twice. On the way down it is a drive, on the hop a lob, and under his own lob he can hit it again */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000, say = process.argv.includes('say');
const mk = (set = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'beebo');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; for (const b of w.units) if (b.kind === 'building') b.range = 0;
  u.rank.q = u.rank.w = u.rank.e = u.rank.r = 1; u.level = 6; for (const id in set) w.set('CHAMPS.beebo.kit.' + id, set[id]);
  const put = (c, x, y) => { c.x = c.px = x; c.y = c.py = y; }, shows = []; put(u, X, Y); u.fx = 1; u.fy = 0; w.tick();
  const foes = []; const go = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const d of foes) d.low = Math.min(d.low, d.hp); shows.push(...w.events.filter(e => e.k === 'show')); if (f) f(i / 60); } };
  const foe = (x, y) => { const d = w.hack.dummy(x, y, 'clobber'); d.post = null; go(.05); d.max = d.hp = HP; d.regen = 0; put(d, x, y); d.low = HP; foes.push(d); return d; };
  return { w, u, go, foe, put, shows, K: u.def.kit, s: c => w.send('me', c), bomb: () => w.zones.find(z => z.k === 'bbbomb' && !z.done), n: s => shows.filter(e => e.s === s) };
};
/* tosses, then swings with `key` so that the bat arrives `at` seconds after the toss, at a cursor `far` away */
const swing = (at, o = {}) => {
  const t = mk(o.set), far = o.far || 500; for (const f of o.foes || []) (t.ds = t.ds || []).push(t.foe(...f)); t.s({ k: 'q', x: X + 300, y: Y }); t.go(at - .1); t.s({ k: o.key || 'w', x: X + far, y: Y }); t.go(.12);
  return t;
};
const end = t => { t.go(3); const b = t.n('bbboom')[0]; return b && Math.hypot(b.x - X, b.y - Y); };
const hows = []; for (let at = .2; at < 1.36; at += .02) { const t = swing(at), L = t.u.bbLast; hows.push([at, L.how, L.q]); if (say) console.log(at.toFixed(2), L.how.padEnd(6), L.q, L.off.toFixed(2)); }
const order = hows.map(h => h[1]).filter((h, i, l) => h !== l[i - 1]);
ok('later and later: whiff, drive, whiff, lob, whiff', order.join() === 'whiff,drive,whiff,lob,whiff', order.join());
const n = (how, q) => hows.filter(h => h[1] === how && h[2] === q).length * .02;
ok('each beat has a clean middle and sloppy edges', n('drive', 'clean') > .1 && n('drive', 'sloppy') > .1 && n('lob', 'clean') > .1 && n('lob', 'sloppy') > .1, n('drive', 'clean').toFixed(2), n('drive', 'sloppy').toFixed(2));
{ const t = swing(.5, { foes: [[X + 600, Y]] }), far = end(t); ok('drive: flat, into the first body', far > 480 && far < 620 && t.ds[0].low < HP, far | 0); }
{ const t = swing(.5), far = end(t); ok('drive: with nobody there it blows up at the end of its reach', Math.abs(far - 55 - 750) < 40, far | 0); }
{ const a = swing(.5, { foes: [[X + 600, Y]] }), b = swing(.62, { foes: [[X + 600, Y]] }); end(a); end(b); const da = HP - a.ds[0].low, db = HP - b.ds[0].low; ok('a sloppy hit does two thirds', Math.abs(db / da - .67) < .02, da | 0, db | 0); }
{ const t = swing(1, { far: 500, foes: [[X + 250, Y], [X + 500, Y]] }), far = end(t); ok('lob: over the one in the way, onto the cursor', Math.abs(far - 500) < 5 && t.ds[0].low === HP && t.ds[1].low < HP, far | 0); }
{ const t = swing(1, { far: 60 }), far = end(t); ok('lob: never closer than its least', Math.abs(far - 300) < 5, far | 0); }
{ const t = swing(.8); ok('a whiff leaves the bomb and spends the bat', t.u.bbLast.how === 'whiff' && !!t.bomb() && t.u.cd.w > 1.5, t.u.cd.w.toFixed(1)); }
{ const t = swing(1); ok('a hit does not spend the bat', t.u.bbLast.how === 'lob' && !(t.u.cd.w > 0)); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(2); ok('never hit, it is a dud: no blast', !t.bomb() && !t.n('bbboom').length && t.n('bbdud').length === 1); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.3); t.put(t.u, X + 200, Y + 100); t.go(.02); const z = t.bomb(); ok('the toss comes with him', z && Math.abs(z.x - X - 255) < 5 && Math.abs(z.y - Y - 100) < 5); }
/* under his own lob */
const under = (wait, o = {}) => { const t = swing(1, { far: 300, foes: o.foes }), z = t.bomb(); t.put(t.u, X + 300, Y); t.go(z.T - z.lt - .1 - wait); t.s({ k: 'w', x: X + 300, y: Y + 500 }); t.go(.12); return t; };
{ const t = under(.03, { foes: [[X + 300, Y + 380]] }), L = t.u.bbLast; t.go(2); const b = t.n('bbboom'); ok('under his lob, a swing as it lands drives it on', L.how === 'crack' && b.length === 1 && b[0].y > Y + 250 && t.ds[0].low < HP, L.how, b[0] && (b[0].y - Y) | 0); }
{ const a = swing(.5, { foes: [[X + 600, Y]] }); end(a); const t = under(.03, { foes: [[X + 300, Y + 380]] }); t.go(2); const r = (HP - t.ds[0].low) / (HP - a.ds[0].low); ok('the second drive hits harder', Math.abs(r - 1.5) < .05, r.toFixed(2)); }
{ const t = under(.4); t.go(2); ok('too early under it is a whiff, and it lands as a lob', t.n('bbboom').length === 1 && Math.abs(t.n('bbboom')[0].x - X - 300) < 5 && t.n('bbhit').length === 1); }
{ const t = under(.03); t.go(.2); t.s({ k: 'w', x: X + 300, y: Y }); t.go(1.5); ok('only once for each bomb', t.n('bbhit').length === 2 && t.n('bbboom').length === 1); }
/* the ult */
{ const t = swing(1, { key: 'r', far: 500, foes: [[X + 500, Y + 300], [X + 500, Y - 250], [X + 1000, Y]] }); t.u.cd.q = 3; t.go(2); const [a, b, c] = t.ds, m = d => Math.hypot(d.x - X - 500, d.y - Y);
  ok('R on the hop: pulls everybody in the ring to the middle and blows up', t.u.bbLast.how === 'ult' && m(a) < 60 && m(b) < 60 && a.low < HP && b.low < HP && c.low === HP && t.u.cd.r > 90, m(a) | 0, m(b) | 0, a.low, b.low, c.low, t.u.cd.r, t.u.bbLast.how);
  ok('and his next bomb is ready', !(t.u.cd.q > 0)); }
{ const t = swing(.5, { key: 'r' }); ok('R on the way down is a whiff and keeps R', t.u.bbLast.how === 'whiff' && !(t.u.cd.r > 0) && !!t.bomb()); }
{ const t = mk(); t.s({ k: 'r', x: X + 300, y: Y }); t.go(.3); ok('R without a bomb does nothing', !t.u.bbLast && !(t.u.cd.r > 0)); }
/* the rest */
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.1); t.s({ k: 'e', x: X + 600, y: Y }); t.go(.2); t.s({ k: 'w', x: X + 900, y: Y }); t.go(.25); const z = t.bomb(); ok('vault: 350, the bomb comes along, the swing waits for the landing', Math.abs(t.u.x - X - 350) < 30 && z && !t.u.bbLast, t.u.x - X | 0); t.go(.1); ok('and then lands on the first beat', t.u.bbLast && t.u.bbLast.how === 'drive', t.u.bbLast && t.u.bbLast.how); }
{ const t = mk(), d = t.foe(X + 130, Y); t.s({ k: 'w', x: X + 300, y: Y }); t.go(.6); ok('no bomb: the bat taps and pushes, and is spent', d.hp < HP && d.x > X + 190 && t.u.cd.w > 1, d.x - X | 0); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.3); t.u.stun = 1; t.s({ k: 'w', x: X + 300, y: Y }); t.go(.5); ok('stunned he does not swing, and the bomb is lost', !t.n('bbhit').length && !t.bomb()); }
{ const t = swing(1, { set: { qOut: 300 } }); ok('thrown ahead: out of reach from where he stood', !t.n('bbhit').length); const t2 = mk({ qOut: 300 }); t2.s({ k: 'q', x: X + 300, y: Y }); t2.go(.5); const z = t2.bomb(); ok('thrown ahead: it comes down at the cursor and stays there', z && Math.abs(z.x - X - 300) < 5, z && z.x - X | 0); t2.put(t2.u, X + 250, Y); t2.go(.4); t2.s({ k: 'w', x: X + 900, y: Y }); t2.go(.12); ok('and from there the hop is a lob', t2.u.bbLast && t2.u.bbLast.how === 'lob', t2.u.bbLast && t2.u.bbLast.how); }
