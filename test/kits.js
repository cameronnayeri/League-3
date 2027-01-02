const { M, MAPS, ok } = require('./lib.js');

const mk = (key, lvl = 18) => {
  const w = M.World(MAPS.city);
  if (key === 'smokey') w.set('CHAMPS.smokey.kit.vKind', 1); // his first kit, the second is in jerry.js, jerry-q.js and so on
  if (key === 'snorkel') w.set('CHAMPS.snorkel.kit.vKind', 1); // her first kit, the second is in snorkel.js
  const u = w.join('me', 0, key);
  w.rules.firstWave = 1e9;
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (let i = 1; i < lvl; i++) w.hack.level(u);
  for (let i = 0; i < 40; i++) {
    for (const k of ['r', 'q', 'w', 'e'])
      if (w.canRank(u, k)) {
        w.send('me', {k:'rank',a:k});
        w.tick();
      }
  }
  u.x = u.px = -500;
  u.y = u.py = 2130;
  const d = w.hack.dummy(0, 2130, 'clobber');
  d.post = {x:0,y:2130};
  d.max = d.hp = 90000;
  u.ev = [];
  const go = s => {
    for (let i = 0; i < s * 60; i++) {
      w.tick();
      u.ev.push(...w.events.map(e => e.k + (e.s ? ':' + e.s : '')));
    }
  };
  go(.1);
  return { w, u, d, go, ev: u.ev, s: c => w.send('me', c), hit: () => d.max - d.hp };
};

