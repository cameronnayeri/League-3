require('./stock/items.js');
const { M, MAPS, ok } = require('./lib.js');

const T = f => {
  const t = performance.now();
  const r = f();
  return [r, (performance.now() - t).toFixed(0) + ' ms'];
};

for(const k in MAPS){if(k==="arena"||k==="duel")continue;const d=M.cleanMap(MAPS[k]),a=M.loadMap(MAPS[k]),b=M.loadMap(d);ok(k+' survives the check',JSON.stringify(a.walls)===JSON.stringify(b.walls)&&JSON.stringify(a.towers)===JSON.stringify(b.towers));
if(k==='lane')continue; // it has no jungle to draw in
const w=M.World(d),c=M.World(d,{client:true,flip:true});const own=d.edits||[]; /* a map's own edits (the Train map has Cameron's) stay under the test's */for(let i=0;i<60*40;i++)w.tick();const u=w.join('me',0,'eon');const raw=w.map.gen.raw,un=w.map.gen.un,sh=p=>{const q=un(p);return[q.x/raw.reach.x,q.y/raw.reach.y]};
// a free spot in the jungle
let s=null;for(let i=0;i<4000&&!s;i++){const p={x:(Math.random()-.5)*5000,y:(Math.random()-.5)*2600};const g=un(p);if(w.nav.walkable(p.x,p.y)&&raw.jungle.filter(q=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],b=q[j];if(a.y>g.y!==b.y>g.y&&g.x<(b.x-a.x)*(g.y-a.y)/(b.y-a.y)+a.x)c=!c}return c}).length%2===1&&raw.clearings.every(q=>Math.hypot(q[0].x-g.x,q[0].y-g.y)>500)&&raw.camps.every(q=>Math.hypot(q.x-g.x,q.y-g.y)>700)&&raw.sym.slice(1).every(v=>Math.hypot(g.x*v[0]-g.x,g.y*v[1]-g.y)>1200))s=p}
u.x=u.px=s.x;u.y=u.py=s.y;const twin=raw.sym.map(g=>{const q=un(s);return w.map.gen.T({x:q.x*g[0],y:q.y*g[1]})});const open0=twin.map(p=>w.nav.walkable(p.x,p.y)); /* on a drawn map a twin can already stand in a building */
let e={kind:'add',on:'wall',line:[sh(s)],w:300};let[r1,t1]=T(()=>w.remap({...w.doc,edits:[...own,e]}));ok(k+' wall appears, mirrored',!r1&&twin.every(p=>!w.nav.walkable(p.x,p.y)),t1,'copies',twin.length);ok('  champion pushed out',w.nav.walkable(u.x,u.y));ok('  minions kept',w.units.some(q=>q.kind==='minion'));
[r1,t1]=T(()=>w.remap({...w.doc,edits:[...own,{...e,one:1}]}));ok('  without mirroring only one',!w.nav.walkable(s.x,s.y)&&twin.slice(1).every((p,i)=>Math.hypot(p.x-s.x,p.y-s.y)<400||!open0[i+1]||w.nav.walkable(p.x,p.y)),t1);
w.remap({...w.doc,edits:[...own,e,{kind:'cut',on:'wall',line:[sh(s)],w:400}]});ok('  erased',w.nav.walkable(s.x,s.y));
const L=w.map.paths[0].pts[1]||w.map.paths[0].pts[0],mid={x:(w.map.paths[0].pts[0].x+L.x)/2,y:(w.map.paths[0].pts[0].y+L.y)/2};w.remap({...w.doc,edits:[{kind:'add',on:'wall',line:[sh(L)],w:200}]});const a1=w.nav.walkable(L.x,L.y);w.remap({...w.doc,edits:[{kind:'add',on:'wall',line:[sh(L)],w:200,free:1}]});if(d.draw)ok('  lanes stay open on a drawn map',a1);else ok('  walls in lanes only when allowed',a1&&!w.nav.walkable(L.x,L.y));
const ids=w.ids();[r1,t1]=T(()=>w.remap({...w.doc,lane:900,seed:99,edits:[]}));ok('  new generator settings',!r1&&w.units.filter(q=>q.kind==='building').length===w.map.towers.length,t1,'ids kept',JSON.stringify(ids)===JSON.stringify(w.ids()));w.remap({...w.doc,towers:3});const[,tc]=T(()=>c.remap(w.doc,w.ids()));ok('  page follows, other side',JSON.stringify(c.ids())===JSON.stringify(w.ids())&&c.units[0].team===1-w.units[0].team,tc);for(let i=0;i<60*70;i++)w.tick();ok('  game keeps running',w.units.some(q=>q.kind==='minion')&&!w.units.some(q=>Number.isNaN(q.x)));{const was=JSON.stringify([w.map.walls,w.map.towers]),r=w.remap({...w.doc,lanes:'x',length:NaN});ok('  a bad map changes nothing',(d.draw?JSON.stringify([w.map.walls,w.map.towers])===was:!!r)&&w.map.towers.length>0);} /* a drawn map has no lanes or length to break: its drawing stays */}
// numbers
{
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'eon');

  for (let i = 0; i < 60 * 20; i++) w.tick();

  const tw = w.units.find(q => q.type === 'tower' && !q.guard);
  w.set('BUILDING.tower.range', 1200);
  w.set('BUILDING.tower.hp', 4800);
  ok('tower range and health change live', tw.range === 1200 && tw.max === 4800 && Math.abs(tw.hp - 4800) < 1);
  w.set('CHAMPS.eon.ms', 500);
  w.set('CHAMPS.eon.range', 900);
  ok('champion changes live', u.ms === 500 && u.range === 900);
  {
    const was = Object.keys(M.CHAMPS).filter(k => !M.CHAMPS[k].dev), all = was.map((k, i) => w.join('p' + i, i % 2, k));
    all[0].items.push('tRing');
    all[1].buffs.rush = 5;
    for (const q of all) w.refresh(q);
    const a = all.map(q => w.speed(q)), m = w.units.find(q => q.kind === 'minion'), mv = m.ms;
    w.set('rules.move', 150);
    ok('one slider speeds up every champion by the same share', all.every((q, i) => Math.abs(w.speed(q) / a[i] - 1.5) < .001) && m.ms === mv);
    w.set('rules.move', 100);
    ok('and back', all.every((q, i) => Math.abs(w.speed(q) - a[i]) < .001));
  }
  w.set('MINION.melee.ad', 100);
  const w2 = M.World(MAPS.city);
  ok('other matches are untouched', w2.num.BUILDING.tower.range === 600 && w2.num.CHAMPS.eon.ms === 330);
  w.set('rules.spell', 9999);
  ok('limits hold', w.num.rules.spell === 500);
  ok('unknown names are ignored', w.set('__proto__.x', 1) === undefined && w.set('rules.nope', 1) === undefined);
  w.setAll({});
  ok('reset', tw.range === 600 && u.ms === 330 && !Object.keys(w.tuned).length);
  let bad = [];
  for (const [id, t] of M.TUNE) {
    const v = w.was(id);
    if (v == null || v < t.min || v > t.max) bad.push(id + '=' + v);
    for (const x of [t.min,t.max]) {
      w.set(id, x);
    }
    w.set(id, null);
    if (w.tuned[id] != null) bad.push('reset ' + id);
  }
  ok('all ' + M.TUNE.size + ' numbers are in range and reset', !bad.length, bad.slice(0, 8).join());
  for (const [id, t] of M.TUNE) w.set(id, Math.random() < .5 ? t.min : t.max);
  w.addBot(1, 'eon');
  w.addBot(0, 'clobber');
  let er = '';
  try {
    for (let i = 0; i < 60 * 120; i++) w.tick();
  } catch (e) {
    er = e.stack;
  }
  ok('extreme numbers do not crash it', !er && !w.units.some(q => Number.isNaN(q.x) || Number.isNaN(q.hp)), er);
}
// the testing arena: no towers, dummies that come back, open to both sides
{
  const w = M.World(M.cleanMap(MAPS.arena));
  const u = w.join('me', 0, 'eon');
  const d = w.addBot(1, 'clobber', {mode:'still',level:6,x:150,y:0,prop:'Training dummy'});
  w.tool(u, { a: 'six' });
  w.opt.waves = false;
  d.x += 200;
  d.hp = 100;

  for (let i = 0; i < 60 * 12; i++) w.tick();

  ok('arena dummy walks back and heals', Math.abs(d.x - 150) < 2 && d.hp === 5000 && u.level === 6);
  w.tool(u, { a: 'nobots' });
  ok('arena dummy stays', w.champs.includes(d));
  const r = w.mapOp({add:{kind:'add',on:'wall',line:[[0,.2],[.2,.2]],w:120}});
  ok('arena can be drawn on', !r.err, r.err || '');
}
