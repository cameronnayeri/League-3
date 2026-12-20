globalThis.ClipperLib=require('../public/clipper.js');const mm=require('../public/mapgen.js');globalThis.makeMap=mm;globalThis.editMap=mm.editMap;const M=require('../public/engine.js'),MAPS=require('../public/maps.js');

const ok=(n,v,...x)=>console.log(v?'ok  ':'FAIL',n,...x);
const mk=(key,lvl=18)=>{const w=M.World(MAPS.city),u=w.join('me',0,key);w.rules.firstWave=1e9;w.nextWave=1e9;for(const c of w.camps)c.next=1e9;for(let i=1;i<lvl;i++)w.hack.level(u);for(let i=0;i<40;i++)for(const k of['r','q','w','e'])if(w.canRank(u,k)){w.send('me',{k:'rank',a:k});w.tick()}u.x=u.px=-500;u.y=u.py=2130;const d=w.hack.dummy(0,2130,'clobber');d.post={x:0,y:2130};d.max=d.hp=90000;u.ev=[];const go=s=>{for(let i=0;i<s*60;i++){w.tick();u.ev.push(...w.events.map(e=>e.k+(e.s?':'+e.s:'')))}};go(.1);return{w,u,d,go,ev:u.ev,s:c=>w.send('me',c),hit:()=>d.max-d.hp}};
{const a=M.World(MAPS.city);console.log('city: camps',a.map.camps.map(c=>c.type+(c.side!=null?c.side:'')).join(' '),'| towers per team',a.map.towers.length/2,'| brush patches',new Set(a.map.nav.bush).size-1,'| lanes',a.map.paths.length)}
const Y=2130;let t;
// Clobber
t=mk('clobber');t.u.x=t.u.px=-200;t.go(.05);t.s({k:'q',x:0,y:Y});t.go(.35);t.s({k:'q',x:0,y:Y});t.go(.35);ok('Q waits for the next punch',t.u.qT>0&&!(t.u.cd.q>0));t.s({k:'q',x:0,y:Y});t.go(.3);ok('jab, hook, uppercut',['show:jab','show:hook','show:slap'].every(k=>t.ev.includes(k))&&t.d.up>0&&t.u.cd.q>0,t.hit().toFixed(0));ok('combo counts',t.u.force>=3,t.u.force);
t.go(.6);t.d.x=0;t.u.x=-420;t.go(.05);const ux=t.u.x;const x0=t.d.x,f0=t.u.force;t.s({k:'e',x:t.d.x,y:Y});t.go(1.2);ok('haymaker dashes, then spends the combo and pushes',t.u.x-ux>150&&t.d.x-x0>180&&t.u.force<f0,(t.d.x-x0).toFixed(0));
t=mk('clobber');t.u.x=t.u.px=-300;t.go(.05);t.s({k:'w',x:0,y:Y});t.go(.3);const hp=t.u.hp;t.w.units.find(q=>q===t.d).mode='';t.d.order={k:'attack',t:t.u};t.d.dummy=false;t.go(.5);ok('bob and weave dodges a punch',t.ev.includes('show:counter')&&t.u.hp>=hp&&t.u.force===10);
t=mk('clobber');t.s({k:'q',x:-500,y:Y});t.d.x=t.u.x+60;t.d.y=Y+230;t.go(.2);ok('the jab misses anyone beside him',t.hit()===0);
t=mk('clobber');t.s({k:'w',x:-900,y:Y});t.go(.45);ok('W can be pressed again',t.w.again(t.u,'w')>0&&!(t.u.cd.w>0));const wx=t.u.x;t.s({k:'w',x:-1500,y:Y});t.go(.4);ok('second step, then the cooldown',wx-t.u.x>200&&t.u.cd.w>5);
t=mk('clobber');t.s({k:'w',x:-900,y:Y});t.go(3.4);ok('one step only also starts it',t.u.cd.w>5);
t=mk('clobber');t.u.x=t.u.px=-200;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.3);t.d.knock={dx:1,dy:0,left:500};t.go(1);ok('the ring lands where he points, and the ropes throw them back',t.ev.includes('show:twang')&&Math.hypot(t.d.x,t.d.y-Y)<470,(t.d.x).toFixed(0));ok('combo stays full in the ring',t.u.force===10);t.go(6);ok('the ring goes away',!t.w.zones.length);
// Eon
t=mk('eon');t.s({k:'attack',id:t.d.id});t.go(.2);t.s({k:'move',x:-900,y:Y});t.go(.4);ok('ranged attack leaves, then he walks',t.ev.includes('loose')&&t.u.moving&&t.hit()>0,t.hit().toFixed(0));
t=mk('eon');t.s({k:'stop'});t.s({k:'w',x:0,y:Y});t.go(.7);ok('W marks',!!t.d.marks);t.s({k:'q',x:0,y:Y});t.go(.1);const c0=t.u.cd.w;t.go(.6);ok('Q pops the mark and refunds',!t.d.marks&&t.ev.includes('show:eonpop')&&t.u.cd.w<c0-1.4,t.hit().toFixed(0),'attack speed',t.w.rate(t.u).toFixed(2));
t=mk('eon');t.s({k:'e',x:-500,y:1000});t.go(.35);ok('E blinks over terrain',Math.hypot(t.u.x+500,t.u.y-Y)>300,'to',t.u.x|0,t.u.y|0);
t=mk('eon');t.u.x=-3000;t.u.y=1800;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(3.2);ok('R reaches across the map',t.hit()>200,t.hit().toFixed(0));

{const w=M.World(MAPS.city),u=w.join('me',0,'eon');w.hack.camps();w.tick();const c=w.camps.find(c=>c.type==='pit'),b=w.camps.find(c=>c.type==='ember');const one=c.alive[0].type,b1=b.type;for(const q of[c,b])for(const m of q.alive.slice()){u.x=m.x;u.y=m.y;for(let i=0;i<8;i++)w.tick();m.max=m.hp=1;m.armor=0;w.send('me',{k:'attack',id:m.id});for(let i=0;i<90&&!m.dead;i++)w.tick()}w.t=700;w.hack.camps();w.tick();w.tick();ok('pit: dragon early, baron later',one==='dragon'&&c.alive[0]&&c.alive[0].type==='baron');ok('buff camp takes turns',b1!==b.type,b1,'->',b.type)}