{
  const a = M.World(MAPS.city);
  console.log(
    'city: camps',
    a.map.camps.map(c => c.type + (c.side != null ? c.side : '')).join(' '),
    '| towers per team',
    a.map.towers.length / 2,
    '| brush patches',
    new Set(a.map.nav.bush).size - 1,
    '| lanes',
    a.map.paths.length
  );
}
const Y=2130;let t;
// Clobber
t=mk('clobber');t.u.x=t.u.px=-200;t.go(.05);{const u=t.u,n=k=>t.ev.filter(e=>e===k).length,Q=()=>t.s({k:'q',x:0,y:Y}),till=(f,s=3)=>{let i=0;for(;i<s*60&&!f();i++)t.go(1/60);return i/60};
t.s({k:'attack',id:t.d.id});till(()=>n('swing')===1);const slow=u.atk;Q();const g1=till(()=>n('swing')===2);ok('Q right after a punch: the next one comes at once, powered',g1<.4&&slow>.5&&n('show:glove')===1&&u.st===1&&!u.qbuf,g1.toFixed(2),'s instead of',slow.toFixed(2));
till(()=>n('swing')===3);ok('a normal punch fits in between, and Q is still open',n('show:glove')===1&&n('show:hook')===0&&t.w.again(u,'q')>0);Q();t.go(1/30);Q();t.go(1/30);ok('no third use before the punch lands',u.st===2&&n('show:qtell')===0);
u.sbuf=null;till(()=>n('show:hook')===1);ok('the second Q does the same with a hook, then the uppercut is ready',n('swing')===4&&u.st===2&&u.qT>0&&!u.qbuf&&!(u.cd.q>0),t.hit().toFixed(0));
const H=t.w.hook(u);u.qbuf=0;const r0=H.rate(u);u.qbuf=1;const r1=H.rate(u);u.qbuf=0;ok('powered punches come faster',r1>r0*1.2,(r1/r0).toFixed(2))}
t.go(1);t.s({k:'q',x:0,y:Y});t.go(.4);ok('the uppercut lifts them and starts the cooldown',t.ev.includes('show:upper')&&t.d.up>0&&t.u.cd.q>0);ok('combo counts',t.u.force>=3,t.u.force);t=mk('clobber');t.u.x=t.u.px=-200;t.u.st=2;t.u.qT=3;t.w.tick();t.s({k:'q',x:-200,y:Y+600});t.go(.4);ok('an uppercut into the air swooshes',t.ev.includes('show:whiff')&&!t.ev.includes('show:upper'));
t.go(.6);t.d.x=0;t.u.x=-420;t.go(.05);const ux=t.u.x;const x0=t.d.x,f0=t.u.force;t.s({k:'e',x:t.d.x,y:Y});t.go(1.2);ok('haymaker dashes, then pushes, and the combo stays',t.u.x-ux>150&&t.d.x-x0>180&&t.u.force>=f0,(t.d.x-x0).toFixed(0));
// Clobber's W: a shield for the step and a moment after. Broken by damage it powers up the uppercut, and it never gives combo stacks
{
  const W = () => { t = mk('clobber'); t.u.x = t.u.px = -300; t.go(.05); t.s({ k: 'w', x: 0, y: Y }); t.go(.05); return t.u; };
  const put = () => { t.w.units.find(q => q === t.d).mode = ''; t.d.x = t.u.x + 150; t.d.y = t.u.y; t.d.dummy = false; t.d.order = { k: 'attack', t: t.u }; };
  let u = W();
  const size = t.u.shield, full = [60, 90, 120, 150, 180][u.rank.w - 1];
  ok('W gives a shield of its size', size === full, size, 'of', full);
  ok('W gives no combo stacks', !u.force, u.force);
  t.go(.6);
  ok('it still holds after the step', u.shield > 0 && !u.dash, u.shield);
  t.go(.2);
  ok('then it runs out, with no bonus', u.shield === 0 && !(u.clean > 0) && !t.ev.includes('show:shieldbreak'));

  u = W();
  u.shields[0].n = u.shield = 5; // nearly gone
  put();
  const hp = u.hp;
  t.go(.6);
  ok('damage breaks it', t.ev.includes('show:shieldbreak') && u.shield === 0 && u.hp < hp && u.clean > 0);
  ok('and that gives no combo stacks', !u.force, u.force);
  t.d.order = null; t.d.dummy = true; t.d.x = u.x + 150; t.d.y = u.y; t.d.hp = t.d.max;
  t.go(.05);
  const want = ((100 + .4 * u.ad) * 1.5 * 1.5 * 100) / (100 + t.d.armor);
  t.s({ k: 'q', x: t.d.x, y: t.d.y });
  t.go(.21);
  ok('the next Q is the uppercut at once, with bonus damage', Math.abs(t.hit() - want) < 8, t.hit().toFixed(0), 'of', want.toFixed(0));

  ok('it starts the cooldown and is used up', u.cd.q > 0 && !u.st && !(u.clean > 0));

  const snap = () => { u.shields[0].n = u.shield = 5; put(); for (let i = 0; i < 60 && !t.ev.includes('show:shieldbreak'); i++) t.go(1 / 60); t.d.order = null; t.d.dummy = true; };
  const Q = () => t.s({ k: 'q', x: u.x + 200, y: u.y }), up = () => t.ev.includes('show:qtell');
  u = W();
  u.cd.q = 7;
  snap();
  const left = u.cd.q;
  Q();
  t.go(.5);
  ok('a cooldown that is running stays', left > 5 && Math.abs(left - u.cd.q - .5) < .1 && !up(), left.toFixed(1));
  t.go(u.cd.q + 1);
  Q();
  t.go(.1);
  ok('and the first Q after it is the uppercut', up() && u.cd.q > 0);

  u = W();
  u.st = 1; u.qbuf = 1; u.qbufT = 4;
  snap();
  ok('in the middle of a combo it skips the punch', u.st === 2 && !u.qbuf);
  Q();
  t.go(.5);
  ok('to the uppercut', up());

  u = W();
  snap();
  t.go(5.2);
  ok('unused it is gone after 5 s, and Q is still ready', !u.st && !(u.clean > 0) && !(u.cd.q > 0));
  Q();
  t.go(.1);
  ok('then Q starts with the jab again', u.st === 1 && u.qbuf === 1);

  u = W();
  u.shields.push({ n: 200, left: 2 }); // a Barrier beside it
  t.go(1);
  ok('another shield outlives it', Math.abs(u.shield - 200) < 1, u.shield);
}
t=mk('clobber');t.s({k:'q',x:0,y:Y});t.go(.1);t.go(4.2);ok('unused powered punch runs out and starts the cooldown',!t.u.qbuf&&t.u.cd.q>0&&t.u.st===0);
t=mk('clobber');t.u.x=t.u.px=-200;t.go(.05);t.s({k:'attack',id:t.d.id});t.go(.05);t.s({k:'q',x:0,y:Y});t.go(.02);ok('Q during a punch lets it land first',!!t.u.wind&&!t.u.st);t.go(.7);t.s({k:'stop'});t.go(.1);ok('then powers the next one',t.ev.filter(e=>e==='swing').length===2&&t.u.st===1&&t.w.again(t.u,'q')>0);t.go(4.2);ok('no second Q in time: the cooldown starts',t.u.st===0&&t.u.cd.q>0);
/* the hook waits until a normal punch fits in after the jab, longer or shorter with his attack speed */
{
  const wait = (fast, stop) => {
    const t = mk('clobber');
    t.u.x = t.u.px = -200;
    t.go(.05);
    const jabs = () => t.ev.filter(e => e === 'show:glove').length;
    const hooks = () => t.ev.filter(e => e === 'show:qbuff').length;
    const swings = () => t.ev.filter(e => e === 'swing').length;
    t.s({ k: 'attack', id: t.d.id });
    t.s({ k: 'q', x: 0, y: Y });
    for (let i = 0; i < 180 && !jabs(); i++) {
      if (fast) t.u.as = 2;
      t.go(1 / 60);
    }
    if (stop) t.s({ k: 'move', x: -200, y: Y });
    const gap = t.w.gap(t.u, 'q');
    const before = swings();
    let n = 0;
    while (hooks() < 2 && n++ < 240) {
      if (fast) t.u.as = 2;
      t.s({ k: 'q', x: 0, y: Y });
      t.go(1 / 60);
    }
    return { s: n / 60, punches: swings() - before, gap };
  };
  const slow = wait(0, 0);
  const fast = wait(1, 0);
  const away = wait(0, 1);
  ok('pressing Q all the time, one normal punch still comes before the hook', slow.punches === 1 && fast.punches === 1, slow.s.toFixed(2), 's, faster attacks', fast.s.toFixed(2), 's');
  ok('the wait gets shorter with attack speed', fast.s < slow.s * .75);
  /* the same between the hook and the uppercut, and there is plenty of time left to use it */
  const third = stop => {
    const t = mk('clobber');
    t.u.x = t.u.px = -200;
    Object.assign(t.u, { st: 2, qbuf: 1, qbufT: 4 });
    t.go(.05);
    const count = s => t.ev.filter(e => e === s).length;
    t.s({ k: 'attack', id: t.d.id });
    for (let i = 0; i < 180 && !count('show:hook'); i++) t.go(1 / 60);
    if (stop) t.s({ k: 'move', x: -200, y: Y });
    const before = count('swing');
    let n = 0;
    while (!count('show:qtell') && n++ < 240) {
      t.s({ k: 'q', x: 0, y: Y });
      t.go(1 / 60);
    }
    const punches = count('swing') - before;
    return { s: n / 60, punches, left: t.w.num.CHAMPS.clobber.kit.qTime - n / 60 };
  };
  const up = third(0);
  const alone = third(1);
  ok('one normal punch comes before the uppercut too', up.punches === 1 && up.s > .5 && up.left > 2, up.s.toFixed(2), 's,', up.left.toFixed(2), 's left to use it');
  ok('and with nobody to hit it is ready after the same time', alone.punches === 0 && Math.abs(alone.s - up.s) < .2, alone.s.toFixed(2));
  ok('with nobody to hit the hook is ready after the same time', away.punches === 0 && Math.abs(away.s - slow.s) < .2, away.s.toFixed(2));
}
{const w=M.World(MAPS.city),b=w.addBot(0,'clobber',{level:9,x:-300,y:Y}),d=w.hack.dummy(-100,Y,'smokey');w.nextWave=1e9;d.post={x:-100,y:Y};d.max=d.hp=9e6;b.max=b.hp=9e6;b.god=true;for(let i=0;i<20;i++)w.tick();const L=[];for(let i=0;i<60*20;i++){w.tick();for(const e of w.events)if(e.u===b){if(e.k==='swing')L.push('A');if(e.k==='show'&&e.s==='qbuff')L.push('Q');if(e.k==='show'&&e.s==='qtell')L.push('U')}}const s=L.join('');ok('a bot weaves normal punches into its Q',/AQAA+QAA+U/.test(s),s)}

