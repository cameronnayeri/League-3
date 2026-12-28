/* The lit piece on a health bar (public/hurtbar.js): it waits, shrinks, adds up, and never stays */
const { ok } = require('./lib.js');
const Hurt = require('../public/hurtbar.js');
const run = (u, from, to, each = () => {}) => { let l; for (let i = Math.round(from * 60); i <= Math.round(to * 60); i++) { each(i); l = Hurt.at(u, i / 60); } return { ...l }; };
{ const u = { hp: 1000, max: 1000 }; Hurt.at(u, 0); u.hp = 700; let l = run(u, 1 / 60, .1); ok('the lost piece stays whole at first', l.v === 1000 && l.lit > 0 && l.lit < 1); l = run(u, .1, .3); ok('then it shrinks', l.v < 1000 && l.v > 700, Math.round(l.v)); l = run(u, .3, .6); ok('and is gone', l.v === 700 && l.lit === 0);
  u.hp = 900; ok('healing lights nothing up', run(u, .6, .7).v === 900); u.hp = 500; Hurt.at(u, .72); const a = { ...Hurt.at(u, .72) }; ok('asking twice in one picture changes nothing', a.v === 900 && a.lit === 1); }
{ const u = { hp: 1000, max: 1000 }; Hurt.at(u, 0); const l = run(u, 1 / 60, .5, i => { if (i % 6 === 0) u.hp -= 100; }); ok('quick hits add up to one piece', l.v === 1000 && u.hp === 500); }
{ const u = { hp: 5000, max: 5000 }; Hurt.at(u, 0); const l = run(u, 1 / 60, 5, i => { if (i % 6 === 0) u.hp -= 50; }); ok('steady damage does not keep it for ever', l.v - u.hp < 1000, Math.round(l.v - u.hp)); }
{ const u = { hp: 1000, max: 1000 }; Hurt.at(u, 0); u.hp = 200; ok('what happened out of sight does not light up late', Hurt.at(u, 3).v === 200); }
