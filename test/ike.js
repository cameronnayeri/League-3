/* Ike: the mark from three basic attacks, the charged Q stab that pops it, the W charm on those facing him, E's katana attacks and the R bike */
const{M,MAPS,ok}=require('./lib.js');

const Y=2130,mk=(o={})=>{const w=M.World(MAPS.city),u=w.join('me',0,'ike');w.rules.firstWave=1e9;w.nextWave=1e9;for(const c of w.camps)c.next=1e9;for(let i=1;i<18;i++)w.hack.level(u);for(let i=0;i<40;i++)for(const k of['r','q','w','e'])if(w.canRank(u,k)){w.send('me',{k:'rank',a:k});w.tick()}if(o.style)u.def.kit.eStyle=o.style;u.x=u.px=-500;u.y=u.py=Y;const d=w.hack.dummy(0,Y,'clobber');d.post={x:0,y:Y};d.max=d.hp=90000;u.ev=[];const go=s=>{for(let i=0;i<s*60;i++){w.tick();u.ev.push(...w.events.map(e=>e.k+(e.s?':'+e.s:'')))}};go(.1);return{w,u,d,go,ev:u.ev,s:c=>w.send('me',c),hit:()=>d.max-d.hp}};
const hits=(t,n)=>{t.s({k:'attack',id:t.d.id});for(let i=0;i<n*240&&(t.ev.filter(e=>e==='land'||e==='hit').length,true);i++){t.w.tick();t.u.ev.push(...t.w.events.map(e=>e.k+(e.s?':'+e.s:'')));if(t.d.ike&&t.d.ike.n>=n)break}};

/* the mark */
let t=mk();t.u.x=t.u.px=-180;t.go(.05);hits(t,3);ok('three basic attacks mark the champion',t.d.ike&&t.d.ike.n===3,t.d.ike&&t.d.ike.n);
t.s({k:'stop'});t.go(.1);const before=t.hit();t.s({k:'q',x:0,y:Y});t.go(.3);ok('Q starts charging, not dashing',t.u.ikQ>0&&!t.u.dash);t.s({k:'q',x:0,y:Y});t.go(.6);
ok('letting go of Q stabs the champion and pops the mark',t.ev.includes('show:ikeq')&&t.ev.includes('show:ikepop')&&!t.d.ike&&t.hit()>before,(t.hit()-before)|0);ok('Q cooldown starts on release',t.u.cd.q>0);

/* a longer charge goes further */
const far=s=>{const t=mk();t.d.x=t.d.px=t.d.post.x=2500;t.go(.05);t.s({k:'q',x:0,y:Y});t.go(s);t.s({k:'q',x:0,y:Y});t.go(.8);return t.u.x+500};const a=far(.05),b=far(1);ok('a full charge dashes further than a tap',b>a+120,a|0,b|0);
{const t=mk();t.d.x=t.d.px=t.d.post.x=2500;t.go(.05);t.s({k:'q',x:0,y:Y});t.go(3);ok('a held charge lets go by itself',!(t.u.ikQ>0)&&t.u.cd.q>0)}

/* W: only those facing him */
t=mk();t.u.x=t.u.px=-250;t.d.fx=-1;t.d.fy=0;t.go(.05);t.d.fx=-1;t.d.fy=0;t.s({k:'w',x:0,y:Y});t.go(.45);ok('W charms a champion facing him',!!t.d.charm,t.d.charm&&t.d.charm.left.toFixed(2));const x0=t.d.x;t.go(.4);ok('a charmed champion walks toward him',t.d.x<x0-10,(x0-t.d.x)|0);
t=mk();t.u.x=t.u.px=-250;t.go(.05);t.d.fx=1;t.d.fy=0;t.s({k:'w',x:0,y:Y});t.go(.05);t.d.fx=1;t.d.fy=0;t.go(.4);ok('but not one facing away',!t.d.charm);

/* E: katana attacks, both styles */
t=mk();t.u.x=t.u.px=-320;t.go(.05);const v0=M.speed?0:0;t.s({k:'e',x:0,y:Y});t.go(.05);ok('E style 1 gives speed and three katana attacks',t.u.ikFastT>0&&t.u.ikK===3);ok('the katana reaches further',t.w.reach(t.u)>t.u.def.range+100,t.w.reach(t.u));t.s({k:'attack',id:t.d.id});t.go(4);ok('the three katana attacks are used up',t.u.ikK===0&&t.ev.filter(e=>e==='show:ikeslash').length===3);ok('the first three katana attacks mark the champion',t.d.ike&&t.d.ike.n===3,t.d.ike&&t.d.ike.n);
t=mk({style:2});t.go(.05);const ex=t.u.x;t.s({k:'e',x:0,y:Y});t.go(.4);ok('E style 2 dashes',t.u.x-ex>200,(t.u.x-ex)|0);t.u.def.kit.eStyle=1;

/* R: the ride ends on the champion, the bike explodes there */
t=mk();t.u.x=t.u.px=-900;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.3);ok('R gets him on the bike',t.u.ikB>0);t.go(2);ok('riding into a champion blows the bike up and knocks them up',t.ev.includes('show:ikeboom')&&t.hit()>0&&!(t.u.ikB>0),t.hit()|0);
t=mk();t.d.x=t.d.px=t.d.post.x=2500;t.u.x=t.u.px=-900;t.go(.05);t.s({k:'r',x:0,y:Y+600});t.go(.6);const y0=t.u.y;t.s({k:'aim',x:0,y:Y-600});t.go(1);ok('the bike turns toward the cursor, at most so fast',t.u.ikB>0&&t.u.fy<0,t.u.fy.toFixed(2));t.s({k:'r',x:0,y:Y});t.go(.1);ok('R again bails off and the bike rolls on alone',!(t.u.ikB>0)&&t.w.shots.some(s=>s.k==='ikebike'));t.go(1);ok('then it explodes',t.ev.includes('show:ikeboom'));
