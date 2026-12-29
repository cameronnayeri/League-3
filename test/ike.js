/* Ike's first kit (vKind 1, the second is in ike2.js): W's mark from three basic attacks, the charged Q stab that pops it, E's katana attacks, the R heart rip and the extra gold of his passive */
const{M,MAPS,ok}=require('./lib.js');

const Y=2130,mk=(o={})=>{const w=M.World(MAPS.city);w.set('CHAMPS.ike.kit.vKind',1);const u=w.join('me',0,'ike');w.rules.firstWave=1e9;w.nextWave=1e9;for(const c of w.camps)c.next=1e9;for(let i=1;i<18;i++)w.hack.level(u);for(let i=0;i<40;i++)for(const k of['r','q','w','e'])if(w.canRank(u,k)){w.send('me',{k:'rank',a:k});w.tick()}if(o.style)u.def.kit.eStyle=o.style;u.x=u.px=-500;u.y=u.py=Y;const d=w.hack.dummy(0,Y,'clobber');d.post={x:0,y:Y};d.max=d.hp=90000;u.ev=[];const go=s=>{for(let i=0;i<s*60;i++){w.tick();u.ev.push(...w.events.map(e=>e.k+(e.s?':'+e.s:'')))}};go(.1);return{w,u,d,go,ev:u.ev,s:c=>w.send('me',c),hit:()=>d.max-d.hp}};
const hits=(t,n)=>{t.s({k:'attack',id:t.d.id});for(let i=0;i<n*240&&(t.ev.filter(e=>e==='land'||e==='hit').length,true);i++){t.w.tick();t.u.ev.push(...t.w.events.map(e=>e.k+(e.s?':'+e.s:'')));if(t.d.ike&&t.d.ike.n>=n)break}};

/* the mark */
let t=mk();t.u.x=t.u.px=-180;t.go(.05);hits(t,3);ok('three basic attacks mark the champion',t.d.ike&&t.d.ike.n===3,t.d.ike&&t.d.ike.n);
t.s({k:'stop'});t.go(.1);const before=t.hit();t.s({k:'q',x:0,y:Y});t.go(.3);ok('Q starts charging, not dashing',t.u.ikQ>0&&!t.u.dash);t.s({k:'q',x:0,y:Y});t.go(.6);
ok('letting go of Q stabs the champion and pops the mark',t.ev.includes('show:ikeq')&&t.ev.includes('show:ikepop')&&!t.d.ike&&t.hit()>before,(t.hit()-before)|0);ok('Q cooldown starts on release',t.u.cd.q>0);

/* a longer charge goes further */
const far=s=>{const t=mk();t.d.x=t.d.px=t.d.post.x=2500;t.go(.05);t.s({k:'q',x:0,y:Y});t.go(s);t.s({k:'q',x:0,y:Y});t.go(.8);return t.u.x+500};const a=far(.05),b=far(1);ok('a full charge dashes further than a tap',b>a+120,a|0,b|0);
{const t=mk();t.d.x=t.d.px=t.d.post.x=2500;t.go(.05);t.s({k:'q',x:0,y:Y});t.go(3);ok('a held charge lets go by itself',!(t.u.ikQ>0)&&t.u.cd.q>0)}

