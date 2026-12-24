/* Ike: the mark from three basic attacks, the charged Q stab that pops it, the W backstab marker, E's katana attacks and the R heart rip */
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

/* W: a marker on their back after 3 s near them, used by a hit from behind */
const one=t=>{const h0=t.hit(),hp0=t.u.hp;t.s({k:'attack',id:t.d.id});for(let i=0;i<180&&t.hit()<=h0;i++){t.w.tick();t.u.ev.push(...t.w.events.map(e=>e.k+(e.s?':'+e.s:'')))}t.s({k:'stop'});return{dmg:t.hit()-h0,heal:t.u.hp-hp0}};
const near=f=>{const t=mk();t.u.x=t.u.px=-250;t.d.fx=f;t.d.fy=0;t.go(3.1);t.d.fx=f;t.d.fy=0;return t};
t=near(1);ok('the backstab marker appears after 3 s near an enemy',t.d.ikW&&t.d.ikW.f===1&&t.ev.includes('show:ikewmark'));t.u.hp=t.u.max-400;const bs=one(t);ok('a basic attack from behind uses it and heals him',t.ev.includes('show:ikewstab')&&t.d.ikW&&t.d.ikW.f<1&&bs.heal>20,bs.heal|0);t.go(.3);const plain=one(t);ok('it deals more than a plain hit',bs.dmg>plain.dmg+20,bs.dmg|0,plain.dmg|0);
t=near(-1);ok('a hit from the front does not use it',one(t).dmg>0&&!t.ev.includes('show:ikewstab')&&t.d.ikW&&t.d.ikW.f===1);
t=near(1);t.u.x=t.u.px=-1600;t.go(1.2);ok('walking away resets it',!t.d.ikW);
t=near(-1);t.go(.05);t.s({k:'q',x:600,y:Y});t.go(1.05);t.s({k:'q',x:600,y:Y});t.go(.6);ok('Q dashes through them and, landing behind, uses the marker',t.u.x>t.d.x&&t.ev.includes('show:ikeqhit')&&t.ev.includes('show:ikewstab'),(t.u.x-t.d.x)|0);

/* E: katana attacks, both styles */
t=mk();t.u.x=t.u.px=-320;t.go(.05);t.s({k:'e',x:0,y:Y});t.go(.05);ok('E gives three katana attacks',t.u.ikK===3);ok('the katana reaches further',t.w.reach(t.u)>t.u.def.range+100,t.w.reach(t.u));t.s({k:'attack',id:t.d.id});t.u.x=t.u.px=-320;t.go(.3);t.s({k:'attack',id:t.d.id});t.go(4);ok('the three katana attacks are used up',t.u.ikK===0&&t.ev.filter(e=>e==='show:ikeslash').length===3);ok('the first three katana attacks mark the champion',t.d.ike&&t.d.ike.n===3,t.d.ike&&t.d.ike.n);
t=mk();t.go(.05);const ex=t.u.x;t.s({k:'e',x:0,y:Y});t.go(.4);ok('E dashes',t.u.x-ex>200,(t.u.x-ex)|0);
t=mk();t.u.x=t.u.px=-320;t.go(.05);{const h0=t.hit();t.s({k:'e',x:600,y:Y});t.go(.4);ok('the E dash cuts the enemy it passes',t.ev.includes('show:ikeecut')&&t.hit()>h0,(t.hit()-h0)|0)}

/* Q: charging for .8 s makes him invisible to enemies, whatever else would show him */
{const t=mk(),T=t.d.team,W=t.w;t.go(1.2);const seen=()=>W.sees(T,t.u);ok('the enemy sees him before the charge',seen());t.s({k:'q',x:0,y:Y});t.go(.7);ok('and early in it',seen());t.go(.2);ok('after .8 s of charging Q he is invisible',!seen()&&!W.view(T).units.includes(t.u)&&W.sees(t.u.team,t.u));
t.u.shownT=1;ok('having just attacked does not give him away',!seen());t.u.shownT=0;W.bare[T]=true;ok('nor does the arena with its fog off',!seen());W.bare[T]=false;const b=W.units.find(q=>q.kind==='building'&&q.team===T&&q.range),bx=b.x,by=b.y;b.x=t.u.x+200;b.y=t.u.y;b.tgt=null;t.w.tick();ok('nor does a tower, and it does not shoot',!seen()&&b.tgt!==t.u);b.x=bx;b.y=by;
t.s({k:'q',x:0,y:Y});t.go(.05);ok('letting go shows him',seen())}