{
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'clobber');
  w.nextWave = 1e9;
  u.x = u.px = -500;
  u.y = u.py = Y;
  for (let i = 0; i < 5; i++) {
    w.unit({
      kind: 'minion',
      type: 'melee',
      k: M.MINION.melee,
      team: 1,
      x: -380,
      y: Y - 80 + i * 40,
      r: 40,
      max: 9e9,
      ad: 0,
      range: 60,
      as: 1,
      ms: 0,
      lane: 0,
      pts: [{x:0,y:Y},{x:1,y:Y}],
      i: 1,
      side: 0,
      think: 9e9,
      aggro: 0,
      skip: 0,
      miss: 0
    });
  }
  w.send('me', {k:'move',x:-100,y:Y});
  for (let i = 0; i < 60; i++) w.tick();
  ok('walks straight through minions', u.x > -230 && Math.abs(u.y - Y) < 3, u.x | 0, u.y | 0);
}

t = mk('clobber');
t.u.x = t.u.px = -250;
t.u.st = 2;
t.u.qT = 3;
t.w.tick();
Object.assign(t.d, { x: -250, y: Y + 300, px: -250, py: Y + 300, post: { x: -250, y: Y + 300 } });
t.s({k:'q',x:250,y:Y});
t.go(.4);
ok(
  'the uppercut misses anyone beside him',
  t.ev.includes('show:whiff') && !t.ev.includes('show:upper') && !(t.d.up > 0)
);