/* W: only once he has learned it, and never from behind */
const one=t=>{const h0=t.hit();t.s({k:'attack',id:t.d.id});for(let i=0;i<180&&t.hit()<=h0;i++){t.w.tick();t.u.ev.push(...t.w.events.map(e=>e.k+(e.s?':'+e.s:'')))}t.s({k:'stop'});return{dmg:t.hit()-h0}};
const near=f=>{const t=mk();t.u.x=t.u.px=-250;t.d.fx=f;t.d.fy=0;t.go(3.1);t.d.fx=f;t.d.fy=0;return t};
t=mk();t.u.rank.w=0;t.u.x=t.u.px=-180;t.go(.05);one(t);t.go(.5);one(t);ok('without W learned there are no marks',!t.d.ike&&t.hit()>0);
{const a=near(1),b=near(-1),x=one(a).dmg,y=one(b).dmg;ok('the backstab is gone: a hit from behind is like one from the front',Math.abs(x-y)<1&&!a.ev.some(e=>/ikew/.test(e)),x|0,y|0)}
{const pop=r=>{const t=mk();t.u.rank.w=r;t.u.x=t.u.px=-180;t.go(.05);const q=n=>{t.d.ike=n?{by:t.u,n:3,left:6}:null;t.u.cd.q=0;t.u.x=t.u.px=-180;t.d.x=t.d.px=0;t.go(.05);const h=t.hit();t.s({k:'q',x:0,y:Y});t.go(.1);t.s({k:'q',x:0,y:Y});t.go(.5);return t.hit()-h};return q(1)-q(0)};const a=pop(1),b=pop(5);ok('popping the mark hurts more with each rank of W',a>20&&b>a+50,a|0,b|0)}

/* E: katana attacks, both styles */
t=mk();t.u.x=t.u.px=-320;t.go(.05);t.s({k:'e',x:0,y:Y});t.go(.05);ok('E gives three katana attacks',t.u.ikK===3);ok('the katana reaches further',t.w.reach(t.u)>t.u.def.range+100,t.w.reach(t.u));t.s({k:'attack',id:t.d.id});t.u.x=t.u.px=-320;t.go(.3);t.s({k:'attack',id:t.d.id});t.go(4);ok('the three katana attacks are used up',t.u.ikK===0&&t.ev.filter(e=>e==='show:ikeslash').length===3);{const e=t.ev.filter(e=>/ikeslash|ikemark|ikestab|ikepop/.test(e)).slice(0,6).map(e=>e.slice(8)).join(' ');ok('the E dash and two katana attacks fill the mark, the third pops it',e==='slash slash mark slash pop stab',e)}
t=mk();t.go(.05);const ex=t.u.x;t.s({k:'e',x:0,y:Y});t.go(.4);ok('E dashes',t.u.x-ex>200,(t.u.x-ex)|0);
t=mk();t.u.x=t.u.px=-320;t.go(.05);{const h0=t.hit();t.s({k:'e',x:600,y:Y});t.go(.4);ok('the E dash cuts the enemy it passes',t.ev.includes('show:ikeecut')&&t.hit()>h0,(t.hit()-h0)|0);ok('and adds one hit to the mark',t.d.ike&&t.d.ike.n===1,t.d.ike&&t.d.ike.n);t.d.ike.n=3;t.u.cd.e=0;t.s({k:'e',x:-600,y:Y});t.go(.4);ok('it never pops a full one',t.d.ike&&t.d.ike.n===3&&!t.ev.includes('show:ikepop'))}

/* Q: charging for 1.2 s makes him invisible to enemies, whatever else would show him */
{const t=mk(),T=t.d.team,W=t.w;t.go(1.2);const seen=()=>W.sees(T,t.u);ok('the enemy sees him before the charge',seen());t.s({k:'q',x:0,y:Y});t.go(1.1);ok('and when it is just full',seen());t.go(.2);ok('after 1.2 s of charging Q he is invisible',!seen()&&!W.view(T).units.includes(t.u)&&W.sees(t.u.team,t.u));
t.u.shownT=1;ok('having just attacked does not give him away',!seen());t.u.shownT=0;W.bare[T]=true;ok('nor does the arena with its fog off',!seen());W.bare[T]=false;const b=W.units.find(q=>q.kind==='building'&&q.team===T&&q.range),bx=b.x,by=b.y;b.x=t.u.x+200;b.y=t.u.y;b.tgt=null;t.w.tick();ok('nor does a tower, and it does not shoot',!seen()&&b.tgt!==t.u);b.x=bx;b.y=by;
t.s({k:'q',x:0,y:Y});t.go(.05);ok('letting go shows him',seen())}

