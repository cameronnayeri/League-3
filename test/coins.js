globalThis.ClipperLib=require('../public/clipper.js');const mm=require('../public/mapgen.js');globalThis.makeMap=mm;globalThis.editMap=mm.editMap;const M=require('../public/engine.js'),MAPS=require('../public/maps.js');
let bad=0;const ok=(n,v,...x)=>{if(!v)bad=1;console.log(v?'ok  ':'FAIL',n,...x)},Y=2130;
const mk=()=>{const w=M.World(MAPS.city),u=w.join('me',0,'eon');w.nextWave=1e9;w.set('rules.trickle',0);for(const c of w.camps)c.next=1e9;Object.assign(u,{x:-500,px:-500,y:Y,py:Y});w.tick();return{w,u}};
const hurt=(w,u,t)=>{t.hp=1;t.armor=0;w.shots.push({k:'t',by:u,team:0,x:t.x,y:t.y,f:t,v:9999,n:999,pure:true})},body=(w,u)=>{const m=w.unit({kind:'minion',type:'melee',k:M.MINION.melee,team:1,x:u.x+150,y:u.y,r:40,max:1,ad:0,range:60,as:1,ms:0,lane:0,pts:[{x:0,y:Y},{x:1,y:Y}],i:1,side:0,think:9e9,aggro:0,skip:0,miss:0});hurt(w,u,m)};
/* gold for a kill is all yours at once */
for(const how of['stands by','is dead','is far away']){const{w,u}=mk(),d=w.hack.dummy(-300,Y,'clobber');w.tick();if(how==='is dead')u.dead=true,u.respawn=9;if(how==='is far away')u.x=u.px=-4000;const g=u.gold,s=u.streak=3;let loot=[],other=0;hurt(w,u,d);for(let i=0;i<90;i++){w.tick();for(const e of w.events){if(e.k==='loot')loot.push(e);if(['toss','catch','miss'].includes(e.k))other++}}ok('a kill pays 300 when the killer '+how,u.gold-g===300&&loot.length===1&&loot[0].g===300&&loot[0].u===u&&!w.coins.length&&!other&&u.streak===s&&!u.score.caught&&!u.score.missed,u.gold-g)}
/* a minion you last hit pays you at once */
{const{w,u}=mk(),g=u.gold;let loot=[],other=0;body(w,u);for(let i=0;i<90;i++){w.tick();for(const e of w.events){if(e.k==='loot')loot.push(e);if(['toss','catch','miss'].includes(e.k))other++}}ok('a last hit pays 21 at once, no coin',Math.abs(u.gold-g-21)<.01&&loot.length===1&&loot[0].m&&!other&&!w.coins.length,u.gold-g)}
/* minions that die near you, killed by someone else, throw you a coin */
const ally=w=>{const a=w.join('ally',0,'eon');Object.assign(a,{x:-6000,px:-6000,y:Y,py:Y});return a},mob=(w,u,by,dx=150)=>{const m=w.unit({kind:'minion',type:'melee',k:M.MINION.melee,team:1,x:u.x+dx,y:u.y,r:40,max:1,ad:0,range:60,as:1,ms:0,lane:0,pts:[{x:0,y:Y},{x:1,y:Y}],i:1,side:0,think:9e9,aggro:0,skip:0,miss:0});hurt(w,by,m);return m};
for(const[d,want]of[[1200,1],[1400,0]]){const{w,u}=mk(),a=ally(w);w.tick();let toss=0;mob(w,u,a,d);for(let i=0;i<20;i++){w.tick();for(const e of w.events)if(e.k==='toss'&&e.c.own===u)toss++}ok(`a minion ${d} away ${want?'throws':'does not throw'} a coin`,toss===want,toss)}
/* six at once all land together, in one circle */
{const{w,u}=mk(),a=ally(w);w.tick();const g=u.gold;for(let i=0;i<6;i++)mob(w,u,a,150+i*10);let lands=[],spots=new Set();for(let i=0;i<40;i++){w.tick();for(const e of w.events)if(e.k==='toss')spots.add(Math.round(e.c.x)+','+Math.round(e.c.y))}
const c=w.coins.find(q=>!q.ride);Object.assign(u,{x:c.x,px:c.x,y:c.y,py:c.y,order:null,path:null});for(let i=0;i<120;i++){w.tick();for(const e of w.events)if(e.k==='catch'||e.k==='miss')lands.push(e)}
ok('six minions at once land on one spot as one catch',spots.size===1&&lands.length===1&&lands[0].k==='catch'&&Math.abs(u.gold-g-6*21)<.01,spots.size,lands.length,(u.gold-g).toFixed(1))}
/* with joining off they stagger */
{const{w,u}=mk(),a=ally(w);w.set('rules.gold.join',0);w.tick();for(let i=0;i<3;i++)mob(w,u,a,150);w.tick();w.tick();const L=w.coins.filter(q=>q.own===u).map(q=>q.fly-q.t).sort((x,y)=>x-y);ok('with joining off, three land one after another',L.length===3&&L[1]-L[0]>.7&&L[2]-L[1]>.7,L.map(x=>x.toFixed(2)).join(' '))}
process.exitCode=bad;