/* what the uppercut hits is a rectangle: from his middle qBig out and qWide to each side, and whoever it touches with their edge */
{
  const lands = (ahead, side) => {
    const t = mk('clobber');
    const at = { x: -250 + ahead, y: Y + side };
    t.u.x = t.u.px = -250;
    Object.assign(t.u, { st: 2, qT: 3 });
    t.w.tick();
    Object.assign(t.d, { ...at, px: at.x, py: at.y, post: at });
    t.s({ k: 'q', x: 250, y: Y });
    t.go(.4);
    return t.d.up > 0;
  };
  const { qBig, qWide } = M.World(MAPS.city).num.CHAMPS.clobber.kit;
  const L = qBig[1] ?? qBig, W = qWide[1] ?? qWide, r = t.d.r;
  ok('the uppercut hits all the way out, in the corners too', lands(L + r - 6, 0) && lands(L - 10, W + r - 6) && lands(L - 10, -W - r + 6));
  ok('and right beside him', lands(20, W + r - 6));
  ok('but nobody outside the rectangle', !lands(L + r + 6, 0) && !lands(L - 10, W + r + 6) && !lands(20, -W - r - 6) && !lands(-r - 6, 0));
}
t=mk('clobber');t.s({k:'w',x:-900,y:Y});t.go(.45);ok('W is one step, then the cooldown',t.u.cd.w>5&&!t.w.again(t.u,'w'));
t=mk('clobber');t.u.x=t.u.px=-400;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.2);ok('R does nothing on its own',t.ev.includes('no:R needs a champion hit by the uppercut or slammed into a wall by E')&&!(t.u.cd.r>0)&&t.hit()===0);t.d.stun=2;t.go(.02);t.s({k:'r',x:0,y:Y});t.go(.1);ok('another stun does not open R',!(t.u.cd.r>0)&&!t.u.inv);t.d.stun=0;t.s({k:'e',x:0,y:Y});{let n=0;while(!t.d.knock&&n++<90)t.go(1/60);}t.go(.05);ok('E alone does not open R',!!t.d.knock&&!(t.d.rT>0)&&!t.w.state(t.u,'r').on);t.s({k:'r',x:0,y:Y});{let n=0;while(t.d.knock&&n++<90)t.go(1/60);}t.go(.2);ok('nor once they stop with no wall behind them',!(t.u.cd.r>0)&&!t.u.inv&&!(t.d.rT>0));
/* R hurts more the further away they are when he presses it. Double from 1500, nothing extra from 185 */
{
  const far = (x, lvl = 18) => {
    const t = mk('clobber', lvl);
    t.u.x = t.u.px = -x;
    t.d.shownT = 9;
    t.d.rT = 1;
    t.d.rBy = t.u;
    t.s({k:'r',x:0,y:Y});
    t.go(2.2);
    return t.hit();
  };
  const near = far(180);
  const pct = x => Math.round((far(x) / near - 1) * 100);
  ok('R deals double from 1500', Math.abs(pct(1500) - 100) <= 1, pct(1500));
  ok('and half as much again from halfway', Math.abs(pct(842) - 50) <= 1, pct(842));
  for (const l of [6, 11, 16]) console.log('Clobber R at level', l, 'up close', far(180, l).toFixed(0), 'from 1500', far(1500, l).toFixed(0));
  /* any distance: from the far corner of the map, capped at what 1500 gives, and he lands beside them */
  const t = mk('clobber');
  const map = t.w.map;
  const b = map.box;
  const spot = t.w.free(b.x0 + 900, b.y0 + 900);
  Object.assign(t.u, { x: spot.x, y: spot.y, px: spot.x, py: spot.y });
  const away = M.dist(t.u, t.d);
  t.go(.02);
  t.d.shownT = 9;
  t.d.rT = 1;
  t.d.rBy = t.u;
  t.s({k:'r',x:0,y:Y});
  t.go(.05);
  ok('R reaches across the map', away > 2500 && M.dist(t.u, t.d) < 200, away | 0, M.dist(t.u, t.d) | 0);
  t.go(2.2);
  ok('and the bonus stops growing at 1500', Math.abs(t.hit() / near - 2) < .02, (t.hit() / near).toFixed(2));
  /* unseen: no R */
  const h = mk('clobber');
  Object.assign(h.u, { x: spot.x, y: spot.y, px: spot.x, py: spot.y });
  h.go(.1);
  h.d.shownT = 0;
  h.d.rT = 1;
  h.d.rBy = h.u;
  h.s({k:'r',x:0,y:Y});
  h.go(.1);
  ok('not on somebody he cannot see', !(h.u.cd.r > 0) && M.dist(h.u, h.d) > 2500);
  /* everywhere on the map, from every side: never behind a wall */
  let bad = 0, n = 0;
  const v = mk('clobber');
  v.d.post = null;
  v.w.cheat.map = true;
  for (let x = b.x0 + 200; x < b.x1; x += 370)
    for (let y = b.y0 + 200; y < b.y1; y += 370) {
      const q = v.w.free(x, y);
      if (M.dist(q, { x, y }) > 5) continue;
      Object.assign(v.u, { x: spot.x, y: spot.y, px: spot.x, py: spot.y, cast: null, inv: 0, dash: null, rest: 0, order: null, dead: false, stun: 0 });
      v.u.cd.r = 0;
      v.u.mana = v.u.manaMax;
      Object.assign(v.d, { x: q.x, y: q.y, px: q.x, py: q.y, up: 0, stun: 0, rT: 1, rBy: v.u, dead: false, inv: 0, hp: v.d.max });
      if (M.dist(q, spot) < 300) continue;
      v.s({k:'r',x:q.x,y:q.y});
      v.w.tick();
      n++;
      const gap = M.dist(v.u, v.d), f = v.w.free(v.u.x, v.u.y);
      let clear = gap < 200 && M.dist(f, v.u) < 5;
      for (let i = 0; i <= gap && clear; i += 15) {
        const p = { x: v.d.x + (v.u.x - v.d.x) * i / (gap || 1), y: v.d.y + (v.u.y - v.d.y) * i / (gap || 1) };
        if (M.dist(v.w.free(p.x, p.y), p) > 12) clear = false;
      }
      if (!clear) bad++;
    }
  ok('he always lands right beside them with no wall between', n > 60 && !bad, bad, 'of', n);
}
{t=mk('clobber');const N=t.w.map.nav;let q;for(let a=0;a<6.28&&!q;a+=.2)for(let r=100;r<900&&!q;r+=20){const p={x:-500+Math.cos(a)*r,y:Y+Math.sin(a)*r},f=t.w.free(p.x,p.y);if(M.dist(p,f)>5){const b={x:p.x-Math.cos(a)*150,y:p.y-Math.sin(a)*150};q={a,d:b,u:{x:p.x-Math.cos(a)*480,y:p.y-Math.sin(a)*480}}}}Object.assign(t.d,{x:q.d.x,y:q.d.y,px:q.d.x,py:q.d.y,post:{...q.d}});const z=t.w.free(q.u.x,q.u.y);Object.assign(t.u,{x:z.x,y:z.y,px:z.x,py:z.y,order:null,path:null});t.w.tick();t.s({k:'e',x:t.d.x,y:t.d.y});t.go(.3);t.s({k:'r',x:t.d.x,y:t.d.y});t.go(.6);ok('E into a wall opens R, pressed early too',t.ev.includes('wall')&&t.u.inv>0&&t.d.up>0,t.ev.slice(-4).join())}