/* a full mark: his Q or any backstab pops it, a katana attack alone does not */
{const full=(f,e)=>{const t=near(f);t.d.ike={by:t.u,n:3,left:6};if(e){t.u.ikK=3;t.u.ikKT=6}one(t);return t};let t=full(-1,1);ok('a katana attack from the front leaves a full mark',!t.ev.includes('show:ikepop')&&t.d.ike);t=full(1,1);ok('a katana attack that backstabs pops it',t.ev.includes('show:ikepop')&&!t.d.ike);t=full(1,0);ok('so does a backstab with a basic attack',t.ev.includes('show:ikepop'));t=full(-1,0);ok('a basic attack from the front does not',!t.ev.includes('show:ikepop'))}

/* Q adds to the mark by its charge, and the Q that fills it does not pop it */
{const q=(s,n)=>{const t=mk();t.u.x=t.u.px=-180;t.d.fx=-1;t.d.fy=0;if(n)t.d.ike={by:t.u,n,left:6};t.go(.05);t.s({k:'q',x:0,y:Y});t.go(s);t.s({k:'q',x:0,y:Y});t.go(.4);return t},n=t=>t.d.ike?t.d.ike.n:0,p=t=>t.ev.includes('show:ikepop');
let t=q(.1);ok('a quick Q adds one hit',n(t)===1,n(t));t=q(.6);ok('from half charge it adds two',n(t)===2,n(t));t=q(1.05);ok('a full charge adds all three, and does not pop them',n(t)===3&&!p(t)&&t.ev.includes('show:ikemark'),n(t));t=q(.1,2);ok('a quick Q can be the third hit',n(t)===3&&!p(t),n(t));t=q(1.05,1);ok('never more than three',n(t)===3&&!p(t),n(t));t=q(.1,3);ok('a full mark is popped and starts over',!t.d.ike&&p(t));
t=near(-1);t.s({k:'q',x:600,y:Y});t.go(1.05);t.s({k:'q',x:600,y:Y});t.go(.6);ok('a full charge that lands behind with a backstab pops it',p(t)&&t.ev.includes('show:ikewstab')&&!t.d.ike)}

/* a bot always charges Q to the full */
{const w=M.World(MAPS.city);w.rules.firstWave=1e9;w.nextWave=1e9;w.opt.towers=false;for(const c of w.camps)c.next=1e9;const f=[],n=[];for(let r=0;r<12;r++){for(const c of w.champs.slice())w.leave(c);const b=w.addBot(0,'ike',{x:-120,y:Y,level:9}),e=w.join('p'+r,1,'eon');e.max=e.hp=90000;b.max=b.hp=90000;for(let i=0;i<60*14;i++){e.x=e.px=r%2?Math.sin(i/70)*420:0;e.y=e.py=Y;if(i%40===0)e.ike=null;const was=e.ike?e.ike.n:0,full=was>=3;w.tick();for(const v of w.events)if(v.s==='ikeqgo')f.push(v.f);if(w.events.some(v=>v.s==='ikeqhit')&&!full)n.push(1)}}
ok('a bot lets go of Q only at full charge',f.length>8&&f.every(v=>v===1),f.length,Math.min(...f));ok('and hits with most of them',n.length>f.length/3,n.length,f.length)}

