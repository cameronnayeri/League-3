// Buildings placed by hand: copies through the symmetry, footprints block, no new map when only buildings change, cleanMap checks them
globalThis.ClipperLib=require('../public/clipper.js');const mm=require('../public/mapgen.js');globalThis.makeMap=mm;globalThis.editMap=mm.editMap;globalThis.placeBuildings=mm.placeBuildings;const Moba=require('../public/engine.js'),MAPS=require('../public/maps.js');
let bad = 0; const said = require('./lib.js').ok, ok = (c, s) => { if (!said(s, c)) bad++; };
const bld=[{k:'store',u:-.5,v:.05,w:420,l:300,h:230,s:1,a:-90},{k:'house',u:.3,v:.1,w:300,l:260,h:170,s:1.5,a:30,one:1}];
const d=Moba.cleanMap({...MAPS.city,bld,off:['12,-40','12,-40','bad key']}),w=Moba.World(d),M=w.map,raw=M.gen.raw;
ok(d.off.length===1,'off keeps one clean key');
ok(M.bld.length===3,'two copies of the first and one of the second, got '+M.bld.length);
ok(M.bld.filter(b=>b.i===0).length===2&&M.bld.filter(b=>b.i===1).length===1,'copies point to their entry');
const h=M.bld.find(b=>b.i===1);ok(Math.abs(h.w-450)<.01&&Math.abs(h.l-390)<.01&&Math.abs(h.h-255)<.01,'size multiplies w, l and h');
ok(Math.abs(h.f-30*Math.PI/180)<1e-6,'facing is a in game coordinates, got '+h.f);
const s0=M.bld.find(b=>b.i===0&&b.g[0]===1),s1=M.bld.find(b=>b.i===0&&b.g[0]===-1);ok(Math.abs(s0.x+s1.x)<1e-6&&Math.abs(s0.y+s1.y)<1e-6&&!s0.mir&&!s1.mir,'rotated copy sits across the middle');
ok(Math.abs(Math.sin(s0.f)+1)<1e-6&&Math.abs(Math.sin(s1.f)-1)<1e-6,'rotated copy faces the other way');
const w0=Moba.World(Moba.cleanMap(MAPS.city));for(const b of M.bld){ok(w0.nav.walkable(b.x,b.y),'open ground before the building');ok(!w.nav.walkable(b.x,b.y),'the middle of a building is solid');ok(!w.nav.walkable(b.x+Math.cos(b.f)*b.l*.35,b.y+Math.sin(b.f)*b.l*.35),'inside the front is solid')}
ok(M.off.length===1&&M.gen.walls!==undefined,'off and plain walls are on the map');
// only buildings change: the generated map is kept
const before=w.map.gen.raw;let e=w.mapOp({set:{bld:[...d.bld,{k:'cafe',u:0,v:.6,w:300,l:250,h:230,s:1,a:-90}]}});ok(!e.err,'set bld works: '+e.err);
ok(w.map.gen.raw===before,'the generated map is reused when only buildings change');ok(w.map.bld.length===5,'a new building and its copy, got '+w.map.bld.length);ok(e.what==='changed the buildings','note says buildings');
e=w.mapOp({undo:1});ok(!e.err&&w.map.bld.length===3,'undo takes it away');e=w.mapOp({redo:1});ok(!e.err&&w.map.bld.length===5,'redo brings it back');
e=w.mapOp({set:{off:['1,2']}});ok(!e.err&&w.map.gen.raw===before&&w.map.off[0]==='1,2','off alone keeps the map');
// cleanMap checks every number
const c=Moba.cleanMap({...MAPS.city,bld:[{k:'tower',u:0,v:0},{k:'cafe',u:NaN,v:0},{k:'mech',u:.12345,v:-.5,w:5,l:9999,h:-3,s:10,a:450,one:'yes'},{k:'house',u:0,v:0}],off:'x'});
ok(c.bld.length===2,'unknown kinds and bad middles are dropped, got '+c.bld.length);const q=c.bld[0];
ok(q.u===.123&&q.w===80&&q.l===1600&&q.h===60&&q.s===3&&q.a===90&&q.one===1,'numbers are clamped: '+JSON.stringify(q));
ok(c.bld[1].w===300&&c.bld[1].s===1&&c.bld[1].a===-90&&!c.bld[1].one,'missing numbers get defaults: '+JSON.stringify(c.bld[1]));ok(Array.isArray(c.off)&&!c.off.length,'off must be a list');
ok(Moba.cleanMap({...MAPS.city,bld:Array.from({length:300},()=>({k:'cafe',u:0,v:0}))}).bld.length===200,'at most 200 buildings');
// the arena takes buildings too
const a=Moba.World(Moba.cleanMap(MAPS.arena));e=a.mapOp({set:{bld:[{k:'mech',u:.1,v:.1,w:300,l:300,h:200,s:1,a:0}]}});ok(!e.err&&a.map.bld.length===1&&!a.nav.walkable(a.map.bld[0].x,a.map.bld[0].y),'a building in the arena blocks');
console.log(bad?bad+' building checks failed':'buildings ok');process.exit(bad?1:0);