t = mk('clobber');
t.u.x = t.u.px = -250;
t.u.st = 2;
t.u.qT = 3;
t.w.tick();
t.s({k:'q',x:0,y:Y});
t.go(.25);
ok('the uppercut opens R', t.d.up > 0 && t.w.state(t.u, 'r').on === true);
const cq = t.u.cd.q;
t.s({k:'r',x:0,y:Y});
const h0 = t.hit();
t.go(.7);
ok(
  'he is on them, they are up, nothing hurts him',
  t.d.up > 0 && t.u.inv > 0 && M.dist(t.u, t.d) < 200 && t.ev.filter(e => e === 'show:flurry').length > 5,
  M.dist(t.u, t.d) | 0
);
t.go(1.3);
ok(
  'the slam ends it and Q keeps its cooldown',
  t.ev.includes('move:slam') &&
    t.d.up <= 0 &&
    t.u.st !== 2 &&
    !t.u.cast &&
    t.u.cd.r > 0 &&
    Math.abs(cq - 2.0 - t.u.cd.q) < .1,
  (t.hit() - h0).toFixed(0),
  t.u.cd.q.toFixed(1)
);
t.go(t.u.cd.q + .1);
t.s({k:'q',x:t.d.x,y:t.d.y});
t.go(.1);
ok(
  'and the next Q powers his punches, no free uppercut',
  (t.u.qbuf > 0 || t.ev.includes('show:glove')) && t.ev.filter(e => e === 'show:upper').length === 1
);
t=mk('clobber');t.u.x=t.u.px=-300;t.d.x=-150;t.d.y=Y+220;t.go(.02);t.s({k:'e',x:-100,y:Y});t.go(.1);t.s({k:'aim',x:t.d.x,y:t.d.y+50});t.go(.5);ok('the slam goes where the cursor went',t.hit()>0&&t.d.y>Y+280,t.d.x|0,t.d.y|0);
t=mk('clobber');t.u.x=t.u.px=-400;t.u.force=10;t.u.forceT=4;t.go(.02);t.s({k:'e',x:0,y:Y});t.go(.5);ok('the combo adds damage and stays',Math.abs(t.hit()-(215+.6*t.u.ad)*1.2*100/(100+t.d.armor))<8&&t.u.force===10,t.hit().toFixed(0));
// Eon
t=mk('eon');t.s({k:'attack',id:t.d.id});t.go(.33);t.s({k:'move',x:-900,y:Y});t.go(.4);ok('ranged attack leaves, then he walks',t.ev.includes('loose')&&t.u.moving&&t.hit()>0,t.hit().toFixed(0));

t = mk('eon');
t.s({ k: 'stop' });
t.s({k:'w',x:0,y:Y});
t.go(.7);
ok('W marks', !!t.d.marks);
t.s({k:'q',x:0,y:Y});
t.go(.1);
const c0 = t.u.cd.w;
t.go(.6);
ok(
  'Q pops the mark and refunds',
  !t.d.marks && t.ev.includes('show:eonpop') && t.u.cd.w < c0 - 1.4,
  t.hit().toFixed(0),
  'attack speed',
  t.w.rate(t.u).toFixed(2)
);

t = mk('eon');
t.s({k:'e',x:-500,y:1000});
t.go(.35);
ok('E blinks over terrain', Math.hypot(t.u.x + 500, t.u.y - Y) > 300, 'to', t.u.x | 0, t.u.y | 0);

t = mk('eon');
t.u.x = -3000;
t.u.y = 1800;
t.go(.05);
t.s({k:'r',x:0,y:Y});
t.go(3.2);
ok('R reaches across the map', t.hit() > 200, t.hit().toFixed(0));

t = mk('eon');
t.go(3);
ok('he does not attack by himself', !t.ev.includes('wind') && t.hit() === 0);

t = mk('eon');
t.s({k:'attack',id:t.d.id});
t.go(.1);
t.s({k:'q',x:-500,y:9999});
t.go(.05);
ok('casting cancels the attack', !!t.u.cast && !t.u.wind);
{
  let both = 0;
  for (let i = 0; i < 90; i++) {
    t.go(1 / 60);
    if (t.u.cast && t.u.wind) both++;
  }
  ok(
    'no attack during a spell, then he attacks again from the start',
    !both && t.ev.filter(e => e === 'wind').length > 1 && t.hit() > 0
  );
}

for (const [off, want] of [[80,1],[104,0]]) {
  t = mk('eon');
  t.d.y = t.d.post.y = Y + off;
  t.s({k:'q',x:500,y:Y});
  t.go(.8);
  ok('Q ' + off + ' to the side ' + (want ? 'hits' : 'misses'), t.hit() > 0 === !!want);
}

