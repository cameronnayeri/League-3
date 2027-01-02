'use strict';
/* The names of every effect in the game, for the effects library in the Workshop. How a row works is at the top of library.js.
   A row is [name, what it is, how to play it (or a line of text that says why it cannot be played), { group, far, lasts, zoom, foe }].
   It plays the same events the kits in champs.js and the engine send, so nothing here says how an effect looks.
   world.js makes this last, when every other file is there */
(window.Effects ||= {}).names = env => {
const rows = (who, part, list) => { for (const [name, say, play, o] of list) env.lib({ name, who, part, say, ...(typeof play === 'string' ? { why: play } : { play }), ...o }); };
/* the way the champion looks: to the right, or where Cast toward in the Workshop points */
const ahead = { get dx() { return (env.libWay || [1, 0])[0]; }, get dy() { return (env.libWay || [1, 0])[1]; } }, on = (q, o) => ({ x: q.x, y: q.y, ...ahead, ...o }); // at somebody, going that way

/* ---------- Clobber ---------- */
{ const upper = 'Clobber: uppercut', upperOf = (p, strong, s) => { const K = p.kit, o = { ...ahead, r: K.qBig, wide: K.qWide, n: 3, strong }; p.move('ult', K.qWait); p.show('qtell', { v: 'qtell', d: K.qWait, ...o }); p.at(K.qWait, () => p.show(s, { v: 'lane', ...o })); };
  const C = (part, list) => rows('clobber', part, list), near = 165, st = 'Clobber: fist streaks and dash dust', hits = 'Clobber: Q hits';
  C('Basic attack', [
    ['Clobber punch burst', 'The small orange burst where a normal punch lands.', p => { p.move('swing1', .2); p.at(.2, () => p.send({ k: 'swing', u: p.u, t: p.foe })); }, { far: near, lasts: 1.2, zoom: .6, group: 'Clobber: hit bursts' }]]);
  C('Passive', [
    ['Combo aura building up', 'A small see through fire round his body and a soft glow. More solid with every combo stack, with a tiny bump each time.', p => { for (let i = 1; i < 10; i++) p.at(i * .4, () => { p.u.force = i; p.u.forceT = 4; }); p.after(() => { p.u.force = 0; }); }, { far: 330, lasts: 4.6, zoom: .7, group: 'Clobber: combo aura' }],
    ['Combo aura full', 'A full combo: blurred speed lines race up round him and his hair turns white.', p => { p.u.force = 9; p.u.forceT = 4; p.at(.6, () => { p.u.force = 10; p.u.forceT = 4; }); p.after(() => { p.u.force = 0; }); }, { far: 330, lasts: 4, zoom: .7, group: 'Clobber: combo aura' }]]);
  C('Q', [
    ['Clobber power up ring', 'The thin ring round him when Q powers up his fists.', p => p.show('qbuff', { v: 'none', n: 1 }), { far: 330, lasts: 1.2, zoom: .6 }],
    ['Clobber glove sparks', 'The small spark that rises off his gloves every moment while his next punch is powered up.', p => p.hold(2.2, () => { p.u.qbuf = 1; p.u.qbufT = 1; }), { far: 330, lasts: 2.6, zoom: .5 }],
    ['Clobber jab', 'The punch after his first Q: a straight orange streak and a burst.', p => { p.move('swing1', .12); p.at(.12, () => p.show('glove', { v: 'none', ...ahead, r: 200, hx: p.foe.x, hy: p.foe.y })); }, { far: near, lasts: 1.4, zoom: .6, group: st }],
    ['Clobber hook', 'The punch after his second Q: a wide orange swipe and a burst.', p => { p.move('swing2', .12); p.at(.12, () => p.show('hook', { v: 'none', ...ahead, r: 200, hx: p.foe.x, hy: p.foe.y })); }, { far: near, lasts: 1.4, zoom: .6, group: st }],
    ['Uppercut wind up', 'The low start of the crescent, while he winds up the uppercut.', p => p.show('qtell', { v: 'qtell', n: 3, ...ahead, r: p.kit.qBig, wide: p.kit.qWide, d: p.kit.qWait }), { lasts: 1.2, group: upper }],
    ['Uppercut', 'One big solid crescent that scoops low along the street, out as far as he hits, and up over his head.', p => upperOf(p, 0, 'upper'), { far: near, lasts: 1.6, zoom: .8, group: upper }],
    ['Uppercut after a broken shield', 'The same, bigger and blue: the stronger one he gets when damage breaks his W shield.', p => upperOf(p, 1, 'upper'), { far: near, lasts: 1.6, zoom: .8, group: upper }],
    ['Uppercut miss', 'The same crescent with no burst, for when nobody is there.', p => upperOf(p, 0, 'whiff'), { far: 700, lasts: 1.6, zoom: .8, group: upper }]]);
  C('W', [
    ['Clobber dash dust', 'The dust kicked up behind him on his W step and his E dash.', p => p.cast('w'), { far: 500, lasts: 1.6, group: st }],
    ['Clobber shield', 'The soft blue glow on his body while the shield of his W holds.', p => { p.hold(1.6, () => { p.u.shield = 60; p.u.stT = .3; }); p.after(() => { p.u.shield = 0; p.u.stT = 0; }); }, { far: 330, lasts: 2, zoom: .7, group: 'Clobber: W shield' }],
    ['Clobber shield break', 'The short bright blue flash on his body when damage breaks his shield.', p => p.show('shieldbreak', { v: 'ring', r: 140, tint: '#ffd60a' }), { far: 330, lasts: 1.2, zoom: .7, group: 'Clobber: W shield' }]]);
  C('E', [
    ['Haymaker aim cone', 'The orange wedge on the street that shows where the Haymaker will land.', p => { p.u.swing = { x: p.foe.x, y: p.foe.y }; p.hold(.9, () => { p.u.swing = { x: p.foe.x, y: p.foe.y }; p.u.cast ||= { t: 0, d: 9, dx: 1, dy: 0, fn() {} }; }); p.at(.9, () => { p.u.swing = null; p.u.cast = null; }); }, { lasts: 1.4 }],
    ['Haymaker wind up arcs', 'The arcs of energy whirling round him while he winds up the Haymaker.', p => p.show('grab'), { far: 400, lasts: 1.2, zoom: .6, group: 'Clobber: E slam glow and arcs' }],
    ['Haymaker punch', 'The whole punch: a thick orange thrust, a burst, chunks, glowing cracks and rocks.', p => { p.move('haymaker', .2); p.at(.2, () => p.show('slam', { v: 'cone', ...ahead, r: p.kit.eLen, deg: p.kit.eDeg, tint: '#ff9d3c' })); }, { far: 260, lasts: 4.6, group: 'Clobber: E slam' }],
    ['Haymaker cracks', 'Only the cracks in the street, a long line in front of him that glows and then fades.', p => env.crackle({ x: p.u.x, y: p.u.y, ...ahead, reach: p.kit.eLen, spread: p.kit.eDeg * Math.PI / 180, size: env.coneLook.size, look: env.coneLook }), { far: 420, lasts: 4.6, group: 'Clobber: E slam cracks' }],
    ['Wall slam burst', 'The big burst when somebody is knocked into a wall.', p => p.send({ k: 'wall', t: p.foe }), { far: 260, lasts: 1.2, zoom: .7, group: 'Clobber: hit bursts' }]]);
  C('R', [
    ['Clobber warp', 'He stretches thin and vanishes in a twinkle, with lines shooting up, and drops down at the target the same way.', p => { const u = p.u, x = u.x, y = u.y; p.at(.3, () => { u.x = u.px = p.foe.x - 170 * ahead.dx; u.y = u.py = p.foe.y - 170 * ahead.dy; p.show('leap', { v: 'blink', x2: x, y2: y, d: p.kit.rGone }); }); }, { far: 520, lasts: 1.6 }],
    ['Clobber spectral arms', 'Copies of his own arm flying out while he punches: solid gloves, and behind them the arm comes apart into blue ghost light.', p => { p.hold(1.4, () => { p.u.inv = .1; }); }, { far: 185, lasts: 1.9, zoom: .7, group: 'Clobber: R spectral arms' }],
    ['Clobber flurry hits', 'The small bursts all over the enemy during the flurry.', p => { for (let i = 0; i < 16; i++) p.at(i * .065, () => p.show('flurry', { v: 'punch', x: p.foe.x + (Math.random() - .5) * 70, y: p.foe.y + (Math.random() - .5) * 70 })); }, { far: 185, lasts: 1.6, zoom: .6, group: 'Clobber: hit bursts' }],
    ['Clobber R slam', 'The whole ending of his R: a huge burst, an orange shockwave ring, chunks, rocks, cracks and a crater.', p => { p.move('slam', .3); p.at(.3, () => p.show('slam', { v: 'blast', ...on(p.foe), r: 230, tint: '#ff9d3c' })); }, { far: 185, lasts: 5, group: 'Clobber: R slam' }],
    ['Clobber R crater', 'Only the round mark in the street, cracks and a dark hollow in the middle.', p => env.crackle({ x: p.foe.x, y: p.foe.y, ...ahead, reach: 230 * env.slamLook.reach, spread: 0, size: 230 * env.slamLook.reach, look: env.slamLook }), { far: 330, lasts: 5, group: 'Clobber: R slam cracks' }]]);
  C('Not used now', [
    ['Clobber fist wave', 'A burst with a few lines in front of him, from an older Q. No ability sends it any more.', p => p.show('qwave'), { far: 330, lasts: 1.2, zoom: .7 }],
    ['Clobber picture crater', 'The crater made from a picture, before the cracks were made in code.', 'Only shows when New cracks is set to 0 in his R slam sliders.', { group: 'Clobber: R slam' }],
    ['Clobber thin swooshes', 'The thin glowing swooshes his punches had before the thick swipes.', 'Only show when the thick swipes are set to 0 in his fist streak sliders.', { group: 'Clobber: swooshes' }],
    ['Clobber round dust clouds', 'The lumpy round dust he had before the dash dust with sharp shapes.', 'Only shows when the new dash dust is set to 0 in his fist streak sliders.', { group: st }]]); }

/* ---------- Boulder ---------- */
{ const B = (part, list) => rows('boulder', part, list), wallOf = (p, time, more) => { const k = p.kit, a = Math.atan2(ahead.dy, ahead.dx) + Math.PI, z = { fx: a, fy: k.wDeg * Math.PI / 360, half: k.wWide / 2 }; p.zone('bouldercurve', p.foe.x, p.foe.y, k.wArc, time, { ...z, ...more }); return { x: p.foe.x, y: p.foe.y, r: k.wArc, a, h: z.fy, half: z.half + k.wBlast, wide: z.half }; };
  const crack = (p, at, n, last) => p.at(at, () => p.show('wallcrack', { v: 'none', x: p.foe.x, y: p.foe.y, n, last })), rock = (p, o) => p.shot({ k: 'boulder', by: p.u, team: p.u.team, x: p.u.x + ahead.dx * 70, y: p.u.y + ahead.dy * 70, ...ahead, v: p.kit.qSpeed, w: p.kit.qWide, len: 900, seen: new Set(), hit() {}, ...o });
  B('Basic attack', [['Boulder punch', 'Dust and stones where his punch lands.', p => p.hit(), { far: 160, lasts: 1.6, zoom: .6 }]]);
  B('Q', [
    ['Boulder Q', 'The whole ability: the street packs itself into a rock, and it rolls off.', p => p.cast('q'), { far: 420, lasts: 2.4 }],
    ['Rolling rock', 'Only the rock on its way, with the heaps of dust it leaves behind.', p => rock(p), { far: 900, lasts: 2 }],
    ['Rolling rock falling apart', 'Its last second: it trembles, loses pieces and falls apart.', p => rock(p, { len: 700 }), { far: 1400, lasts: 2.4 }]]);
  B('W', [
    ['Rock wall', 'The wall coming up out of the street, and falling down when its time is over.', p => wallOf(p, 2.4), { far: 330, lasts: 3.4 }],
    ['Rock wall cracking', 'What two boulders do to it: dark cracks first, then wide glowing ones.', p => { wallOf(p, 4); crack(p, .6, 1 / 3, 0); crack(p, 1.3, 2 / 3, 1); }, { far: 330, lasts: 3 }],
    ['Rock wall explosion', 'The third boulder: the wall flies apart to both sides.', p => { const e = wallOf(p, .5, { worn: 2 / 3, last: 1 }); p.at(.5, () => p.show('wallbreak', { v: 'curve', ...e })); }, { far: 330, lasts: 2.6 }]]);
  B('E', [
    ['Boulder E', 'The whole ability: he slides, then swings all round him.', p => p.cast('e'), { far: 330, lasts: 2 }],
    ['Red boulder', 'A boulder his swing has hit, on its way.', p => rock(p, { red: 1, v: p.kit.eFast, w: p.kit.eWide, len: 1500 }), { far: 1400, lasts: 1.6 }],
    ['Red boulder explosion', 'It bursts at the first enemy.', p => { const s = rock(p, { red: 1, v: p.kit.eFast, w: p.kit.eWide, len: 2000, x: p.foe.x - ahead.dx * 380, y: p.foe.y - ahead.dy * 380 }); p.at(.2, () => { s.len = 0; p.show('rockblast', { v: 'blast', x: p.foe.x - ahead.dx * 58, y: p.foe.y - ahead.dy * 58, r: p.kit.eBlast }); }); }, { far: 520, lasts: 2.2 }]]);
  B('R', [['Boulder R', 'The whole ability: the rock grows over his head, flies and lands.', p => p.cast('r'), { far: 420, lasts: 3.4 }]]); }

/* ---------- Rook ---------- */
rows('crow', 'Basic attack', [['Rook shot', 'Her repeater: the flash, the bullet, where it hits, the smoke and the empty shell.', p => p.hit(), { far: 480, lasts: 2.2 }]]);
rows('crow', 'Passive', [['Parting shot heal', 'A small green orb flies back to her from whoever her long shot hit, and bursts into wisps round her.', p => p.show('crowmend', { v: 'none', t: p.foe }), { far: 420, lasts: 1.2, zoom: .8 }]]);
rows('crow', 'Q', [['Rook burning gun', 'Flames on her gun and smoke behind it while her quick shots last. After the last one it only smokes.', p => { p.u.crP = 6; p.u.crPT = 3; p.after(() => { p.u.crP = p.u.crPT = 0; }); }, { far: 260, lasts: 2.6 }]]);
rows('crow', 'Q', [['Rook pistol shot', 'Her second Q: the same shot out of the pistol, smaller and reddish orange.', p => { p.u.crP = 6; p.u.crPT = 1; p.hit(); p.after(() => { p.u.crP = p.u.crPT = 0; }); }, { far: 260, lasts: 2.2 }]]);
{ const near = (p, n) => { p.u.crL = 1; p.u.crN = n; p.after(() => { p.u.crL = 0; p.u.crN = 6; }); };
  rows('crow', 'R', [
    ['Last bullet loaded', 'The special round tumbles over her gun in ribbons of smoke and the breech snaps shut on it.', p => { near(p, 4); p.show('crowload6', { v: 'none' }); }, { far: 480, lasts: 1.8, zoom: .7 }],
    ['Last bullet ready', 'The warning: a ring with lightning slides back over the barrel, and a small one stays at the muzzle.', p => { near(p, 1); p.show('crowcock', { v: 'none', d: .5 }); p.hold(2, () => { p.u.crL = 1; p.u.crN = 1; }); }, { far: 480, lasts: 2.2, zoom: .7 }],
    ['Last bullet shot', 'The whole shot: one picture in ink, the blast, rings along the way, and right through whoever it hits.', p => { near(p, 1); p.hit(); }, { far: 520, lasts: 2 }],
    ['Last bullet kill', 'Whoever it kills breaks into black plates in front of a pale light.', p => { p.show('crowlasthit', { v: 'none', x: p.foe.x, y: p.foe.y }); p.show('crowagain', { v: 'none' }); }, { far: 420, lasts: 1.8 }]]); }
rows('crow', 'E', [['Rook roll', 'Dust where she pushes off, thin arcs over her while she turns, and a skid where she lands.', p => p.at(.05, () => p.cast('e')), { far: 480, lasts: 1.6 }],
  ['Rook second roll', 'The roll that goes straight to the last bullet: the same dust, with blue sparks jumping off her.', p => { const n = p.u.crN; p.u.crL = 1; p.u.crN = 3; p.u.crE = .5; p.at(.05, () => p.cast('e')); p.after(() => { p.u.crL = 0; p.u.crE = 0; p.u.crN = n; }); }, { far: 480, lasts: 1.6 }]]);

/* ---------- Tarot ---------- */
{ const T = (part, list) => rows('tarot', part, list), land = (p, n, o) => p.show('tarot' + n, { v: 'none', x: p.u.x + ahead.dx * 260, y: p.u.y + ahead.dy * 260, ...ahead, r: p.kit.qDeep / 2, wide: p.kit.qWide / 2, ...o }),
    /* with the card that stays */
    lay = (p, i, n) => { land(p, n); p.zone('tarotlay', p.u.x + ahead.dx * 260, p.u.y + ahead.dy * 260, p.kit.qDeep / 2, 1.6, { fx: ahead.dx, fy: ahead.dy, half: p.kit.qWide / 2, v: (i + 1) * 1e6 }); };
  T('Basic attack', [['Tarot card hit', 'Her card lands.', p => p.hit(), { far: 330, lasts: 1.6, zoom: .6 }]]);
  T('Q', [
    ['Tarot Q', 'The whole ability: a tap places the Chariot, and it stays.', p => p.cast('q'), { far: 280, lasts: 5 }],
    ['The Chariot', 'It lands and shields allies.', p => lay(p, 0, 'chariot'), { far: 520, lasts: 2 }],
    ['The Tower', 'It lands and hurts enemies.', p => lay(p, 1, 'tower'), { far: 520, lasts: 2 }],
    ['The Star', 'It lands and heals allies.', p => lay(p, 2, 'star'), { far: 520, lasts: 2 }],
    ['The Hanged Man', 'It lands and slows enemies.', p => lay(p, 3, 'hanged'), { far: 520, lasts: 2 }],
    ['The Sun', 'It lands and makes allies deal more damage.', p => lay(p, 4, 'sun'), { far: 520, lasts: 2 }]]);
  T('W', [['The Fool', 'The card stands there in their place until they are back.', p => p.show('tarotfool', { v: 'none', t: p.u, x: p.u.x, y: p.u.y, d: p.kit.wTime }), { far: 330, lasts: 1.6, zoom: .8 }]]);
  T('E', [
    ['The Lovers', 'Two cards, the line between them, and the snap.', p => { const x = p.foe.x, y = p.foe.y, a = -ahead.dy, b = ahead.dx, d = p.kit.eSnap; p.zone('tarotline', x + a * 260, y + b * 260, 45, d, { fx: x - a * 260, fy: y - b * 260, half: p.kit.eWide / 2 }); p.at(d, () => p.show('tarotsnap', { v: 'none', x: x - a * 260, y: y - b * 260, x2: x + a * 260, y2: y + b * 260, wide: p.kit.eWide })); }, { far: 330, lasts: 2 }],
    ['The Lovers, thrown ahead', 'The same with the line going the way she looks.', p => { const u = p.u, x = u.x + ahead.dx * 120, y = u.y + ahead.dy * 120, X = u.x + ahead.dx * 640, Y = u.y + ahead.dy * 640, d = p.kit.eSnap; p.zone('tarotline', X, Y, 45, d, { fx: x, fy: y, half: p.kit.eWide / 2 }); p.at(d, () => p.show('tarotsnap', { v: 'none', x, y, x2: X, y2: Y, wide: p.kit.eWide })); }, { far: 380, lasts: 2 }]]);
  T('R', [
    ['Wheel of Fortune', 'The cards come out round her, and the next one stands over her.', p => p.cast('r'), { far: 420, lasts: 4 }]]); }

/* ---------- Eon ---------- */
{ const E = (part, list) => rows('eon', part, list), foe = 'clobber', shot = p => { p.hit(); p.at(.55, p.stop); };
  E('Basic attack', [
    ['Bow gathering light', 'Specks of light drawn in to the bow while he pulls the string.', p => p.hold(.8, t => { p.u.wind = { t: Math.min(.79, t), d: .8, t0: p.foe }; }), { foe, far: 450, lasts: 1.3, zoom: .5 }],
    ['Bow release flash', 'The flash at the bow when a normal arrow leaves.', p => p.send({ k: 'loose', u: p.u }), { foe, far: 450, lasts: 1, zoom: .5 }],
    ['Eon arrow', 'The glowing arrow of his basic attack and its trail.', shot, { foe, far: 540, lasts: 1.6 }],
    ['Eon arrow hit', 'The splash of light where the arrow lands.', p => p.send({ k: 'struck', u: p.u, t: p.foe }), { foe, far: 330, lasts: 1, zoom: .6 }]]);
  const load = u => { u.force = 1; u.forceT = 4; };
  E('Passive', [
    ['Star loaded', 'A star burns on his bow after he lands an ability.', p => p.hold(2, () => load(p.u)), { foe, far: 450, lasts: 2.2, zoom: .5 }],
    ['Loaded attack', 'The next basic attack fires the star, in gold.', p => { load(p.u); p.hit(); p.at(.55, p.stop); }, { foe, far: 540, lasts: 1.6 }]]);
  E('Q', [
    ['Star shot flash', 'The wide flash at the bow when Star shot leaves.', p => { p.move('q', .1); p.at(.1, () => p.show('eonq')); }, { foe, far: 450, lasts: 1, zoom: .5 }],
    ['Star shot', 'The long glowing bolt with strands of light.', p => p.cast('q'), { foe, far: 900, lasts: 1.6 }],
    ['Star shot hit', 'The big flash where Star shot lands.', p => p.show('eonqhit', { v: 'spark', ...on(p.foe) }), { foe, far: 330, lasts: 1, zoom: .6 }]]);
  E('W', [
    ['Falling star', 'The slow glowing orb with a star in it, and its trail.', p => p.cast('w'), { foe, far: 900, lasts: 1.8 }],
    ['Falling star hit', 'The flash where the orb lands.', p => p.show('eonwhit', { v: 'spark', ...on(p.foe) }), { foe, far: 330, lasts: 1, zoom: .6 }],
    ['Star mark', 'Three broken pieces of the star circle a marked enemy.', p => p.hold(2.4, () => { p.foe.marks = { by: null, left: 1 }; }), { foe, far: 330, lasts: 2.8, zoom: .7 }],
    ['Star mark pop', 'The pieces slam together and light goes up when he hits a marked enemy.', p => p.show('eonpop', { v: 'ring', ...on(p.foe), r: 130, tint: '#9be8ff' }), { foe, far: 330, lasts: 1, zoom: .7 }]]);
  E('E', [['Starstep', 'Sparks where he leaves and where he arrives when he jumps.', p => p.cast('e'), { foe, far: 600, lasts: 1.6 }]]);
  E('R', [['Bow of light', 'The wide bow shaped wave that crosses the whole map.', p => p.cast('r'), { foe, far: 700, lasts: 2.4 }]]); }

/* ---------- Goro ---------- */
{ const G = (part, list) => rows('nue', part, list), bolt = 'Goro: R lightning';
  G('Basic attack', [['Goro claw hit', 'Heavy sparks and a puff of dust where his claws land.', p => { p.move('attack', .15); p.at(.15, () => p.send({ k: 'swing', u: p.u, t: p.foe })); }, { far: 170, lasts: 1.3, zoom: .6 }]]);
  G('Passive', [['Frenzy', 'Attack speed from basic attacks.', 'It has no effect of its own.']]);
  G('Q', [
    ['Lunge crouch dust', 'The little puff at his feet as he coils up.', p => { p.move('lunge', p.kit.qWind); p.show('coil', { v: 'none' }); }, { far: 420, lasts: 1.2, zoom: .6 }],
    ['Lunge claw streaks', 'The three glowing claw streaks along his lunge.', p => p.cast('q'), { far: 390, lasts: 2, group: 'Goro: lunge claws' }],
    ['Lunge claw marks', 'The long gouges his claws leave in the street under the lunge.', p => p.cast('q'), { far: 700, lasts: 4.5, group: 'Goro: lunge claws' }],
    ['Goro bite', 'Blood spurting the way he bit, a red splat and a dark stain on the street.', p => { p.move('bite', .1); p.at(.1, () => p.show('bite', { v: 'none', ...on(p.foe) })); }, { far: 130, lasts: 3.4, zoom: .6, group: 'Goro: bite' }],
    ['Lunge skid dust', 'The dust he throws up when the lunge misses and he slides to a stop.', p => { p.move('skid', .05); p.show('skid', { v: 'none', ...ahead }); }, { far: 420, lasts: 1.4, zoom: .7 }]]);
  G('W', [['Screech rings', 'Red swirling rings of sound racing out from him.', p => { p.move('screech', .1); p.at(.1, () => p.show('roar', { v: 'ring', r: p.kit.wSize, tint: '#ff6a4a' })); }, { far: 420, lasts: 1.6, group: 'Goro: screech' }]]);
  G('E', [
    ['Sting warning circle', 'The circle that fills up where the tail will land.', p => p.zone(null, p.foe.x, p.foe.y, p.kit.eSize, .6), { far: 330, lasts: 1.1 }],
    ['Sting slam', 'The tail lands: a small round crater glowing blue and small bolts jumping out over the street.', p => { p.move('sting2', p.kit.eWind); p.at(p.kit.eWind, () => p.show('slap', { v: 'blast', ...on(p.foe), r: p.kit.eSize, tint: '#f3ecc8' })); }, { far: 300, lasts: 4.4, group: 'Goro: E ground cracks' }]]);
  G('R', [
    ['Thunderfall warning circle', 'The big circle that fills up where he will crash down.', p => p.zone(null, p.foe.x, p.foe.y, p.kit.rWide, p.kit.rWind + p.kit.rFall), { far: 420, lasts: 1.8 }],
    ['Thunderfall charge', 'Lightning jumping from the street onto him while he crouches.', p => { p.move('skyfall', p.kit.rWind + p.kit.rFall); p.show('charge', { v: 'none' }); }, { far: 600, lasts: 1.1, zoom: .7, group: bolt }],
    ['Thunderfall take off', 'The small crackle and dust on the street where he leaps up.', p => p.show('rise', { v: 'none' }), { far: 600, lasts: 1.3, zoom: .7, group: bolt }],
    ['Thunderfall air trail', 'The stream of lightning that follows him through the air, and the bolt he rides down.', p => p.cast('r'), { far: 560, lasts: 5, group: bolt }],
    ['Thunderfall crash', 'The big winding bolt, a ring of electric smoke, light and cracks where he lands.', p => p.show('thunder', { v: 'blast', ...on(p.u), r: p.kit.rWide, tint: '#9fd8ff' }), { far: 520, lasts: 5, group: bolt }],
    ['Thunderfall stun coils', 'Lightning wound round everybody he stunned.', p => { p.foe.stun = 1.2; p.show('thunder', { v: 'blast', ...on(p.u), r: p.kit.rWide, tint: '#9fd8ff' }); }, { far: 260, lasts: 5, zoom: .7, group: bolt }]]);
  G('Not used now', [['Goro picture lightning', 'The bolts, ring and crater made from pictures, before his lightning was made in code.', 'Only shows when the new lightning is set to 0 in his R sliders.', { group: 'Goro: lightning pictures' }]]); }

/* ---------- Slick ---------- */
{ const I = (part, list) => rows('ike', part, list), stab = 'Slick: stabs and slashes', W = 'Slick: backstab W', Q = 'Slick: switchblade Q';
  const mark = (p, n) => () => { p.foe.ike = { by: p.u, n, left: 2 }; p.foe.ikW = null; };
  I('Basic attack', [
    ['Switchblade stab', 'A thin streak of the blade, a glint, metal chips and a little blood.', p => { p.move('attack', .12); p.at(.12, () => p.show('ikestab', { v: 'none', ...on(p.foe) })); }, { far: 140, lasts: 2, zoom: .55, group: stab }],
    ['Slick blood', 'Drops of blood that fly off and leave a stain on the street.', p => p.show('ikerhit', { v: 'none', ...on(p.foe) }), { far: 200, lasts: 3.6, zoom: .6, group: 'Slick: blood' }]]);
  I('W', [
    ['Slick hit marks', 'Three slashes on the street round the enemy\'s feet, one for each hit. The third shuts the triangle and all of them glow red.', p => { p.hold(.7, mark(p, 1)); p.at(.7, () => p.hold(.7, mark(p, 2))); p.at(1.4, () => p.hold(1.4, mark(p, 3))); p.at(2.8, () => { p.foe.ike = null; }); }, { far: 330, lasts: 3.4, zoom: .6, group: 'Slick: marks on the target' }],
    ['Slick mark X', 'The red X over an enemy when the third hit fills the mark.', p => p.show('ikemark', { v: 'none', ...on(p.foe) }), { far: 330, lasts: 1.5, zoom: .6, group: 'Slick: mark and pop' }],
    ['Slick mark pop', 'Two crossing red streaks, a red ring and blood when a full mark goes off.', p => p.show('ikepop', { v: 'blast', ...on(p.foe), r: 110, tint: '#ff4a6e' }), { far: 200, lasts: 3, zoom: .6, group: 'Slick: mark and pop' }]]);
  I('Q', [
    ['Stab charge glint', 'The glints on his blade while he charges, and the glint when he starts.', p => { p.cast('q'); p.at(.7, () => { p.u.ikQ = .02; }); p.at(1.4, () => { p.u.ikQ = 0; p.u.swing = null; }); }, { far: 500, lasts: 1.8, zoom: .5, group: Q }],
    ['Stab aim line', 'The line on the street that grows while he charges. It points at your mouse.', p => { p.cast('q'); p.at(1.05, () => { p.hold(.6, () => { p.u.ikQ = Math.min(p.u.ikQ, p.kit.qMax); }); }); p.at(1.65, () => { p.u.ikQ = 0; p.u.swing = null; }); }, { far: 500, lasts: 2 }],
    ['Slick turning invisible', 'He fades and leaves puffs of dark smoke where he stood. You see your own Slick see through, enemies do not see him at all.', p => { p.at(.3, () => p.hold(1.6, () => { p.u.ikQ = Math.min(p.kit.qMax, Math.max(p.u.ikQ || 0, p.kit.qHide)); })); p.at(1.9, () => { p.u.ikQ = 0; }); }, { far: 500, lasts: 2.6, zoom: .5, group: 'Slick: turning invisible' }],
    ['Switchblade dash and stab', 'The dash, then one blade straight ahead from where he lands, and the red mark on the street that shows where it hits. In style 2 the blade is a studio drawing.', p => { p.cast('q'); p.at(.7, () => p.cast('q')); }, { far: 520, lasts: 2, group: Q }],
    ['Switchblade dash hit', 'The streak, chips and blood on the enemy he stabs.', p => p.show('ikeqhit', { v: 'none', ...on(p.foe) }), { far: 200, lasts: 3, zoom: .6, group: Q }]]);
  I('Not used now', [
    ['Backstab mark', 'The curve on the street behind an enemy that grows while the backstab builds up. It flashes and glows red when it is ready.', p => { p.hold(2.6, t => { p.foe.fx = 1; p.foe.fy = 0; p.foe.ikW = { by: p.u, n: 0, away: 0, f: Math.min(1, t / 1.6) }; }); p.at(2.6, () => { p.foe.ikW = null; }); }, { far: 330, lasts: 3.1, zoom: .6, group: 'Slick: marks on the target' }],
    ['Backstab ready flash', 'The quick red glow on an enemy the moment the backstab is ready.', p => { p.hold(1, () => { p.foe.ikW = null; }); p.show('ikewmark', { v: 'none', ...on(p.foe) }); }, { far: 330, lasts: 1.2, zoom: .55, group: W }],
    ['Backstab hit', 'A bigger red stab, a flash, a ring and more blood.', p => { p.foe.fx = 1; p.show('ikewstab', { v: 'none', ...on(p.foe) }); }, { far: 170, lasts: 3, zoom: .55, group: W }]]);
  I('E', [
    ['Katana draw flash', 'The big glint and flash when he pulls the katana.', p => p.show('ikekatana', { v: 'none' }), { far: 330, lasts: 1.2, zoom: .5, group: 'Slick: katana E' }],
    ['Katana dash lines', 'The speed lines along his E dash.', p => p.show('ikee', { v: 'box', x: p.u.x, y: p.u.y, ...ahead, r: p.kit.eDash, wide: 30, tint: '#9be8ff' }), { far: 500, lasts: 1.2, group: 'Slick: katana E' }],
    ['Katana dash cut', 'The cut and blood on everybody he dashes past.', p => p.show('ikeecut', { v: 'none', ...on(p.foe) }), { far: 200, lasts: 3, zoom: .6, group: 'Slick: katana E' }],
    ['Katana slash', 'The wide curved slash of a katana attack.', p => { p.u.ikK = 3; p.u.ikKT = 2; p.at(.1, () => p.show('ikeslash', { v: 'none', ...on(p.foe) })); }, { far: 230, lasts: 2.4, zoom: .6, group: stab }]]);
  I('R', [
    ['Heart rip blink', 'He breaks into dark strokes and smoke, a black line jumps behind them, and the strokes come together again.', p => { const u = p.u, x = u.x, y = u.y; p.at(.3, () => { u.x = u.px = p.foe.x + 130 * ahead.dx; u.y = u.py = p.foe.y + 130 * ahead.dy; u.fx = -ahead.dx; u.fy = -ahead.dy; p.show('ikeblink', { v: 'none', x: u.x, y: u.y, x2: x, y2: y, d: .06 }); }); }, { far: 330, lasts: 1, zoom: .7, group: 'Slick: heart rip R' }],
    ['Kick off dash lines', 'The short speed lines as he dashes in.', p => p.show('ikerdash', { v: 'none', ...ahead }), { far: 330, lasts: 1, zoom: .7, group: 'Slick: heart rip R' }],
    ['Heart rip hit', 'The stab and red flash when the enemy survives it.', p => p.show('ikerhit', { v: 'none', ...on(p.foe) }), { far: 140, lasts: 3, zoom: .55, group: 'Slick: heart rip R' }],
    ['Heart rip', 'The kill: a burst of blood, and their heart torn out on strings of blood. He holds it up, it beats twice, and he squeezes until it bursts.', p => p.show('ikerip', { v: 'none', ...on(p.foe) }), { far: 170, lasts: 3.6, zoom: .6, group: 'Slick: heart rip R' }],
    ['Heart rip heal', 'Red strands that wind up round him and into his chest as it heals him.', p => p.show('ikewheal', { v: 'none' }), { far: 330, lasts: 1.2, zoom: .5, group: 'Slick: heart rip R' }],
    ['Execute glow', 'The line on an enemy\'s health bar, and the red glow when his R would kill.', p => p.hold(2, () => { p.foe.hp = p.foe.max * .1; }), { far: 330, lasts: 2.4, zoom: .6 }]]);
  /* his second kit (vKind 2): switched for as long as it plays */
  const neu = p => { const K = p.u.def.kit, was = K.vKind; K.vKind = 2; p.after(() => { K.vKind = was; }); };
  I('Q', [['Slick katana drawn on the spot', 'His second kit: he pulls the katana without a dash. A stand in.', p => { neu(p); p.cast('q'); }, { far: 330, lasts: 1.6, zoom: .6, group: 'Slick: katana E' }]]);
  I('E', [['Slick kick off', 'His second kit: he dashes to an enemy, kicks them and springs back over their head. Stand ins.', p => { neu(p); p.cast('e'); }, { far: 420, lasts: 2, group: 'Slick: kick E' }]]);
  I('Any time', [['Slick dash dust', 'The sharp anime dust he kicks up on every dash. Every dash uses it.', p => { const K = p.u.def.kit, was = K.vKind; K.vKind = 1; p.after(() => { K.vKind = was; }); p.cast('e'); }, { far: 600, lasts: 1.8, group: 'Slick: dash dust' }]]);
  I('Not used now', [['Slick motorbike', 'The bike that rolled on alone after his old R.', 'The ability is gone and the bike is no longer sent. The code that draws it is left over.']]); }

/* ---------- Gimbal ---------- */
{ const S = (part, list) => rows('gimbal', part, list), em = (p, n) => Object.assign(p.u, { em: n, emA: 0, emIdle: 0, emDrop: 0 }), stay = (p, n, t) => p.hold(t, () => { p.u.em = n; p.u.emIdle = 0; });
  S('Basic attack', [
    ['Gimbal bolt', 'The cyan bolt, the flash at the lens it leaves from and the hit.', p => { em(p, 3); p.hit(); p.at(1.4, p.stop); }, { far: 420, lasts: 2 }],
    ['Gimbal lock on mark', 'The marker that snaps onto the enemy he is shooting at.', p => { em(p, 6); p.hit(); p.at(2, p.stop); }, { far: 330, lasts: 2.6, zoom: .6 }],
    ['Gimbal close range light', 'The pool of cyan light on the street when he looks down at somebody right in front of him.', p => { em(p, 6); p.hit(); p.at(2, p.stop); }, { far: 150, lasts: 2.6, zoom: .6 }]]);
  S('Passive', [
    ['Gimbal lenses lighting up', 'His six lenses coming on one by one.', p => { for (let i = 1; i <= 6; i++) p.at(i * .3, () => { p.hold(.3, () => { p.u.em = i; p.u.emIdle = 0; }); }); }, { far: 600, lasts: 2.6, zoom: .4 }],
    ['Gimbal full charge glow', 'The flare when the sixth lens lights, and the glow round the ring after it.', p => { em(p, 5); stay(p, 5, .5); p.at(.5, () => stay(p, 6, 1.8)); }, { far: 600, lasts: 2.6, zoom: .4 }],
    ['Gimbal longer reach arc', 'The thin cyan arc on the street that shows how far he reaches while he drives away from the enemy he is shooting.', p => { p.hit(); p.at(.5, () => p.walk(-600, 0)); p.at(1.6, p.stop); }, { far: 500, lasts: 2.4 }]]);
  S('Q', [
    ['Overload charge', 'All lenses go white and wait for the next shot.', p => { em(p, 6); p.at(.4, () => p.cast('q')); }, { far: 700, lasts: 2.2, zoom: .4 }],
    ['Overload shot', 'The strong shot: a flash at every lens, a fan of bolts and one big hit.', p => { em(p, 6); p.at(.3, () => { p.cast('q'); p.at(.05, () => p.hit()); }); p.at(1, p.stop); }, { far: 420, lasts: 2 }]]);
  S('W', [
    ['Meltdown wind up', 'He rises up, looks down at the street and his lenses charge from one to the next.', p => p.cast('w'), { far: 700, lasts: 1, zoom: .5 }],
    ['Meltdown laser', 'The orange laser cutting along the street, with a white hot spot where it bites and sparks flying off.', p => p.cast('w'), { far: 420, lasts: 1.8 }],
    ['Melted street', 'The glowing strip the laser leaves. It cools from orange into black tar.', p => p.cast('w'), { far: 420, lasts: 3.6 }],
    ['Meltdown hit', 'The hot fragments thrown off everybody the laser passes through.', p => p.show('gimbalwhit', { v: 'none', ...on(p.foe), t: p.foe }), { far: 330, lasts: 1.2, zoom: .6 }],
    ['Tar splash', 'The splash and the wave through the tar when somebody is knocked into it and gets stuck.', p => { p.cast('w'); p.at(1.4, () => p.show('gimbalcatch', { v: 'none', ...on(p.foe), t: p.foe })); }, { far: 420, lasts: 3.2 }]]);
  S('E', [
    ['Paddle swing', 'His head sweeps through the cone. It goes dark first, then glows warm for as long as it can hit, with a short smear behind it.', p => p.cast('e'), { far: 560, lasts: 1.6 }],
    ['Paddle hit', 'The flash and chunky pieces where his head hits somebody.', p => p.show('gimbalehit', { v: 'none', x: p.foe.x, y: p.foe.y, dx: 0, dy: 1, t: p.foe }), { far: 300, lasts: 1.2, zoom: .6 }]]);
  S('R', [
    ['Open barrel', 'His barrel opens and shows the light inside for as long as R lasts.', p => p.cast('r'), { far: 700, lasts: 2.6, zoom: .5 }],
    ['Convergence laser', 'The laser that hits at once and goes on far past the enemy, then breaks up into streaks.', p => { p.u.sen = 3; p.at(.4, () => p.hit()); p.at(2.2, p.stop); p.at(2.6, () => { p.u.sen = 0; }); }, { far: 420, lasts: 3 }],
    ['Convergence hit', 'The hard white flash where the laser goes in, and the fragments that leave by their back.', p => { p.u.sen = 3; p.at(.4, () => p.hit()); p.at(.8, p.stop); p.at(1.4, () => { p.u.sen = 0; }); }, { far: 300, lasts: 1.8, zoom: .6 }],
    ['Convergence big beam', 'Q during R: light gathers in the barrel, then one much wider beam.', p => { em(p, 6); p.u.sen = 3; p.at(.4, () => { p.cast('q'); p.at(.4, () => p.hit()); }); p.at(1.4, p.stop); p.at(2.2, () => { p.u.sen = 0; }); }, { far: 420, lasts: 2.6 }]]); }

/* ---------- Fungo (beebo), only in the Workshop so far ---------- */
{ const B = (part, list) => rows('beebo', part, list), at = (p, k) => ({ v: 'none', x: p.foe.x, y: p.foe.y, ...ahead, ...k });
  B('Basic attack', [['Bat hit splinters', 'A few cream splinters of light and a red one, thrown the way his bat went.', p => env.woodHit(p.foe.x - 20, p.foe.y, 88, 1, 0), { far: 170, lasts: .9, zoom: .5, group: 'Fungo: where the bat lands' }]]);
  B('Q', [
    ['Fungo ball lands', 'The clod of street a thrown ball kicks up. Its tongue goes on the way the ball came and ends where it hits.', p => p.show('bbland', at(p, { r: p.kit.qLand, how: 'land' })), { far: 330, lasts: 1, zoom: .6, group: 'Fungo: the ball lands' }],
    ['Fungo home run lands', 'The same clod, as big as everything it hits.', p => p.show('bbland', at(p, { r: p.kit.wBlast, how: 'fly' })), { far: 330, lasts: 1.1, zoom: .6, group: 'Fungo: the ball lands' }],
    ['Fungo catch', 'The small splash of the ball in his mitt.', p => p.show('bbcatch', { v: 'none', how: 'mitt', t: 0 }), { far: 330, lasts: .8, zoom: .5, group: 'Fungo: catches' }],
    ['Fungo ball goes through', 'A thin spear out of their back with one barb, the way the ball flies on.', p => p.show('bbthru', at(p, { n: .6, how: 'back' })), { far: 330, lasts: .8, zoom: .6 }]]);
  B('W', [['Fungo swing', 'The slab of torn air behind his bat, all the way wound up.', p => { p.cast('w'); p.at(.7, () => p.cast('w')); }, { far: 330, lasts: 2, zoom: .7 }],
    ['Fungo rocket', 'A called ball meets the bat: a gold star of force while everything stands still, then a torn lance of air behind the ball.', p => p.show('bbrocket', { v: 'none', x: p.me.x + 60, y: p.me.y, dx: 1, dy: 0, n: 700, t: p.kit.kHang }), { far: 420, lasts: 1.3 }],
    ['Fungo rocket blows up', 'A gold blot as big as what it hits and three crooked towers out of it.', p => p.show('bbboom', at(p, { r: p.kit.kBlast, dx: 1, dy: 0 })), { far: 330, lasts: 1.2, zoom: .8 }]]);
  B('E', [
    ['Fungo pulls himself to the ball', 'The torn slab of air he leaves behind.', p => p.show('bbgo', { v: 'none', x: p.foe.x, y: p.foe.y, dx: 1, dy: 0, n: 300, t: .2 }), { far: 330, lasts: 1, zoom: .7 }],
    ['Fungo dive', 'The furrow his belly leaves in the street.', p => p.show('bbdive', { v: 'none', dx: 1, dy: 0, n: 0 }), { far: 420, lasts: 1.5, zoom: .7 }],
    ['Fungo diving catch', 'The big gold splash of a ball caught in a dive.', p => p.show('bbcatch', { v: 'none', how: 'dive', t: 1 }), { far: 330, lasts: 1, zoom: .5, group: 'Fungo: catches' }]]);
  B('R', [
    ['Fungo ult snaps', 'A crown of street torn up at the edge of the ring slams shut on the ball in one go and bursts out of the middle, upward.', p => p.show('bbpull', at(p, { r: p.kit.rRing, t: p.kit.rYank })), { far: 420, lasts: 1.2 }],
    ['Fungo ult holds its breath', 'Before the snap: a few cracks of street lift toward the ball.', p => p.show('bbslam', at(p, { r: p.kit.rRing, t: p.kit.rWait })), { far: 420, lasts: 1.2 }]]); }

/* ---------- Jerry ---------- */
{ const S = (part, list) => rows('smokey', part, list), F = 'Fire';
  /* he starts with his second kit. What casts an ability of the first one switches for as long as it plays */
  const old = p => { const K = p.u.def.kit, was = K.vKind; K.vKind = 1; p.after(() => { K.vKind = was; }); };
  S('New kit', [
    ['Slow burner', 'Q: a slow blob of oil that catches fire, shoots off and explodes.', p => p.cast('q'), { far: 700, lasts: 2.6, group: 'Jerry: new kit' }],
    ['Geyser', 'W: oil breaks out of the street, then a pillar of fire shoots up and burns on for a moment.', p => p.cast('w'), { far: 420, lasts: 3.4, group: 'Jerry: new kit' }],
    ['Gas and go', 'E: he slides and leaves oil, which catches fire in the order he poured it.', p => p.cast('e'), { far: 480, lasts: 5, group: 'Jerry: new kit' }],
    ['Oil twister', 'R: a slow twister of oil that catches fire halfway.', p => p.cast('r'), { far: 900, lasts: 6, group: 'Jerry: new kit' }],
    ['Whole new kit', 'R, W, Q and E one after the other, as in a fight.', p => { p.cast('r'); p.at(.7, () => p.cast('w')); p.at(1.5, () => p.cast('q')); p.at(2.2, () => p.cast('e')); }, { far: 560, lasts: 7, group: 'Jerry: new kit' }]]);
  S('Basic attack', [['Ash flick', 'The little lump of burning ash he flicks at people, with a short flame behind it.', p => { p.hit(); p.at(.5, p.stop); }, { far: 480, lasts: 1.5 }]]);
  S('Passive', [
    ['Small burn', 'Small flames beside an enemy one of his fires has touched. Ignite looks the same.', p => p.hold(2.2, () => { p.foe.burn = { by: p.u, left: 1, dps: 0, tick: 0 }; }), { far: 330, lasts: 2.6, zoom: .6, group: F }],
    ['Whole body burn', 'Tall flames behind them, low ones at their feet and an orange glow on the body, when two different fires touched them.', p => p.hold(2.2, () => { p.foe.burn = { by: p.u, left: 1, dps: 0, tick: 0, hot: 1 }; }), { far: 330, lasts: 2.6, zoom: .6, group: F }],
    ['Cigarette smoke', 'The wispy ribbon of smoke rising off his cigarette, and the glow at its tip. It is always there and trails behind him when he walks.', p => { p.look(p.u.x, p.u.y); p.at(3, () => p.walk(420, 60)); }, { far: 700, lasts: 5, zoom: .5, group: 'Cigarette smoke' }]]);
  S('Q', [
    ['Flicked cigarette', 'The spinning cigarette with a trail of fire behind it.', p => { old(p); p.cast('q'); }, { far: 700, lasts: 1.7, group: 'Jerry: Q cigarette and burst' }],
    ['Cigarette burst', 'Flames thrown out where it lands, then the burning circle.', p => { p.zone('ember', p.foe.x, p.foe.y, p.kit.qSpot, p.kit.qStay); p.show('cigpop', { v: 'flare', x: p.foe.x, y: p.foe.y, r: p.kit.qSpot }); }, { far: 330, lasts: 3, group: 'Jerry: Q cigarette and burst' }]]);
  S('W', [
    ['Flying oil can', 'The jerry can tumbling through the air.', p => p.zone('can', p.foe.x, p.foe.y, p.kit.wSize, .5, { fx: p.u.x, fy: p.u.y }), { far: 480, lasts: 1.1 }],
    ['Oil puddle', 'The dark puddle with drops round it and the can lying in it.', p => { p.show('splash', { v: 'none', x: p.foe.x, y: p.foe.y }); p.zone('oil', p.foe.x, p.foe.y, p.kit.wSize, 2.6); }, { far: 330, lasts: 3, group: 'Jerry: oil' }],
    ['Oil catching fire', 'The puddle lights up, then burns: a white hot edge where it hurts, flames round it and black oil in the middle.', p => { p.zone('oil', p.foe.x, p.foe.y, p.kit.wSize, .6); p.at(.6, () => { p.show('ignite', { v: 'flare', x: p.foe.x, y: p.foe.y, r: p.kit.wSize }); p.zone('flame', p.foe.x, p.foe.y, p.kit.wSize, 2.2); }); }, { far: 330, lasts: 3.2, group: F }]]);
  S('E', [
    ['Oil trail', 'The trail of oil he pours behind him as he runs.', p => { old(p); p.cast('e'); p.walk(420, 60); }, { far: 560, lasts: 2.6, group: 'Jerry: oil' }],
    ['Burning trail', 'Fire running along the trail once he lights it.', p => { old(p); p.cast('e'); p.walk(420, 60); p.at(1.5, () => p.cast('e')); }, { far: 560, lasts: 4, group: F }],
    ['Lighter spark', 'The small burst of flame at his hands when he strikes the lighter.', p => { p.move('flick', .15); p.show('flick', { v: 'flare', x: p.u.x, y: p.u.y, r: 50 }); }, { far: 330, lasts: 1, zoom: .6 }]]);
  S('R', [
    ['Oil spin splash', 'Oil flying out all round him on the first spin, with fingers and drops.', p => p.zone('spill', p.u.x, p.u.y, p.kit.rSize, p.kit.rOil, { fx: 0, fy: p.kit.rFire, half: p.kit.rOil }), { far: 520, lasts: 2, group: 'Jerry: oil' }],
    ['Fire spin', 'The fire that sweeps round over the oil on the second spin and keeps burning.', p => { old(p); p.cast('r'); }, { far: 520, lasts: 4.4, group: F }]]);
  S('Not used now', [['Embers', 'The sparks and small stars that rose off his old fires.', p => p.hold(1.6, () => { if (Math.random() < .5) env.ember(p.x + (Math.random() - .5) * 90, p.y + (Math.random() - .5) * 60, 30); }), { far: 420, lasts: 2.8, zoom: .5, group: 'Jerry: embers' }],
    ['Boot dust cloud', 'Sparks off his boots and then a wide cloud of dust, from an older E. No ability makes it any more.', p => p.zone('dust', p.x, p.y, 190, 1.4, { fx: 1, fy: 0 }), { far: 520, lasts: 2 }]]); }

/* ---------- Snorkel ---------- */
{ const N = (part, list) => rows('snorkel', part, list);
  N('Basic attack', [
    ['Pistol squirt', 'The short stream of water from her pistol.', p => { p.hit(); p.at(.5, p.stop); }, { far: 480, lasts: 1.6, group: 'Snorkel basic attack' }],
    ['Water hit flash', 'The white flash on whoever her normal shot hits.', p => p.send({ k: 'struck', u: p.u, t: p.foe }), { far: 330, lasts: 1, zoom: .6 }]]);
  N('Passive', [['Dripping wet', 'Drops running off an enemy she has hit, and the wet footprints they leave.', p => { p.hold(3, () => { p.foe.wetT = 1; }); p.at(.3, () => p.foeWalk(-60, -330, 1.6)); }, { far: 330, lasts: 3.4, zoom: .7 }]]);
  N('Q', [
    ['Squirt jet', 'One thick, straight stream of water, blue in front and white toward its tail.', p => p.cast('q'), { far: 900, lasts: 1.8, group: 'Snorkel Q' }],
    ['Squirt splash', 'Spikes of water going on past whoever it hits, and a low splash round them.', p => p.show('pqhit', { v: 'squirt', ...on(p.foe) }), { far: 330, lasts: 1.4, zoom: .6, group: 'Snorkel Q' }],
    ['Squirt mark', 'The streams of water that race round a champion her first shot hit. The second shot pops them.', p => p.hold(2.4, () => { p.foe.snQ = { by: p.u.id, t: 3 }; }), { far: 420, lasts: 2.8, zoom: .7, group: 'Snorkel: Q mark' }],
    ['Squirt mark pops', 'The streams burst into spikes of water when the second shot hits a marked champion.', p => { p.hold(.4, () => { p.foe.snQ = { by: p.u.id, t: 3 }; }); p.at(.42, () => { p.foe.snQ = null; p.show('pqpop', { v: 'squirt', p: 'r', ...on(p.foe) }); }); }, { far: 330, lasts: 1.8, zoom: .7, group: 'Snorkel: Q mark' }]]);
  N('W', [
    ['Whistle rings', 'Ragged glowing rings racing out to the edge, with lines flying off.', p => { p.move('whistle', .1); p.zone('toot', p.u.x, p.u.y, p.kit.wLen, .6); }, { far: 520, lasts: 1.6, group: 'Snorkel W: rings' }],
    ['Whistle burst', 'The spiky burst with an exclamation mark over her head.', p => { p.move('whistle', .1); p.zone('toot', p.u.x, p.u.y, p.kit.wLen, .6); }, { far: 520, lasts: 1.4, zoom: .6, group: 'Snorkel W: burst over her head' }],
    ['Sweat drops', 'The blue anime sweat drops on everybody the whistle slows.', p => p.show('pmope', { v: 'toot', x: p.foe.x, y: p.foe.y }), { far: 330, lasts: 1.8, zoom: .55, group: 'Snorkel W: shards and lines' }],
    ['Water balloon', 'The W of her second kit: a red water balloon that wobbles through the air, bursts where it lands and leaves a slippery puddle.', p => { const fly = .6; p.show('pwlob', { v: 'none' }); p.zone('wbomb', p.foe.x, p.foe.y, p.kit.wSize, fly, { fx: p.u.x, fy: p.u.y, lob: 1 }); p.at(fly, () => { p.show('pwland', { v: 'splash', x: p.foe.x, y: p.foe.y, n: 26 }); p.zone('slip', p.foe.x, p.foe.y, p.kit.wSize, 2); }); }, { far: 600, lasts: 3.4, group: 'Snorkel: second W' }],
    ['Slip', 'Somebody slips in the puddle: their feet push a small wave in front of them.', p => p.show('pwslip', { v: 'none', t: p.foe, ...on(p.foe) }), { far: 330, lasts: 1.2, zoom: .6, group: 'Snorkel: second W' }]]);
  N('E', [
    ['Lane rope net', 'Her net: the red, white and blue floats that divide a swimming pool. They wind round whoever they hit, then fade away as a little mist.', p => p.cast('e'), { far: 600, lasts: 2.6, group: 'Snorkel E' }],
    ['Lane rope wrap', 'Only the end of it: the floats closing round somebody, and the puddle.', p => p.show('pehit', { v: 'squirt', p: 'e', ...on(p.foe) }), { far: 330, lasts: 2.6, zoom: .7, group: 'Snorkel E' }],
    ['Netted sight', 'The yellow sight over a netted champion. It is there as long as her long, big attack is ready for them.', p => p.hold(2.4, () => { p.foe.snE = { by: p.u.id, t: 3 }; }), { far: 420, lasts: 2.8, zoom: .7, group: 'Snorkel: netted sight' }],
    ['Big netted attack', 'Her big basic attack on somebody she netted: a long, straight lance of water that throws water off its sides and splashes up where it lands.', p => { p.foe.snE = { by: p.u.id, t: 3 }; p.hit(); p.at(.5, p.stop); }, { far: 800, lasts: 1.8, group: 'Snorkel: big netted attack' }]]);
  N('R', [
    ['Soaker wide spray', 'The first shot: a wide fan of thick water streams that fall on the street, and a wet fan under them.', p => { p.move('soak', .2); p.at(.2, () => p.show('pr1', { v: 'spray', p: 'rs', ...ahead, r: p.kit.rLen, deg: p.kit.r1Wide, n: 1 })); }, { far: 700, lasts: 2.8, group: 'Snorkel R sprays' }],
    ['Sniper aim line', 'The pale line on the street while she aims the last shot.', p => { p.u.st = 1; p.u.stT = 5; p.cast('r'); p.at(.5, () => { p.u.cast = null; }); }, { far: 800, lasts: 1.2 }],
    ['Sniper water shot', 'The last shot: a big spinning torpedo of water that leaves rings in the air.', p => { p.u.st = 1; p.u.stT = 5; p.cast('r'); }, { far: 1000, lasts: 3.4, group: 'Snorkel: R sniper shot' }],
    ['Sniper splash', 'The water bursting out behind whoever the last shot hits.', p => p.show('pr3hit', { v: 'squirt', p: 'r', ...on(p.foe) }), { far: 330, lasts: 1.6, zoom: .7, group: 'Snorkel: R sniper shot' }]]);
  const old = (look, name, say, far) => [name, say + ' To play a match with it: Effects, Snorkel E: which net, ' + Math.max(0, look) + '.', p => { env.netTry.look = look; p.after(() => { env.netTry.look = 0; }); p.cast('e'); }, { far, lasts: 2.6, group: 'Snorkel E' }];
  N('Not used now', [
    old(-1, 'Water net', 'Her first net: a fan of streaks with a net of water strung between them that opens as it flies.', 640),
    old(1, 'New net 1, rope net', 'A spinning throw net of thick water ropes with weights on its rim. It drops over them and pulls tight.', 600),
    old(3, 'New net 3, whirlpool', 'A spinning dish of water that stands up into a waterspout round them.', 600),
    old(4, 'New net 4, breaking wave', 'A wave with a curling lip that runs along the street, folds round them and falls.', 600),
    old(5, 'New net 5, pool light', 'The web of light on the floor of a pool. It swims like a ray, lies on them like a second skin and burns away.', 600),
    ['Old water splash', 'A plain splash of drops. No ability sends it any more.', p => p.send({ k: 'show', s: '', u: p.u, v: 'splash', x: p.foe.x, y: p.foe.y, n: 16 }), { far: 330, lasts: 1.2, zoom: .7 }],
    ['Old water spray', 'A flat blue cone with drops, from before her R had its own streaks.', p => p.send({ k: 'show', s: '', u: p.u, v: 'spray', x: p.u.x, y: p.u.y, ...ahead, r: 600, deg: 12, n: 1 }), { far: 500, lasts: 1.4 }]]); }

/* ---------- shared by everybody ---------- */
rows('Summoner spells', '', [
  ['Ignite throw', 'A stream of orange motes that flies to the enemy and flares up on them.', p => p.send({ k: 'summon', u: p.u, s: 'ignite', t: p.foe }), { lasts: 1.5 }],
  ['Ignite embers', 'The flames and embers on somebody while Ignite burns them.', p => p.hold(2.2, () => { p.foe.ign = { by: p.u, left: 1, dps: 0, tick: 0 }; }), { lasts: 2.8, zoom: .6 }],
  ['Exhaust dust', 'Brown dust sinking down over a tired enemy.', p => p.send({ k: 'summon', u: p.u, s: 'exhaust', t: p.foe }), { lasts: 3, zoom: .7 }],
  ['Heal motes', 'Green motes circling up round you, and a green ring.', p => p.send({ k: 'summon', u: p.u, s: 'heal' }), { lasts: 2, zoom: .7 }],
  ['Barrier bubble', 'Golden sparks closing in round you like a bubble while the shield holds.', p => { p.hold(2.2, () => { p.u.shield = 100; }); p.at(2.2, () => { p.u.shield = 0; }); p.send({ k: 'summon', u: p.u, s: 'barrier' }); }, { lasts: 2.8, zoom: .7 }],
  ['Cleanse burst', 'Blue motes bursting off you, with two blue rings.', p => p.send({ k: 'summon', u: p.u, s: 'cleanse' }), { lasts: 1.6, zoom: .7 }],
  ['Teleport column', 'The purple column round you while you are teleporting, and the landing.', p => { p.send({ k: 'summon', u: p.u, s: 'teleport', t: p.foe }); p.u.port = { t: 4, to: p.u, x: p.u.x, y: p.u.y }; p.after(() => { p.u.port = null; }); }, { lasts: 5, zoom: .7 }],
  ['Teleport landing circle', 'The purple circle that shows everybody where somebody will land.', p => p.zone('tp', p.foe.x, p.foe.y, 130, 4), { far: 330, lasts: 4.4 }],
  ['Teleport arrival', 'The purple burst where you left and the bigger one where you land.', p => p.send({ k: 'portin', u: p.u, from: { x: p.u.x + 420, y: p.u.y } }), { far: 420, lasts: 1.6 }],
  ['Teleport stopped', 'Purple motes falling back down when a teleport is stopped.', p => p.send({ k: 'portstop', u: p.u }), { lasts: 1.2, zoom: .6 }],
  ['Blink rings', 'A small ring where you left and a bigger one where you land.', p => { const u = p.u, x = u.x, y = u.y; p.at(.3, () => { u.x = u.px = x + p.dx * 300; u.y = u.py = y + p.dy * 300; p.send({ k: 'blink', u, from: { x, y } }); }); }, { far: 520, lasts: 1.3 }],
  ['Rush', 'The burst of speed. In the current look it only has a sound, in style 2 wind follows whoever runs.', p => { const u = p.u, x = u.x, y = u.y, s = 520 / 60; p.send({ k: 'rush', u }); p.hold(1.6, () => { u.buffs.rush = 1; if (Math.abs(u.x - x) + Math.abs(u.y - y) < 900) { u.x = u.px = u.x + p.dx * s; u.y = u.py = u.y + p.dy * s; } }); p.after(() => { u.buffs.rush = 0; }); }, { far: 900, lasts: 2.2 }],
  ['Homeguard', 'Thin dashes of air behind somebody who runs out of the fountain with homeguard. Only in styles 2 and 5.', p => { const u = p.u, x = u.x, y = u.y, s = 480 / 60; p.hold(1.6, () => { u.hg = 5; if (Math.abs(u.x - x) + Math.abs(u.y - y) < 900) { u.x = u.px = u.x + p.dx * s; u.y = u.py = u.y + p.dy * s; } }); p.after(() => { u.hg = 0; }); }, { far: 900, lasts: 2.2 }]]);
rows('Items', '', [
  ['Item ring', 'The plain ring round you when you use an item.', p => p.send({ k: 'use', u: p.u }), { lasts: 1, zoom: .8 }]]);
rows('Hits and numbers', '', [
  ['Hit flash', 'Whoever is hit turns white, freezes for a blink and flinches. Most hits in the game use it.', p => { if (p.W3) p.W3.hit(p.u, p.foe, 1.6, true); }, { far: 260, lasts: 1, zoom: .5 }],
  ['Hit sparks', 'The plain sparks used where a champion has none of their own.', p => env.pop(p.foe.x, p.foe.y, 90, 7, 1, 340, 0), { far: 260, lasts: 1, zoom: .5 }],
  ['Health bar: one big hit', 'The piece of health that was just lost lights up, then shrinks away.', p => { p.foe.hp = p.foe.max; p.at(.2, () => { p.foe.hp = p.foe.max * .65; }); }, { far: 260, lasts: 1.4, zoom: .6, group: 'Health bar damage' }],
  ['Health bar: quick hits', 'Hits that come quickly after each other add up to one long lit piece.', p => { p.foe.hp = p.foe.max; for (let i = 0; i < 5; i++) p.at(.2 + i * .12, () => { p.foe.hp -= p.foe.max * .1; }); }, { far: 260, lasts: 1.8, zoom: .6, group: 'Health bar damage' }],
  ['Damage number', 'The white number that jumps off an enemy.', p => p.send({ k: 'num', t: p.foe, n: 84, by: p.u }), { far: 260, lasts: 1.2, zoom: .6 }],
  ['Ability damage number', 'The same in blue, for damage from an ability.', p => p.send({ k: 'num', t: p.foe, n: 210, by: p.u, spell: true }), { far: 260, lasts: 1.2, zoom: .6 }],
  ['Critical hit number', 'The bigger orange number with an exclamation mark.', p => p.send({ k: 'num', t: p.foe, n: 168, by: p.u, crit: 1 }), { far: 260, lasts: 1.2, zoom: .6 }],
  ['Heal number', 'The green number over somebody who gets health back.', p => p.send({ k: 'mend', u: p.u, n: 60 }), { lasts: 1.2, zoom: .6 }],
  ['Screen shake', 'The whole picture shakes on heavy hits.', p => p.send({ k: 'crash', x: p.u.x + 800, y: p.u.y, r: 1, soft: 0 }), { lasts: 1, group: 'Whole game' }],
  ['Champion falls', 'A champion who dies flashes and falls over. The body lies there until they respawn.', p => { const t = p.foe; p.send({ k: 'num', t, n: 200, by: p.u }); p.at(.05, () => { t.hp = 0; t.dead = true; t.hit = 0; t.respawn = 9; p.send({ k: 'slain', t, by: p.u }); }); }, { far: 260, lasts: 2, zoom: .7 }]]);
rows('What is wrong with somebody', '', [
  ['Stunned chicks', 'Three chicks running round over the head of somebody who is stunned, with two spinning rings of light. Everybody gets it, whoever stunned them.', p => p.hold(2, () => { p.foe.stun = .2; }), { lasts: 2.4, zoom: .6, group: 'Stunned' }],
  ['Stunned minions and camps', 'The same, smaller on minions and bigger on a big monster.', p => { const all = [p.minion('melee', 90, 190, 1), p.minion('caster', 260, 190, 1), p.minion('cannon', 160, -160, 1), p.monster('ember', 420, -60)]; p.hold(2, () => { for (const u of all) u.stun = .2; }); }, { far: 900, lasts: 2.6, zoom: .8, group: 'Stunned' }],
  ['Knock up dots', 'Yellow dots circling over the health bar of somebody who is in the air.', p => { p.foe.up = 1; }, { lasts: 1.6, zoom: .6 }],
  ['Slow ring', 'The dashed yellow ring under somebody who is slowed.', p => p.hold(2, () => { p.foe.slow = .2; p.foe.slowBy = .3; }), { lasts: 2.4, zoom: .6 }],
  ['Held in place ring', 'The solid yellow ring under somebody who cannot walk.', p => p.hold(2, () => { p.foe.root = .2; }), { lasts: 2.4, zoom: .6 }],
  ['Burn ring', 'The dotted red ring under somebody who is burning.', p => p.hold(2, () => { p.foe.burn = { by: p.u, left: 1, dps: 0, tick: 0 }; }), { lasts: 2.4, zoom: .6 }],
  ['Charm heart', 'A pink heart that beats over the head of somebody who is charmed. Everybody gets it, whoever charmed them.', p => { p.foe.charm = { left: 2, by: null }; p.after(() => { p.foe.charm = null; }); }, { lasts: 2.4, zoom: .6, group: 'Charmed' }],
  ['Revealed eyes', 'A pair of see-through eyes over the head of a champion the other team sees wherever they are. Everybody gets it, whoever revealed them.', p => p.hold(2, () => { p.foe.revT = .2; }), { lasts: 2.4, zoom: .6 }],
  ['Ghosted', 'Pale copies that trail behind a champion who walks through units, and one that sways beside them while they stand. Everybody gets it, whichever ability does it.', p => { p.hold(3, () => { p.u.ghT = .2; }); p.at(1, () => p.walk(420, 60)); }, { far: 330, lasts: 3.4, zoom: .7 }],
  ['Fear mark', 'The purple ring and the shaking exclamation mark on somebody who runs away in fear.', p => { p.foe.charm = { left: 2, by: null, fear: .01, x: p.u.x, y: p.u.y }; p.after(() => { p.foe.charm = null; }); }, { lasts: 2.4, zoom: .6 }],
  ['Shield ring', 'The yellow ring under anybody with a shield.', p => { p.hold(2, () => { p.u.shield = 100; }); p.at(2, () => { p.u.shield = 0; }); }, { lasts: 2.4, zoom: .6 }]]);
rows('Gold, levels and going home', '', [
  ['Flying coin', 'The coin tossed from a minion that dies near you, with a star at the top, and the circle where it will land.', p => p.w.coins.push({ own: p.u, x0: p.foe.x, y0: p.foe.y, x: p.u.x - 40, y: p.u.y - 150, t: 0, fly: 1.2, g: 0, big: 0, ride: 1 }), { far: 420, lasts: 1.8 }],
  ['Enemy coin', 'The coin of an enemy who did not get the last hit: a thin red circle shows where it will land.', p => p.w.coins.push({ own: p.foe, foe: 1, x0: p.u.x, y0: p.u.y, x: p.foe.x - 60, y: p.foe.y - 120, t: 0, fly: 1.2, g: 0, big: 0 }), { far: 420, lasts: 1.8 }],
  ['Coin catch', 'It hops on its edge and into you, with the yellow ring, sparks and gold number.', p => p.send({ k: 'catch', c: { x: p.u.x, y: p.u.y, x0: p.u.x - 200, y0: p.u.y, fly: 1 }, g: 14, u: p.u, streak: 1 }), { lasts: 1.2, zoom: .7 }],
  ['Coin miss', 'It hops lower and lower and fades, and the red ring shrinks away, when you do not get there.', p => p.send({ k: 'miss', c: { x: p.x, y: p.y, x0: p.x - 200, y0: p.y, fly: 1 }, u: p.u }), { lasts: 1.2, zoom: .8 }],
  ['Last hit coin', 'The coin that flies to you by itself when you kill a minion.', p => p.send({ k: 'loot', u: p.u, t: p.foe, g: 21, x: p.foe.x, y: p.foe.y, m: 1 }), { far: 380, lasts: 1.6 }],
  ['Kill gold', 'Coins burst out of the body, stop in the air for a moment and fly to you one after another. The number goes up with each.', p => p.send({ k: 'loot', u: p.u, t: p.foe, g: 300, x: p.foe.x, y: p.foe.y }), { far: 380, lasts: 2 }],
  ['Buff camp gold', 'The same with three coins, for a camp that gives a buff.', p => p.send({ k: 'loot', u: p.u, t: p.foe, g: 90, x: p.foe.x, y: p.foe.y, camp: 1 }), { far: 380, lasts: 1.8 }],
  ['Dragon and baron gold', 'A fountain of coins that falls in a circle, bounces and lies there, then flies to you.', p => p.send({ k: 'loot', u: p.u, t: p.foe, g: 200, x: p.foe.x, y: p.foe.y, camp: 2 }), { far: 420, lasts: 5 }],
  ['Coins for a win', 'Big see-through coins turning slowly in front of the picture when you win.', p => W3.coinRain(), { lasts: 3.8 }],
  ['Level up ring', 'The ring round you when you gain a level.', p => p.send({ k: 'level', u: p.u }), { lasts: 1, zoom: .8 }],
  ['Recall ring', 'The blue ring that closes round you while you go home.', p => { p.hold(2.6, q => { p.u.recall = 5.95 - q / 2.6 * 5.8; }); p.at(2.6, () => { p.u.recall = 0; }); }, { lasts: 3, zoom: .8 }],
  ['Going home ring', 'The ring left behind on the street where you went home from.', p => p.send({ k: 'home', u: { x: p.x, y: p.y }, from: { x: p.u.x, y: p.u.y } }), { lasts: 1, zoom: .8 }]]);
rows('Minions and towers', '', [
  ['Minion shot', 'The small glowing ball a ranged minion shoots.', p => { const m = p.minion('caster', 330, -20, 1); p.shot({ k: 'minion', by: m, team: 1, x: m.x, y: m.y, f: p.u, v: 500, n: 0 }); }, { far: 520, lasts: 1.6, zoom: .6 }],
  ['Cannon minion shot', 'The bigger ball from a cannon minion.', p => { const m = p.minion('cannon', 330, -20, 1); p.shot({ k: 'minion', by: m, team: 1, x: m.x, y: m.y, f: p.u, v: 500, n: 0, big: 1 }); }, { far: 520, lasts: 1.6, zoom: .6 }],
  ['Minion shatter', 'A minion breaking into pieces when it dies.', p => { const m = p.minion('melee', 200, 0, 1); p.at(.5, () => { m.hp = 0; m.dead = true; m.hit = 0; }); }, { far: 600, lasts: 1.6, zoom: .6 }],
  ['Tower shot', 'The glowing ball a tower shoots, with its trail.', p => p.shot({ k: 'tower', by: p.foe, team: 1, x: p.u.x + 620, y: p.u.y + 120, z: 330, f: p.u, v: 700, n: 0 }), { far: 700, lasts: 1.8 }],
  ['Tower range ring', 'The dashed ring that shows how far an enemy tower reaches when you are near it.', p => { const t = p.tower(); if (t) { p.u.x = p.u.px = t.x - 480; p.u.y = p.u.py = t.y; p.look(t.x - 150, t.y); } }, { lasts: 2.4, zoom: 1.6 }],
  ['Tower aim line', 'The red line and solid ring when a tower is aiming at you.', p => { const t = p.tower(); if (t) { p.u.x = p.u.px = t.x - 480; p.u.y = p.u.py = t.y; p.look(t.x - 150, t.y); p.hold(2, () => { t.tgt = p.u; }); p.after(() => { t.tgt = null; }); } }, { lasts: 2.2, zoom: 1.4 }],
  ['Tower fall', 'The big ring and the shake as a tower turns to rubble.', p => { const t = p.tower(); if (t) { p.look(t.x, t.y); p.at(.5, () => { t.gone = true; p.send({ k: 'fall', t }); }); p.after(() => { t.gone = false; }); } }, { lasts: 2.6 }],
  ['Victory ring', 'The huge ring and shake when the enemy nexus falls.', 'It would end the match. It looks like Tower fall, only bigger.'],
  ['Inhibitor respawn ring', 'The ring round a broken inhibitor tower that fills until it is back.', p => { const t = p.tower('inhib'); if (t) { const b = t.back; p.look(t.x, t.y); t.gone = true; p.hold(2.4, q => { t.back = p.w.num.rules.inhibDown * (1 - q / 2.4); }); p.after(() => { t.gone = false; t.back = b; }); } }, { lasts: 2.6 }],
  ['Tower gem', 'The glowing gem that turns over an inhibitor tower. It is always there.', p => { const t = p.tower('inhib'); if (t) p.look(t.x, t.y + 150); }, { lasts: 2.6, zoom: .9 }],
  ['Fountain circle', 'The dashed circle on the street round each team\'s fountain. It is always there.', p => { const q = p.w.map.pad0; p.look(q.x, q.y); }, { lasts: 2.4 }]]);
rows('Camps, dragon and baron', '', [
  ['Monster bite', 'The lunge a camp monster makes when it hits you.', p => { const m = p.monster('wolf', 150, 0); p.at(.4, () => p.send({ k: 'bite', u: m })); p.at(1, () => p.send({ k: 'bite', u: m })); }, { far: 700, lasts: 1.8, zoom: .6 }],
  ['Monster shatter', 'A camp monster breaking into pieces when it dies.', p => { const m = p.monster('ember', 230, 0); p.at(.5, () => { m.hp = 0; m.dead = true; m.hit = 0; }); }, { far: 800, lasts: 1.8, zoom: .8 }],
  ['Dragon fire line', 'The three red circles that fill up in a line in front of the dragon.', p => { p.monster('dragon', 640, 0); for (let i = 1; i <= 3; i++) p.zone(null, p.u.x + 640 - i * 190, p.u.y, 95 + i * 25, .8 + i * .12, { team: 2 }); }, { far: 1500, lasts: 1.6 }],
  ['Dragon fire hit', 'The red blast when one of those circles goes off.', p => p.send({ k: 'crash', x: p.x + 100, y: p.y, r: 145, soft: 1, fire: 1 }), { far: 600, lasts: 1 }],
  ['Baron slam circles', 'The circles baron marks before he hits. The yellow one throws you up.', p => { for (const [x, y, up] of [[200, 0, 1], [420, 160, 0], [330, -230, 0]]) p.zone(null, p.u.x + x, p.u.y + y, 150, 1.1, { team: 2, up: up ? .6 : 0 }); }, { far: 900, lasts: 1.6 }],
  ['Baron slam hit', 'The blast when one of baron\'s circles goes off.', p => p.send({ k: 'crash', x: p.x + 60, y: p.y, r: 150, soft: 1 }), { far: 600, lasts: 1 }],
  ['Buff rings', 'The dashed rings under somebody who has the ember, flow or baron buff.', 'Only show when Circles under champions is turned on in Settings.']]);
rows('Fog, smog and pointing', '', [
  ['Steam vent', 'The grate that glows and spits, then blows a cloud of smog.', p => { const v = p.w.map.vents[0], x = v ? v.x : p.x + 60, y = v ? v.y : p.y, q = v || { x, y, r: 200, at: 0, on: false, id: 0, cells: [] }; if (!v) p.w.map.vents.push(q); const at = q.at, T = p.w.rules.ventEvery; q.at = ((T - 1.4 - p.w.t % T) / T % 1 + 1) % 1; p.look(x, y); p.after(() => { q.at = at; if (!v) p.w.map.vents = p.w.map.vents.filter(o => o !== q); }); }, { far: 900, lasts: 5, group: 'Smog' }],
  ['Smog', 'The standing cloud in the alleys that hides whoever is in it. It is always there.', p => { const s = p.smog(); if (s) p.look(s.x, s.y); }, { lasts: 3, group: 'Smog' }],
  ['Fog of war', 'The dark over every part of the map your team cannot see.', p => { p.ask('fog', false); p.after(() => p.ask('fog', true)); }, { lasts: 2.8, zoom: 1.6 }],
  ['Click marker', 'The ring that shrinks on the spot you clicked to walk to.', p => p.mark({ x: p.x, y: p.y }), { lasts: .9, zoom: .7 }],
  ['Picked outline', 'The outline of an enemy swelling for a moment when you click on them.', p => p.pick(p.foe), { lasts: 1, zoom: .6, group: 'Outlines' }],
  ['Mouse over outline', 'The red or blue outline round whoever your mouse is on.', 'It follows your mouse. Point at the dummy to see it.', { group: 'Outlines' }]]);
/* the shared pieces from cracks.js and blades.js: what they are, and a closer camera so they can be seen */
for (const [name, say] of [['Shing', 'A thin glint of a blade with a star at its tip.'], ['Shing, blunt and warm for fists', 'The same glint, thick and warm, for a punch.'], ['Sweeping cut', 'A wide curved slash.'], ['Rising cut, for an uppercut', 'The same slash going up.'], ['Star flash', 'A small star that flashes once.'], ['Splinters of light', 'Tiny bits of metal light flying off.'],
  ['Blood', 'Drops of blood and a stain on the street that fades.'], ['Dash dust', 'Sharp anime dust kicked up along a dash.'], ['Dust kick, one push of the foot', 'One kick of the same dust.'], ['Round puffs, for vents and smog', 'Soft round clouds.'], ['Ground cracks, cone', 'A line of cracks in the street that glows, then fades.'], ['Ground cracks, circle with a crater', 'Cracks all round with a dark hollow in the middle.'],
  ['Arcs whirling round a champion', 'Bright arcs that spin round somebody.'], ['Heavy swipe', 'A thick solid curved swipe.'], ['Heavy punch', 'A thick solid straight streak.']]) { const e = env.library.find(q => q.name === name); if (e) { e.say ||= say; e.zoom ||= /circle/.test(name) ? .8 : .6; e.far ||= 420; e.lasts ||= /racks/.test(name) ? 4.6 : /Blood/.test(name) ? 3 : 1.6; } }
/* ---------- Porter. The real abilities, so they show in every style ---------- */
{ const R = (part, list) => rows('roamer', part, list), toss = p => p.w.send('me', { k: 'e', x: p.u.x + ahead.dx * 430, y: p.u.y + ahead.dy * 430 }); // the ticket, on a spot where nobody stands
R('Basic attack', [['Porter shot', 'He snaps his fingers and white hot magic flies, cooling to dark purple.', p => { p.hit(); p.at(.55, p.stop); }, { far: 480, lasts: 1.8, group: 'Ghost magic' }]]);
/* he has two kits: the one an effect belongs to is on for as long as it plays */
const kit = n => p => { const K = p.u.def.kit, was = K.vKind; K.vKind = n; p.after(() => { K.vKind = was; }); }, neu = kit(2), old = kit(1);
R('Q', [['Porter cat swarm', 'A tight pack of black cats that come apart into smoke at the back.', p => p.cast('q'), { far: 520, lasts: 2, group: 'Black cats' }]]);
R('W', [['Porter quake', 'His first kit: he stomps and rings of light run out through the street in a circle.', p => { old(p); p.cast('w'); }, { far: 260, lasts: 4 }],
  ['Porter two slams', 'His second kit: a stomp at his feet, and a circle that comes up where he aimed and bursts right after it.', p => { neu(p); p.cast('w'); }, { far: 430, lasts: 4 }]]);
R('E', [['Porter ticket cat', 'His first kit: a ghostly cat that walks in circles with the ticket in its mouth, and the jump back to it.', p => { old(p); toss(p); p.at(2.4, () => p.cast('e')); }, { far: 760, lasts: 4.4, group: 'Ticket' }],
  ['Porter ticket never used', 'The time of the ticket runs out: the cat is gone and the ticket is worth nothing.', p => { old(p); toss(p); }, { far: 760, lasts: 7.6, group: 'Ticket' }],
  ['Porter lantern', 'His second kit: the cat sets down a lantern, and a friend takes it and is pulled to him.', p => { neu(p); const t = p.foe, was = t.team; t.team = p.u.team; p.after(() => { t.team = was; }); p.w.send('me', { k: 'e', x: t.x - ahead.dx * 60 + ahead.dy * 170, y: t.y - ahead.dy * 60 - ahead.dx * 170 }); }, { far: 700, lasts: 4, group: 'Ticket' }]]);
R('R', [['Porter chains', 'Chains shoot out, snap tight round an enemy, hold and burst.', p => p.cast('r'), { far: 350, lasts: 3, group: 'Chains' }]]); }
/* ---------- Lush. The real abilities. For Q and W the dummy is a friend for as long as it plays ---------- */
{ const B = (part, list) => rows('drunk', part, list), friend = p => { const t = p.foe, was = t.team; t.team = p.u.team; p.after(() => { t.team = was; }); };
B('Passive', [['Lush Tipsy', 'Liquor swirls round her feet, wider with every stack.', p => { for (let i = 1; i < 6; i++) p.at((i - 1) * .7, () => { p.u.force = i; p.u.forceT = 4; }); p.after(() => { p.u.force = 0; }); }, { lasts: 5, zoom: .7 }]]);
B('Basic attack', [['Lush flick', 'A flick of liquor out of her cup that bursts on whoever it hits.', p => { p.hit(); p.at(.55, p.stop); }, { far: 400, lasts: 1.8, zoom: .8 }]]);
B('Q', [['Lush orb', 'A green healing orb flies down the street, as wide as it heals, with lines streaming behind it. Its wisps come loose round every friend it passes.', p => { friend(p); p.cast('q'); }, { far: 420, lasts: 3 }]]);
B('W', [['Lush drink for a friend', 'She tosses a yellow drink. It splashes on a friend, turns green and goes round them in slim strands with sparkles for as long as it helps.', p => { friend(p); p.cast('w'); }, { far: 400, lasts: 5.6 }]]);
B('E', [['Lush kick', 'Her kick sends a jet of liquor straight ahead, as long and wide as it hits. Whoever it hits gets the splash of her basic attack, a bit bigger, flies back and skids on their feet.', p => p.cast('e'), { far: 250, lasts: 1.6 }],
  ['Lush pull', 'The kick, then E again: a rope of liquor to whoever it hit, and she hauls them back over the street.', p => { p.cast('e'); p.at(.6, () => p.cast('e')); }, { far: 250, lasts: 2.4 }]]);
B('R', [['Lush ropes', 'A ring of liquor runs out, ropes tie up every enemy near her, and she hauls them in.', p => p.cast('r'), { far: 380, lasts: 4 }],
  ['Lush poison', 'A heavy flood of liquor rolls out of her. It wells up round every enemy it reaches, hangs on them and drips into a puddle, for as long as the poison lasts.', p => { p.move('ult', .1); p.show('drunkr', { v: 'ring', r: p.kit.rSize, kind: 2 }); p.show('drunkpoison', { v: 'none', t: p.foe, d: 5 }); }, { far: 330, lasts: 6.5 }],
  ['Lush poison on the run', 'The same on somebody who walks away: the puddle gets small and they leave splats behind.', p => { p.show('drunkpoison', { v: 'none', t: p.foe, d: 4 }); p.at(.8, () => p.foeWalk(0, 700, 2.4)); }, { far: 200, lasts: 5 }]]); }
/* ---------- Rook ---------- */
rows('crow', 'W', [['Flashbang', 'A black ball with a yellow light goes off: a few uneven rays, a yellow star with ink behind it, pieces like crescents, a ring as wide as it stuns, then dust round a burnt spot.', p => p.cast('w'), { far: 260, lasts: 1.8, group: "Rook's flashbang" }]]);
return {}; };