/* a full mark: any basic attack pops it too, and that makes him faster for a moment */
{const full=(f,e)=>{const t=near(f);t.d.ike={by:t.u,n:3,left:6};if(e){t.u.ikK=3;t.u.ikKT=6}one(t);return t};const p=t=>t.ev.includes('show:ikepop')&&!t.d.ike;ok('a katana attack pops a full mark',p(full(1,1)));let t=near(1);const slow=t.w.speed(t.u);t=full(1,0);ok('so does a basic attack',p(t));const fast=t.w.speed(t.u);ok('popping it makes him faster',fast>slow+40,slow|0,fast|0);const v=[fast];for(let i=0;i<5;i++){t.go(.5);v.push(t.w.speed(t.u))}ok('it fades out evenly instead of stopping at once',v.every((q,i)=>!i||q<v[i-1]-3&&v[i-1]-q<30)&&v[3]>slow+20,v.map(q=>q|0).join(' '));t.go(.7);ok('and is gone after three seconds',Math.abs(t.w.speed(t.u)-slow)<1,t.w.speed(t.u)|0);t=mk();t.u.x=t.u.px=-180;t.go(.05);hits(t,3);ok('the attack that fills the mark does not pop it',t.d.ike&&t.d.ike.n===3&&!t.ev.includes('show:ikepop'))}

/* Q pops a full mark, but adds nothing to one, however long the charge */
{const q=(s,n,x=-180,y=0)=>{const t=mk();t.u.x=t.u.px=x;t.u.y=t.u.py=Y+y;t.d.fx=-1;t.d.fy=0;if(n)t.d.ike={by:t.u,n,left:6};t.go(.05);t.s({k:'q',x:x+600,y:Y+y});t.go(s);t.s({k:'q',x:x+600,y:Y+y});t.go(.4);return t},n=t=>t.d.ike?t.d.ike.n:0,p=t=>t.ev.includes('show:ikepop');
let t=q(.1);ok('a quick Q hits and adds nothing',t.hit()>0&&n(t)===0,n(t));t=q(1.05,0,-400);ok('a full charge adds nothing either',t.hit()>0&&n(t)===0,n(t));t=q(1.05,2,-400);ok('two hits stay two',t.hit()>0&&n(t)===2&&!p(t),n(t));t=q(.1,3);ok('a full mark is popped and starts over',!t.d.ike&&p(t));
/* no hits on the way: one stab in front of where he lands. A tap dashes 110, then body and blade reach 210 more */
const R=t.d.r,K=t.u.def.kit,reach=110+60+K.qFront+R;t=q(.02,0,-(reach-25));ok('Q hits somebody in front of where he lands',t.hit()>0&&t.u.x<-R-60-20,t.u.x|0);t=q(.02,0,-(reach+40));ok('but not further than the blade reaches',t.hit()===0,t.hit()|0);t=q(.02,0,-220,K.qSide+R+15);ok('nor next to it',t.hit()===0,t.hit()|0);
t=q(1.05,3,-150);ok('a dash right through somebody hurts nobody and pops nothing',t.hit()===0&&t.d.ike&&t.u.x>R,t.hit()|0,t.u.x|0);t=q(1.05,3,-400);ok('it is one stab',t.ev.filter(e=>e==='show:ikeqstab').length===1&&t.ev.filter(e=>e==='show:ikeqhit').length===1&&p(t))}

/* a bot charges Q as far as it can without landing behind them */
{const w=M.World(MAPS.city);w.set('CHAMPS.ike.kit.vKind',1);w.rules.firstWave=1e9;w.nextWave=1e9;w.opt.towers=false;for(const c of w.camps)c.next=1e9;const f=[],n=[];for(let r=0;r<12;r++){for(const c of w.champs.slice())w.leave(c);const b=w.addBot(0,'ike',{x:-120,y:Y,level:9}),e=w.join('p'+r,1,'eon');e.max=e.hp=90000;b.max=b.hp=90000;for(let i=0;i<60*14;i++){e.x=e.px=r%2?Math.sin(i/70)*420:0;e.y=e.py=Y;if(i%40===0)e.ike=null;const was=e.ike?e.ike.n:0,full=was>=3;w.tick();for(const v of w.events)if(v.s==='ikeqgo')f.push(v.f);if(w.events.some(v=>v.s==='ikeqhit')&&!full)n.push(1)}}
ok('a bot uses Q, and does not always wait for the full charge',f.length>8&&f.some(v=>v<1),f.length,f.map(v=>v.toFixed(1)).join(' '));ok('and hits with most of them',n.length>f.length/2,n.length,f.length)}