t = mk('eon');
t.s({k:'e',x:-300,y:Y});
t.go(1);
ok('E only moves him', t.hit() === 0 && t.u.x > -320);
// Smokey
{
  const far = (x, y = Y) => {
    const t = mk('smokey');
    t.s({ k: 'stop' });
    Object.assign(t.d, {x,px:x,y,py:y,post:{x,y}});
    t.go(.05);
    return t;
  };

  const z = (t, k) => t.w.zones.filter(q => q.k === k).length;

  t = far(0);
  t.s({k:'q',x:0,y:Y});
  t.go(.8);
  ok('the cigarette hits and sets them on fire', t.hit() > 100 && !!t.d.burn, t.hit().toFixed(0));
  const h = t.hit();
  t.go(4.1);
  ok('the burn hurts, then goes out', t.hit() > h && !t.d.burn, (t.hit() - h).toFixed(0));

  t = far(0);
  t.s({k:'w',x:0,y:Y});
  t.go(1);
  ok('oil slows and does not hurt', t.d.slow > 0 && t.hit() === 0 && z(t, 'oil') === 1);
  t.s({k:'q',x:0,y:Y});
  t.go(.7);
  ok('Q lights the oil', z(t, 'flame') === 1 && !z(t, 'oil'));

  t = far(900);
  t.s({k:'w',x:-100,y:Y});
  t.go(1);
  t.s({k:'q',x:600,y:Y});
  t.go(.9);
  ok('Q lights oil it only flies over', z(t, 'flame') === 1);

  t = far(3000);
  t.s({k:'w',x:-500,y:Y});
  t.go(.3);
  t.s({ k: 'w', x: -400, y: Y + 300 });
  t.go(.3);
  const two = t.u.cd.w > 0 && t.u.wN === 0;
  t.s({k:'w',x:-500,y:Y});
  t.go(1);
  ok('W holds two cans', two && z(t, 'oil') === 2, z(t, 'oil'));

  t = far(-150);
  t.s({k:'q',x:-150,y:Y});
  t.go(.05);
  t.s({k:'w',x:-150,y:Y});
  t.go(1);
  ok(
    'oil poured into fire that was there first catches',
    z(t, 'flame') === 1 && !z(t, 'oil'),
    z(t, 'flame') + ' ' + z(t, 'oil')
  );

  t = far(3000);
  t.s({k:'w',x:-200,y:Y});
  t.go(1);
  t.s({k:'q',x:-200,y:Y});
  t.go(.7);
  t.s({ k: 'w', x: -200, y: Y + 260 });
  t.go(1.2);
  ok('oil touching burning oil catches', z(t, 'flame') === 2 && !z(t, 'oil'), z(t, 'flame') + ' ' + z(t, 'oil'));

  t = far(3000);
  {
    t.s({k:'e',x:0,y:Y});
    t.s({k:'move',x:900,y:Y});
    t.go(1);
    const ran = t.u.x + 500;
    const slick = z(t, 'slick');
    ok(
      'E runs faster and leaves a trail of oil',
      ran > 330 * 1.25 && slick >= 8 && !z(t, 'flame'),
      ran.toFixed(0) + ' ' + slick
    );

    t.s({k:'e',x:0,y:Y});
    t.go(.1);
    const lit = z(t, 'flame');
    const cdE = t.u.cd.e;
    t.go(2.4);
    ok(
      'E again lights the oil under him and the fire runs back along the trail',
      lit >= 1 && lit < 4 && z(t, 'flame') >= slick && !z(t, 'slick') && cdE > 5,
      lit + ' ' + z(t, 'flame') + ' ' + cdE.toFixed(1)
    );
  }

  t = far(3000);
  t.s({k:'e',x:0,y:Y});
  t.s({k:'move',x:0,y:Y});
  t.go(3.5);
  const late = t.u.cd.e === 0 && z(t, 'slick') > 0;
  t.s({k:'e',x:0,y:Y});
  t.go(1.5);
  ok('he can still light it after the oil runs out', late && !z(t, 'slick') && z(t, 'flame') > 0 && t.u.cd.e > 5);

  t = far(3000);
  t.s({k:'e',x:0,y:Y});
  t.s({k:'move',x:0,y:Y});
  t.go(6);
  ok('without the lighter it stays oil and the cooldown starts', z(t, 'slick') > 0 && !z(t, 'flame') && t.u.cd.e > 5);

  t = far(-150);
  t.u.free = true;
  t.s({k:'q',x:-150,y:Y});
  t.go(.8);
  const one = t.d.burn && !t.d.burn.hot;
  const d1 = t.d.burn && t.d.burn.dps;
  t.s({k:'w',x:-150,y:Y});
  t.go(1);
  t.s({k:'q',x:-150,y:Y});
  t.go(1);
  ok(
    'two of his fires set a champion in flames, and that burns harder',
    one && t.d.burn && t.d.burn.hot && t.d.burn.dps > d1 * 2,
    d1 && d1.toFixed(0) + ' ' + (t.d.burn && t.d.burn.dps.toFixed(0))
  );

  {
    const h0 = t.hit();
    t.d.x = t.d.px = 3000;
    t.d.post = {x:3000,y:Y};
    t.go(4);
    ok('in flames until the fire goes out', !t.d.burn && t.hit() - h0 > (5 * 20 * 100) / (100 + t.d.mr), (t.hit() - h0).toFixed(0));
  }

  t = far(-150);
  t.u.free = true;
  t.s({k:'q',x:-150,y:Y});
  t.go(.6);
  t.s({k:'q',x:-150,y:Y});
  t.go(.6);
  ok('the same fire twice is not enough', t.d.burn && !t.d.burn.hot);

  t = far(-200);
  t.s({k:'e',x:0,y:Y});
  t.s({k:'move',x:-200,y:Y});
  t.go(1.2);
  t.s({k:'e',x:0,y:Y});
  t.go(1.1);
  ok(
    'the trail fire hurts once each half second',
    t.hit() > 0 && t.hit() < 4 * (16 + .12 * t.u.ad) * 1.6,
    t.hit().toFixed(0)
  );

  t = far(-250);
  ok(
    'old tuned numbers are ignored',
    t.w.set('CHAMPS.smokey.kit.rWay', 3) === undefined && !('CHAMPS.smokey.kit.rWay' in t.w.tuned)
  );
  t.s({k:'r',x:0,y:Y});
  t.go(.7);
  const dry = t.hit() === 0 && t.d.slow > 0 && Math.abs(t.d.slowBy - .6) < 1e-9;
  t.go(4);
  ok('R splashes oil that slows 60%, then burns', dry && t.hit() > 300 && !z(t, 'spill'), t.hit().toFixed(0));

  {
    /* four enemies, same distance, ahead, left, behind, right of him: wet together, lit one after the other */ const t =
      mk('smokey');
    const at = [[300,0],[0,300],[-300,0],[0,-300]];
    const four = at.map(([x, y]) => {
      const d = t.w.hack.dummy(-500 + x, Y + y, 'clobber');
      d.max = d.hp = 90000;
      return d;
    });
    t.go(.05);
    four.forEach((d, i) =>
      Object.assign(d, { x: -500 + at[i][0], y: Y + at[i][1], px: -500 + at[i][0], py: Y + at[i][1] })
    );
    t.d.x = t.d.px = 3000;
    t.d.post = {x:3000,y:Y};
    t.s({k:'r',x:0,y:Y});
    const wet = [];
    const lit = [];
    for (let i = 1; i < 150; i++) {
      four.forEach((d, j) => Object.assign(d, { x: -500 + at[j][0], y: Y + at[j][1] }));
      t.w.tick();
      four.forEach((d, j) => {
        if (!wet[j] && d.slow > 0) wet[j] = i / 60;
        if (!lit[j] && d.burn) lit[j] = i / 60;
      });
    }
    ok(
      'the oil reaches every side at the same time',
      wet.length === 4 && wet.every(v => v === wet[0]) && wet[0] < .4,
      wet.map(v => v.toFixed(2)).join()
    );
    ok(
      'the fire sweeps around once',
      lit.length === 4 && lit[0] >= .75 && lit.every((v, i) => !i || v > lit[i - 1] + .1) && lit[3] < 1.75,
      lit.map(v => v.toFixed(2)).join()
    );

    const s = globalThis.Cast.spill;
    const q = {x:0,y:0,r:430,t:.4,half:.75,fx:1,fy:.95};
    let same = true,
      edge = true;
    for (let a = 0; a < 6.28; a += .1) {
      for (const r of [60, 200, 429]) {
        same = same && Math.abs(s(q, Math.cos(a) * r, Math.sin(a) * r).wet - s(q, r, 0).wet) < 1e-9;
        edge = edge && s(q, Math.cos(a) * r, Math.sin(a) * r).wet >= 0;
      }
    }
    ok(
      'all of it is wet by .4 s and the picture uses the same edge',
      same &&
        edge &&
        Cast.flood(q) === 1 &&
        [.05, .1, .2, .3].every(v => {
          const z = { ...q, t: v };
          const f = Cast.flood(z) * 430;
          return Math.abs(s(z, f, 0).wet) < 1e-6;
        })
    );
  }

  t = far(-250);
  t.s({k:'r',x:0,y:Y});
  t.go(.1);
  const x0 = t.u.x;
  t.s({k:'move',x:400,y:Y});
  t.go(1);
  ok('he can barely walk in R', t.u.x - x0 > 5 && t.u.x - x0 < 80, (t.u.x - x0).toFixed(0));
  t = far(-250);
  t.s({k:'r',x:0,y:Y});
  t.go(.3);
  t.u.stun = 1;
  t.go(.3);
  ok('a stun in the first spin stops R', !z(t, 'spill'));
}