/* the Level 18 button */
{const w=M.World(MAPS.city),u=w.join('me',0,'ike');w.tool(u,{k:'pt',a:'level',n:18});const u2=w.swap(u,'smokey',0);ok('and stays so with another champion',u2.rank.q===5&&u2.rank.r===3&&u2.pts===0);ok('Level 18 maxes every ability',u.level===18&&u.pts===0&&u.rank.q===5&&u.rank.w===5&&u.rank.e===5&&u.rank.r===3,JSON.stringify(u.rank))}

/* R: a short dash to a champion in range, kills them below 15% */
t=mk();t.u.x=t.u.px=-250;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.5);ok('R dashes to a champion in range and hits them',t.ev.includes('show:ikerdash')&&t.ev.includes('show:ikerhit')&&t.u.x>-180&&t.hit()>0&&!t.d.dead&&t.u.cd.r>0,t.u.x|0,t.hit()|0);
t=mk();t.u.x=t.u.px=-250;t.d.hp=t.d.max*.14;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.5);ok('R kills a champion below 15%, and the kill is his',t.ev.includes('show:ikerip')&&t.d.dead&&t.u.score.kills===1);
ok('a kill makes R ready again for a moment',t.u.cd.r===0&&t.u.ikRw>0);t.go(7);ok('then the rest of its cooldown comes back',t.u.cd.r>0,t.u.cd.r);
/* the cursor picks the side he lands on, and behind them a ready backstab goes off first */
t=near(-1);t.u.cd.e=9;t.s({k:'r',x:0,y:Y+90});t.go(.5);ok('R lands on the side the cursor is on',t.u.y>Y+60&&Math.abs(t.u.x)<40,t.u.x|0,(t.u.y-Y)|0);
t=near(-1);t.u.cd.e=9;t.s({k:'r',x:90,y:Y});t.go(.5);{const i=t.ev.indexOf('show:ikewstab');ok('R from behind uses the backstab, then hits',t.u.x>60&&i>=0&&i<t.ev.indexOf('show:ikerhit'),t.u.x|0)}ok('the backstab leaves E 1.8 s',t.u.cd.e<=1.8&&t.u.cd.e>1,t.u.cd.e);
t=near(-1);t.u.cd.e=9;t.s({k:'r',x:-90,y:Y});t.go(.5);ok('R from the front does not',!t.ev.includes('show:ikewstab')&&t.u.cd.e>8&&t.u.x<-60);
t=near(-1);t.d.max=2000;t.d.hp=2000*.15+40;t.d.hurtT=0;t.s({k:'r',x:90,y:Y});t.go(.5);ok('the backstab counts toward the kill',t.d.dead&&t.ev.includes('show:ikewstab')&&t.ev.includes('show:ikerip')&&t.u.score.kills===1);
t=near(1);t.u.cd.e=1;one(t);ok('a shorter E cooldown is left alone',t.u.cd.e<1);

t=mk();t.u.x=t.u.px=-900;t.go(.05);t.s({k:'r',x:0,y:Y});t.go(.2);ok('R out of range does nothing',t.ev.includes('no:Out of range')&&!(t.u.cd.r>0));

/* an Ike who is gone takes his marks along, another Ike's stay */
for(const [how,go] of [['leaves',t=>t.w.leave(t.u)],['becomes somebody else',t=>t.w.swap(t.u,'smokey',0)],['is removed with the other bots',(t)=>{t.u.bot=true;t.w.tool(t.d,{k:'pt',a:'nobots'})}]]){
  const t=mk(),o=t.w.addBot(0,'ike',{x:-1500,y:Y,mode:'still'}),v=t.w.hack.dummy(300,Y,'eon');t.d.bot=v.bot=false;
  t.d.ike={by:t.u,n:3,left:6};t.d.ikW={by:t.u,n:3,away:0,f:1};v.ike={by:o,n:2,left:6};v.ikW={by:o,n:1,away:0,f:.5};go(t);
  ok('an Ike who '+how+' takes his marks along',!t.w.champs.includes(t.u)&&!t.d.ike&&!t.d.ikW);
  if(t.w.champs.includes(o))ok('and the marks of another Ike stay',v.ike&&v.ikW);
}