/* the Level 18 button */
{const w=M.World(MAPS.city);w.set('CHAMPS.ike.kit.vKind',1);const u=w.join('me',0,'ike');w.tool(u,{k:'pt',a:'level',n:18});const u2=w.swap(u,'smokey',0);ok('and stays so with another champion',u2.rank.q===5&&u2.rank.r===3&&u2.pts===0);ok('Level 18 maxes every ability',u.level===18&&u.pts===0&&u.rank.q===5&&u.rank.w===5&&u.rank.e===5&&u.rank.r===3,JSON.stringify(u.rank))}

/* R: a blink behind a champion in range, kills them below 15% */
t=mk();t.u.x=t.u.px=-250;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.5);ok('R blinks behind a champion in range and hits them',t.ev.includes('show:ikeblink')&&t.ev.includes('show:ikerhit')&&t.u.x>100&&t.hit()>0&&!t.d.dead&&t.u.cd.r>0,t.u.x|0,t.hit()|0);
/* the blink: there at once, facing them, and the hit a moment later */
t=mk();t.u.x=t.u.px=-250;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(1/60);ok('R puts him behind them at once, facing them',t.u.x>100&&t.u.fx<-.9&&!t.u.dash&&!t.hit(),t.u.x|0,t.u.fx);t.go(.3);ok('and the hit follows',t.ev.filter(e=>e==='show:ikerhit').length===1&&t.hit()>0);
t=mk();t.u.x=t.u.px=-250;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(1/60);t.u.stun=1;t.go(.5);ok('a stun right after the blink takes the hit away',!t.ev.includes('show:ikerhit')&&t.hit()===0);
for(const[dx,dy,off]of[[1,0,0],[-1,0,0],[0,-1,0],[1,0,100],[-1,0,100],[1,0,-100]]){t=mk();t.u.x=t.u.px=-250;t.d.post=null;t.d.dummy=false;t.go(.05);t.w.send(t.d.pid,{k:'move',x:dx*1500,y:Y+dy*900});t.go(.1);t.s({k:'r',x:t.d.x+off,y:t.d.y});t.go(.5);ok('R lands on somebody who walks '+[dx,dy,off],(Math.abs(t.d.x)>20||Math.abs(t.d.y-Y)>20)&&t.ev.includes('show:ikerhit'),t.d.x|0,t.d.y-Y|0)}
t=mk();t.u.x=t.u.px=-250;t.d.hp=t.d.max*.14;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.5);ok('R kills a champion below 15%, and the kill is his',t.ev.includes('show:ikerip')&&t.d.dead&&t.u.score.kills===1);
ok('a kill makes R ready again for a moment',t.u.cd.r===0&&t.u.ikRw>0);t.go(7);ok('then the rest of its cooldown comes back',t.u.cd.r>0,t.u.cd.r);
/* the cursor picks the side he lands on */
t=near(-1);t.u.cd.e=9;t.s({k:'r',x:0,y:Y+90});t.go(.5);ok('R lands on the side the cursor is on',t.u.y>Y+60&&Math.abs(t.u.x)<40,t.u.x|0,(t.u.y-Y)|0);

