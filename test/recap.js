/* What the screen after a match shows: damage, damage taken, healing, shields and assists are counted, and the list is only what it says */
const { M, MAPS, ok } = require('./lib.js');

const w = M.World(MAPS.city);
const a = w.join('a', 0, 'clobber');
const b = w.join('b', 0, 'tarot');
const e = w.join('e', 1, 'boulder');
const h = w.join('h', 1, 'snorkel');
w.tick();
const near = (x, y) => Math.abs(x - y) < 1;
const { hit, mend: heal, shield: give } = w.hack;
for (const u of [a, b, e, h]) u.inv = 0;

let hp = e.hp;
hit(a, e, 100);
ok('damage counts for who deals it and who takes it', near(a.score.dmg, hp - e.hp) && near(e.score.taken, a.score.dmg), a.score.dmg);

give(e, 50, 5);
const was = a.score.dmg;
hit(a, e, 80);
ok('what a shield stops counts as damage too', near(a.score.dmg - was, 80) && near(e.score.healed, 50), e.score.healed);

hit(b, e, 10);
hit(h, e, 10);
ok('nothing counts for hitting your own team', h.score.dmg === 0);

const left = e.hp;
const k0 = a.score.dmg;
hit(a, e, 99999);
ok('a kill counts only the health that was left', e.dead && near(a.score.dmg - k0, left), a.score.dmg - k0);
ok('who helped gets an assist, the killer does not', a.score.kills === 1 && b.score.assists === 1 && a.score.assists === 0 && e.score.deaths === 1);

/* b only heals a, and a kills h */
b.score.healed = 0;
hit(h, a, 100);

heal(a, 60, b);
ok('healing counts for who gives it', near(b.score.healed, 60), b.score.healed);
hit(a, h, 99999);
ok('healing the killer is an assist', b.score.assists === 2 && a.score.kills === 2);

const r = w.recap();
ok('everybody is on the recap with their items', r.all.length === 4 && r.all.every(p => Array.isArray(p.items) && p.level >= 1 && ['kills', 'deaths', 'assists', 'dmg', 'taken', 'healed', 'minions', 'earned'].every(k => Number.isInteger(p[k]))) && r.team[0].kills === 2);