// Snorkel
t = mk('snorkel');
t.s({ k: 'stop' });
t.s({k:'q',x:0,y:2130});
t.go(.5);
ok('Squirt hits, no cooldown yet', t.hit() > 0 && t.u.cd.q === 0 && t.u.qT > 2.5, t.u.qT.toFixed(2));
const q1 = t.hit();
t.go(.6);
t.s({k:'q',x:0,y:2130});
t.go(.5);
ok(
  'second Squirt hits, then the cooldown starts',
  t.hit() > q1 * 1.8 && t.u.cd.q > 3 && !(t.u.qT > 0),
  t.u.cd.q.toFixed(1)
);

t = mk('snorkel');
t.s({ k: 'stop' });
t.s({k:'q',x:0,y:2130});
t.go(.3);
t.s({k:'q',x:0,y:2130});
t.go(.55);
ok('Q waits 1 s between shots', t.u.qT > 0 && t.ev.filter(e => e === 'show:pq2').length === 0);
t.s({k:'q',x:0,y:2130});
t.go(.8);
ok('an early second press still fires', t.ev.filter(e => e === 'show:pqhit').length === 2);
t = mk('snorkel');
t.s({k:'q',x:0,y:2130});
t.go(3.4);
const open = t.u.qT > 0;
t.go(.3);
ok('the second shot is gone after 3.5 s', open && !t.u.qT && t.u.cd.q > 4);

t = mk('snorkel');
t.d.x = t.d.px = -100;
t.d.post.x = -100;
t.go(.05);
t.s({ k: 'stop' });
t.s({k:'w',x:-900,y:2130});
t.go(.25);
ok(
  'the whistle slows all around her, not only ahead',
  t.d.slow > 1.8 && Math.abs(t.d.slowBy - .55) < 1e-9 && t.hit() === 0,
  t.d.slowBy
);
t.go(2.1);
ok('for 2 seconds', !(t.d.slow > 0) && !t.w.zones.length);

t = mk('snorkel');
t.u.x = t.u.px = -540;
t.go(.05);
t.s({ k: 'stop' });
t.s({k:'w',x:0,y:2130});
t.go(.4);
ok('but not at 540 away', !(t.d.slow > 0));

t = mk('snorkel');
t.u.x = t.u.px = -300;
t.go(.05);
const ex = t.u.x;
t.s({ k: 'stop' });
t.s({k:'e',x:0,y:2130});
t.go(.6);
ok(
  'E hits, slows and throws her back',
  ex - t.u.x > 360 && ex - t.u.x < 390 && t.hit() > 0 && t.d.slowBy === .5,
  (ex - t.u.x).toFixed(0)
);

for (const n of [1, 2]) {
  const at = D => {
    const t = mk('snorkel');
    for (const b of t.w.units) if (b.kind === 'building') b.range = 0;
    t.u.x = t.u.px = -3000;
    t.u.y = t.u.py = 1800;
    const a = Math.atan2(330, 3000);
    const q = { x: -3000 + Math.cos(a) * D, y: 1800 + Math.sin(a) * D };
    Object.assign(t.d, { ...q, px: q.x, py: q.y, post: q });
    t.go(.05);
    t.s({ k: 'stop' });
    for (let i = 1; i < n; i++) {
      t.s({k:'r',x:-3000,y:5000});
      t.go(1.3);
    }
    const h = t.hit();
    t.s({ k: 'r', ...q });
    t.go(1.2);
    return t.hit() - h;
  };

  const far = n === 2 ? 1800 : 1310;
  ok('R shot ' + n + ' reaches ' + far + ' and no further', at(far - 10) > 0 && at(far + 150) <= 0);
}