/* R heals him and pops a full mark, which can bring them below the line. It adds no hits */
{const r=(n,hp,x=-250)=>{const t=mk();t.u.x=t.u.px=x;t.u.hp=300;if(hp)t.d.hp=t.d.max*hp;if(n)t.d.ike={by:t.u,n,left:6};t.go(.05);t.h=t.u.hp;t.g=t.d.hp;t.s({k:'r',x:0,y:Y});t.go(.5);return t};
let a=r(0);ok('R heals him a bit',a.u.hp-a.h>100&&a.u.hp-a.h<300&&a.ev.includes('show:ikewheal'),(a.u.hp-a.h)|0);ok('and adds no hit',!a.d.ike);let b=r(3);ok('R pops a full mark',b.ev.includes('show:ikepop')&&!b.d.ike&&b.g-b.d.hp>a.g-a.d.hp+50,(a.g-a.d.hp)|0,(b.g-b.d.hp)|0);b=r(2);ok('but not one of two hits',b.d.ike&&b.d.ike.n===2&&!b.ev.includes('show:ikepop'));b=r(3,.1505);ok('a pop that brings them below the line makes it a kill',b.d.dead&&b.ev.includes('show:ikerip'));b=r(0,0,-480);ok('R reaches further than before',b.hit()>0&&b.u.x>-200,b.u.x|0)}

t=mk();t.u.x=t.u.px=-900;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.2);ok('R out of range does nothing',t.ev.includes('no:Out of range')&&!(t.u.cd.r>0));

/* an Ike who is gone takes his marks along, another Ike's stay */
for(const [how,go] of [['leaves',t=>t.w.leave(t.u)],['becomes somebody else',t=>t.w.swap(t.u,'smokey',0)],['is removed with the other bots',(t)=>{t.u.bot=true;t.w.tool(t.d,{k:'pt',a:'nobots'})}]]){
  const t=mk(),o=t.w.addBot(0,'ike',{x:-1500,y:Y,mode:'still'}),v=t.w.hack.dummy(300,Y,'eon');t.d.bot=v.bot=false;
  t.d.ike={by:t.u,n:3,left:6};v.ike={by:o,n:2,left:6};go(t);
  ok('an Ike who '+how+' takes his marks along',!t.w.champs.includes(t.u)&&!t.d.ike);
  if(t.w.champs.includes(o))ok('and the marks of another Ike stay',v.ike);
}

/* his passive: a random amount on top of every minion he last hits, and more for a champion */
{const pays=(key,champ)=>{const w=M.World(MAPS.city);w.set('CHAMPS.ike.kit.vKind',1);const u=w.join('me',0,key);w.rules.firstWave=.1;w.nextWave=.1;w.rules.trickle=0;w.rules.gold.keep=0;u.x=u.px=-500;u.y=u.py=Y;w.tick();
  if(champ){const d=w.hack.dummy(-300,Y,'clobber');d.hp=1;const g=u.gold;w.send('me',{k:'attack',id:d.id});for(let i=0;i<300&&!d.dead;i++)w.tick();return d.dead?u.gold-g:-1}
  for(let i=0;i<60*20&&!w.units.some(q=>q.kind==='minion'&&q.team===1);i++)w.tick();const out=[];
  for(let n=0;n<40;n++){let m=w.units.find(q=>q.kind==='minion'&&q.team===1&&!q.dead);for(let i=0;i<60*40&&!m;i++){w.tick();m=w.units.find(q=>q.kind==='minion'&&q.team===1&&!q.dead)}if(!m)break;const g=u.gold;m.hp=1;u.hp=u.max;w.coins.length=0;m.x=m.px=u.x+120;m.y=m.py=u.y;u.atk=0;w.send('me',{k:'attack',id:m.id});for(let i=0;i<120&&!m.dead;i++)w.tick();if(m.dead&&u.score.minions>out.length)out.push(u.gold-g-m.k.gold)}
  return out};
const a=pays('ike').map(v=>Math.round(v)),b=pays('eon').map(v=>Math.round(v)),K=M.CHAMPS.ike.kit;ok('every minion he kills pays '+K.pMin+' to '+K.pMax+' more gold',a.length>10&&a.every(v=>v>=K.pMin&&v<=K.pMax),a.join(' '));ok('a random amount',new Set(a).size>3);ok('and nobody else gets that',b.length>5&&b.every(v=>v===0),b.join(' '));
const c=pays('ike',1),d=pays('eon',1);ok('a champion kill pays him more',c-d===K.pKill,c,d)}