t = mk('snorkel');
t.u.x = -350;
t.s({ k: 'stop' });
t.s({k:'r',x:0,y:2130});
t.go(.4);
const r1 = t.hit();
const s1 = t.d.slowBy;
t.s({k:'r',x:0,y:2130});
t.go(.2);
ok('the first R shot slows', r1 > 0 && s1 === .4, r1.toFixed(0));
t.go(.5);
ok('R waits 1.25 s between shots', t.u.st === 1 && !t.ev.includes('show:pr3c'));
t.go(.2);
t.d.hp = t.d.max * .2;
const h3 = t.d.hp;
t.s({k:'r',x:0,y:2130});
t.go(.9);
ok('the second R shot is the sniper shot, and executes', t.ev.includes('show:pr3') && h3 - t.d.hp > r1 * 2, (h3 - t.d.hp).toFixed(0));
ok('then R is on cooldown', t.u.cd.r > 70 && t.u.st === 0);

t = mk('snorkel');
t.u.x = -350;
t.s({ k: 'stop' });
t.s({k:'r',x:0,y:2130});
t.go(.4);
const near = t.hit();
t = mk('snorkel');
t.u.x = -1250;
t.s({ k: 'stop' });
t.s({k:'r',x:0,y:2130});
t.go(.4);
ok('less damage from further away', t.hit() > 0 && t.hit() < near * .8, near.toFixed(0), t.hit().toFixed(0));
t.go(8);
ok('R ends after 8 seconds', t.u.st === 0 && t.u.cd.r > 70);

t = mk('snorkel');
t.s({ k: 'stop' });
t.s({k:'q',x:0,y:2130});
t.go(.4);
t.u.x = -4000;
t.u.y = 1800;
t.go(2.2);
const saw = t.w.sees(0, t.d);
t.go(.8);
ok('Goggles see a hit champion for 3 seconds', saw && !t.w.sees(0, t.d));

t = mk('snorkel');
t.s({k:'q',x:0,y:2130});
t.go(.3);
t.s({k:'r',x:0,y:2130});
t.go(.3);
t.u.hp = 1;
{
  const v = t.w.join('foe', 1, 'eon');
  v.x = v.px = -200;
  v.y = v.py = 2130;
  t.w.send('foe', {k:'attack',id:t.u.id});
}
t.go(1);
ok('dying starts both cooldowns', t.u.dead && t.u.cd.q > 0 && t.u.cd.r > 0 && !t.u.qT && !t.u.st);

{
  const w = M.World(MAPS.city);
  w.set('CHAMPS.snorkel.kit.wTime', 5);
  w.set('CHAMPS.snorkel.kit.qLen', 400);
  const u = w.join('me', 0, 'snorkel');
  ok(
    'his numbers are live sliders',
    u.def.kit.wTime === 5 && u.def.kit.qLen === 400 && M.World(MAPS.city).num.CHAMPS.snorkel.kit.qLen === 970
  );
}

{
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'eon');
  w.hack.camps();
  w.tick();
  const c = w.camps.find(c => c.type === 'pit');
  const b = w.camps.find(c => c.type === 'ember');
  const one = c.alive[0].type;
  const b1 = b.type;
  for (const q of [c, b]) {
    for (const m of q.alive.slice()) {
      u.x = m.x;
      u.y = m.y;
      for (let i = 0; i < 8; i++) w.tick();
      m.max = m.hp = 1;
      m.armor = 0;
      w.send('me', {k:'attack',id:m.id});
      for (let i = 0; i < 90 && !m.dead; i++) w.tick();
    }
  }
  w.t = 700;
  w.hack.camps();
  w.tick();
  w.tick();
  ok('pit: dragon early, baron later', one === 'dragon' && c.alive[0] && c.alive[0].type === 'baron');
  ok('buff camp takes turns', b1 !== b.type, b1, '->', b.type);
}
// a press just before an ability is ready
t = mk('eon');
t.s({ k: 'stop' });
t.s({k:'q',x:-500,y:9000});
t.go(1);
t.go(t.u.cd.q - .2);
const shots = () => t.ev.filter(e => e === 'spell:q').length;
t.s({k:'q',x:-500,y:9000});
t.go(.1);
const early = shots();
t.go(.4);
ok('an ability pressed .2 s early goes off when it is ready', early === 1 && shots() === 2);
t.s({k:'w',x:-500,y:9000});
t.go(1);
ok('and does not come back after the next one', shots() === 2);
// Clobber's E: the slam follows the cursor for a while after the dash, then it is locked in
t = mk('clobber');
for (const [at, turns] of [[.13, true], [.3, false]]) {
  t.go(1);
  t.u.cd.e = 0;
  t.u.x = -420;
  t.d.x = 900;
  t.go(.05);
  t.s({ k: 'e', x: t.u.x + 600, y: t.u.y });
  t.go(1 / 60);
  while (t.u.dash) t.go(1 / 60);
  t.go(at);
  t.s({ k: 'aim', x: t.u.x, y: t.u.y + 600 });
  t.go(.6);
  ok(turns ? 'haymaker still turns a moment after the dash' : 'haymaker is locked in just before the slam', t.u.fy > .9 === turns, t.u.fy.toFixed(2));
}
