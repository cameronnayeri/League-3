/* every sound is built here from noise, strings and metal, baked once, then replayed */
const Snd=(()=>{const SR=44100,rnd=(a,b)=>a+Math.random()*(b-a);let ac=null,bus=null,wet=null,vol=50,ear={x:0,y:0};const BK={},heard={};
const env=(c,o,t,a,d,g)=>{const e=c.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(g*.006,t+a+d*.93);e.gain.linearRampToValueAtTime(0,t+a+d);e.connect(o);return e};
const hiss=(c,o,{t=0,a=.001,d=.1,f=1000,to=f,q=1,g=1,type='bandpass'})=>{if(!c.nz){c.nz=c.createBuffer(1,SR*2,SR);const x=c.nz.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
 const s=c.createBufferSource(),b=c.createBiquadFilter();s.buffer=c.nz;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+a+d);s.connect(b).connect(env(c,o,t,a,d,g));s.start(t,Math.random()*1.5);s.stop(t+a+d)};
const osc=(c,o,{t=0,a=.001,d=.1,f=200,to=f,g=1,type='sine',bend=d,vib=0,vr=6})=>{const s=c.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(to,t+a+bend);if(vib){const l=c.createOscillator(),m=c.createGain();l.frequency.value=vr;m.gain.value=vib;l.connect(m).connect(s.frequency);l.start(t);l.stop(t+a+d)}s.connect(env(c,o,t,a,d,g));s.start(t);s.stop(t+a+d)};
const metal=(c,o,{t=0,f=2000,d=.4,g=1,p=[1,1.47,2.09,2.56,3.39,4.2]})=>p.forEach((k,i)=>osc(c,o,{t,f:f*k*rnd(.997,1.003),d:d/(1+i*.45),g:g/(1+i*.8)}));
const thud=(c,o,{t=0,f=150,d=.12,g=1})=>{osc(c,o,{t,f,to:f*.35,d,g});hiss(c,o,{t,f:f*3,to:f*1.2,q:.6,d:d*.5,g:g*.8,type:'lowpass'})};

const coin=(c,o,t,f,g0=1)=>{hiss(c,o,{t,f:7000,type:'highpass',q:.6,d:.012,g:.35*g0});metal(c,o,{t,f,d:.22,g:.42*g0,p:[1,1.51,2.32,3.1]});osc(c,o,{t,f:f*.5,d:.09,g:.22*g0,type:'triangle'})};
const boom=(c,o,f,d,v=1)=>{thud(c,o,{f:f*v,d,g:1.6});hiss(c,o,{f:2200*v,to:160,q:.5,d:d*.8,g:1.2,type:'lowpass'});for(let i=0;i<8;i++)hiss(c,o,{t:.06+i*.045,f:rnd(400,1900),q:4,d:.035,g:.4*(1-i/10)})};
const low=(c,o,f)=>{const b=c.createBiquadFilter();b.type='lowpass';b.frequency.value=f;b.connect(o);return b};
const snap=(c,o,v,g=1)=>{ /* the crossbow: trigger click, string slap, wood knock, then the bolt leaving */
 hiss(c,o,{f:6500,type:'highpass',q:.5,d:.005,g:.45*g});hiss(c,o,{t:.002,f:1500*v,to:900,q:2.2,d:.035,g:1.2*g});
 osc(c,o,{t:.002,f:310*v,to:120*v,d:.075,g:.55*g,type:'triangle'});osc(c,o,{t:.002,f:622*v,to:300*v,d:.04,g:.25*g,type:'triangle'});
 hiss(c,o,{t:.006,a:.01,f:4200*v,to:1300,q:1.1,d:.17,g:1.05*g})};
/* name: [seconds, versions, loudness, reverb, recipe] */
const S={
 coin:[.75,4,.5,.16,(c,o)=>{thud(c,o,{f:190,d:.09,g:.75});coin(c,o,.004,1480);coin(c,o,.058,1976,.95);for(let i=0;i<4;i++)coin(c,o,.11+i*.037+rnd(0,.014),rnd(2100,3300),.28-.05*i)}],
 toss:[.3,3,.14,.1,(c,o,v)=>hiss(c,o,{a:.05,f:700*v,to:2300*v,q:1.4,d:.12,g:1})],
 miss:[.3,2,.2,.06,(c,o,v)=>{thud(c,o,{f:120*v,d:.1});hiss(c,o,{f:900*v,to:350,q:1.4,d:.08,g:.8})}],
 blade:[.2,4,.3,.06,(c,o,v)=>{hiss(c,o,{a:.02,f:1500*v,to:4300*v,q:1.5,d:.09,g:1});hiss(c,o,{t:.02,f:5200*v,q:5,d:.08,g:.35})}],
 cut:[.2,4,.42,.06,(c,o,v)=>{hiss(c,o,{f:2900*v,to:900,q:1.2,d:.07,g:1.2});thud(c,o,{f:180*v,d:.09});hiss(c,o,{t:.01,f:4300*v,q:6,d:.06,g:.5})}],
 mace:[.25,3,.3,.06,(c,o,v)=>hiss(c,o,{a:.07,f:380*v,to:1300*v,q:1.1,d:.12,g:1})],
 smash:[.3,4,.5,.08,(c,o,v)=>{thud(c,o,{f:130*v,d:.17,g:1.4});hiss(c,o,{f:1300*v,to:380,q:.8,d:.09,g:1.1});metal(c,o,{f:520*v,d:.12,g:.14})}],
 lunge:[.4,2,.42,.12,(c,o,v)=>{hiss(c,o,{a:.04,f:500*v,to:3200*v,q:1,d:.17,g:1.1});hiss(c,o,{t:.08,f:5000,q:5,d:.14,g:.5})}],
 guard:[.5,1,.36,.2,(c,o)=>{metal(c,o,{f:430,d:.3,g:.3});hiss(c,o,{a:.03,f:900,to:2400,q:2,d:.25,g:.9})}],
 spin:[.5,2,.5,.12,(c,o,v)=>{for(const t of[0,.09,.18])hiss(c,o,{t,a:.03,f:900*v,to:3800*v,q:1.4,d:.1,g:1-t*2});thud(c,o,{t:.05,f:150,d:.14,g:.8})}],
 knife:[.3,2,.36,.1,(c,o,v)=>{hiss(c,o,{f:5200*v,to:1600,q:1.4,d:.15,g:1});osc(c,o,{f:900*v,to:300,d:.08,g:.3,type:'triangle'})}],
 tagged:[.4,1,.36,.2,(c,o)=>{thud(c,o,{f:170,d:.08});hiss(c,o,{f:3600,q:6,d:.12,g:1});osc(c,o,{t:.05,f:520,to:780,d:.15,g:.25,type:'triangle'})}],
 leap:[.5,2,.4,.15,(c,o,v)=>{hiss(c,o,{a:.12,f:330*v,to:1800*v,q:1,d:.22,g:1});osc(c,o,{a:.04,f:90,to:190,d:.2,g:.5})}],
 crash:[1,2,.75,.25,(c,o,v)=>boom(c,o,95,.5,v)], thump:[.5,3,.45,.14,(c,o,v)=>boom(c,o,120,.22,v)],
 fire:[.8,2,.5,.2,(c,o,v)=>{hiss(c,o,{a:.05,f:420*v,to:1500,q:.6,d:.5,g:1.2});thud(c,o,{f:100,d:.25,g:.9})}],
 hammer:[.5,3,.6,.12,(c,o,v)=>{hiss(c,o,{a:.05,f:300*v,to:1200,q:1,d:.1,g:.7});thud(c,o,{t:.06,f:110*v,d:.25,g:1.6});hiss(c,o,{t:.06,f:1500,to:260,q:.7,d:.18,g:1.1});metal(c,o,{t:.06,f:390*v,d:.2,g:.16})}],
 brace:[.7,1,.42,.25,(c,o)=>{thud(c,o,{f:140,d:.12});metal(c,o,{t:.01,f:310,d:.45,g:.3});hiss(c,o,{a:.15,f:500,to:1700,q:2,d:.3,g:.6})}],
 charge:[.7,1,.5,.12,(c,o)=>{for(let i=0;i<5;i++)thud(c,o,{t:i*.085,f:130-i*4,d:.07,g:.8+i*.1});hiss(c,o,{a:.15,f:260,to:900,q:.8,d:.35,g:.8})}],
 wall:[1.1,2,.75,.3,(c,o,v)=>boom(c,o,105,.4,v)],
 blink:[.8,2,.5,.3,(c,o,v)=>{hiss(c,o,{f:4500,type:'highpass',q:.6,d:.04,g:.9});hiss(c,o,{a:.004,f:7000*v,to:700,q:1,d:.26,g:1.1});osc(c,o,{f:130,to:46,d:.25,g:.9});for(let i=0;i<8;i++)hiss(c,o,{t:.05+i*.04,f:rnd(4000,8000),q:8,d:.03,g:.4})}],
 rush:[1,1,.38,.35,(c,o)=>{hiss(c,o,{a:.3,f:280,to:2200,q:1.6,d:.55,g:1});for(const f of[293,440])osc(c,o,{a:.2,f:f*.75,to:f,bend:.3,d:.6,g:.2})}],
 hurt:[.24,3,.42,.06,(c,o,v)=>{thud(c,o,{f:165*v,d:.14,g:1.3});hiss(c,o,{f:950*v,to:420,q:1,d:.07,g:1})}],
 tower:[.6,3,.5,.25,(c,o,v)=>{osc(c,o,{f:680*v,to:120,d:.24,g:.6,type:'sawtooth'});hiss(c,o,{f:3000*v,to:400,q:.9,d:.3,g:1});thud(c,o,{f:120,d:.16,g:.9})}],
 warn:[.35,1,.34,.1,(c,o)=>{for(const t of[0,.12])osc(c,o,{t,f:620,to:560,d:.1,g:.8,type:'square'})}],
 fall:[2.2,1,.85,.45,(c,o)=>{boom(c,o,70,1.2);for(let i=0;i<22;i++)hiss(c,o,{t:.15+i*.06+rnd(0,.04),f:rnd(400,2000),q:4,d:.05,g:.8*(1-i/26)})}],
 level:[1,1,.34,.4,(c,o)=>{for(const[t,f]of[[0,392],[.09,494],[.18,587],[.27,784]]){osc(c,o,{t,a:.006,f,d:.4,g:.4,type:'triangle'});hiss(c,o,{t,f:f*6,q:5,d:.06,g:.2})}}],
 buy:[.5,2,.3,.1,(c,o)=>{thud(c,o,{f:200,d:.07,g:.8});coin(c,o,.03,1300,.7);hiss(c,o,{f:900,q:1,d:.06,g:.7})}],
 no:[.16,1,.14,0,(c,o)=>{osc(c,o,{f:210,d:.05,g:.7,type:'triangle'});osc(c,o,{t:.06,f:165,d:.08,g:.7,type:'triangle'})}],
 slip:[.16,2,.24,.03,(c,o,v)=>{hiss(c,o,{f:800*v,to:380,q:2,d:.045,g:1});hiss(c,o,{t:.05,f:500,to:260,q:2,d:.06,g:.8})}],
 recall:[6,1,.16,.4,(c,o)=>{for(const f of[220,330,440])osc(c,o,{a:4,f,to:f*1.5,bend:5.6,d:1.8,g:.3,vib:3});hiss(c,o,{a:5,f:500,to:3400,q:3,d:.8,g:.6})}],
 home:[1,1,.42,.4,(c,o)=>{hiss(c,o,{f:5000,to:500,q:1,d:.5,g:1});osc(c,o,{f:880,to:440,d:.4,g:.4,type:'triangle'})}],
 growl:[.8,2,.4,.2,(c,o,v)=>{osc(c,o,{a:.05,f:92*v,to:58,d:.5,g:.9,type:'sawtooth',vib:16,vr:24});hiss(c,o,{a:.05,f:500,to:260,q:1,d:.45,g:.8})}],
 roar:[1.8,1,.6,.4,(c,o)=>{for(const f of[55,82,83.5])osc(c,o,{a:.1,f:f*1.5,to:f,d:1.3,g:.6,type:'sawtooth',vib:9,vr:19});hiss(c,o,{a:.1,f:900,to:280,q:.8,d:1.2,g:1})}],
 buff:[1.2,1,.42,.4,(c,o)=>{for(const[t,f]of[[0,196],[.1,294],[.2,440]])osc(c,o,{t,a:.03,f,d:.7,g:.35,type:'triangle'});hiss(c,o,{a:.2,f:700,to:3600,q:1.5,d:.5,g:.7})}],
 die:[2,1,.6,.5,(c,o)=>{thud(c,o,{f:75,d:.9,g:1.6});for(const f of[147,175,220])osc(c,o,{a:.05,f,to:f*.5,d:1.5,g:.25,type:'triangle'});hiss(c,o,{a:.05,f:1500,to:110,q:.8,d:1.2,g:.7})}],
 win:[3,1,.6,.5,(c,o)=>{for(const[t,f]of[[0,262],[.2,330],[.4,392],[.6,523],[.6,392],[.6,659]]){osc(c,o,{t,a:.02,f,d:1.6,g:.3,type:'triangle'});osc(c,o,{t,a:.02,f:f*1.004,d:1.4,g:.12,type:'sawtooth'})}thud(c,o,{t:.6,f:85,d:.8,g:1})}],
/* from the kiting trainer */
 v_draw:[.12,2,.09,.05,(c,o,v)=>{for(let i=0;i<3;i++)hiss(c,o,{t:i*.022,f:2400*v+i*350,q:5,d:.012,g:.7})}],
 v_fire:[.28,4,.5,.12,(c,o,v)=>snap(c,o,v)],
 v_fireq:[.5,3,.68,.2,(c,o,v)=>{snap(c,o,v*.86,1.1);osc(c,o,{f:180*v,to:52,d:.2,g:.9});hiss(c,o,{t:.01,a:.01,f:2600,to:420,q:.9,d:.28,g:.8});metal(c,o,{t:.004,f:1250*v,d:.28,g:.14})}],
 v_hit:[.16,4,.36,.08,(c,o,v)=>{thud(c,o,{f:185*v,d:.085});hiss(c,o,{f:2500*v,to:1300,q:1.3,d:.045,g:1.1});hiss(c,o,{t:.006,f:900,to:450,q:1,d:.08,g:.9})}],
 v_hitq:[.3,3,.5,.15,(c,o,v)=>{thud(c,o,{f:150*v,d:.17,g:1.2});hiss(c,o,{f:1800*v,to:600,q:1,d:.07,g:.8});metal(c,o,{f:900*v,d:.16,g:.16})}],
 v_s1:[.12,3,.1,.06,(c,o,v)=>{hiss(c,o,{f:2500*v,q:7,d:.04,g:1});hiss(c,o,{f:900*v,to:500,q:1.5,d:.03,g:.5})}],
 v_s2:[.14,3,.14,.08,(c,o,v)=>{hiss(c,o,{f:3100*v,q:7,d:.05,g:1});hiss(c,o,{f:1000*v,to:500,q:1.5,d:.04,g:.6})}],
 v_s3:[.42,4,.5,.16,(c,o,v)=>{ /* a steel scrape that snaps shut on a short punch: noise with a metal edge, no bell tone */
  hiss(c,o,{a:.012,f:2300*v,to:4600*v,q:2.6,d:.075,g:1.25});hiss(c,o,{a:.012,f:3500*v,to:6400*v,q:5,d:.06,g:.6});
  hiss(c,o,{t:.05,f:1900*v,to:850,q:1.3,d:.1,g:1.35});hiss(c,o,{t:.05,f:5200*v,q:3,d:.1,g:.45});thud(c,o,{t:.05,f:165*v,d:.11,g:.5});
  for(const[f,g]of[[1130,.07],[1790,.05],[2610,.035]])osc(c,o,{t:.052,f:f*v,to:f*v*.94,d:.11,g})}],
 v_roll:[.5,3,.42,.15,(c,o,v)=>{ /* cloak sweep, two flaps of cloth */
  hiss(c,o,{a:.07,f:420*v,to:1900*v,q:.9,d:.17,g:1});hiss(c,o,{t:.14,a:.05,f:1700*v,to:380,q:.9,d:.2,g:.8});for(const t of[.03,.11,.2])hiss(c,o,{t:t+rnd(0,.015),a:.004,f:900*v,to:300,q:.8,d:.045,g:.55,type:'lowpass'});osc(c,o,{f:120,to:70,a:.02,d:.14,g:.35})}],
 v_land:[.14,3,.2,.06,(c,o,v)=>{thud(c,o,{f:120*v,d:.07});hiss(c,o,{f:2600*v,to:1200,q:.8,d:.05,g:.35})}],
 v_hide:[1,2,.42,.5,(c,o,v)=>{hiss(c,o,{a:.05,f:3000,to:260,q:1.4,d:.6,g:.8});osc(c,o,{a:.04,f:220*v,to:104,d:.7,g:.5,vib:7,vr:9});osc(c,o,{a:.05,f:331*v,to:155,d:.6,g:.3,vib:9,vr:7});metal(c,o,{t:.03,f:1480,d:.5,g:.09})}],
 v_show:[.5,2,.22,.4,(c,o,v)=>{hiss(c,o,{a:.16,f:350,to:3200,q:1.5,d:.1,g:.8});osc(c,o,{a:.15,f:140*v,to:300*v,d:.12,g:.4})}],
 v_econ:[.75,2,.72,.25,(c,o,v)=>{ /* much bigger bow, low kick and a long tearing flight */
  hiss(c,o,{f:1100*v,to:500,q:1.4,d:.06,g:1.6});osc(c,o,{f:210*v,to:42,d:.36,g:1.3});osc(c,o,{f:420*v,to:85,d:.12,g:.5,type:'sawtooth'});hiss(c,o,{t:.02,a:.02,f:2900,to:300,q:.7,d:.48,g:1});metal(c,o,{f:620*v,d:.3,g:.14})}],
 v_ehit:[.4,2,.6,.2,(c,o,v)=>{thud(c,o,{f:130*v,d:.26,g:1.3});hiss(c,o,{f:1400,to:400,q:.8,d:.13,g:1});metal(c,o,{f:480*v,d:.22,g:.2})}],
 v_ult:[2.4,1,.75,.55,(c,o)=>{ /* impact under a dark swell */
  const l=low(c,o,1500);thud(c,o,{f:80,d:.8,g:1.5});hiss(c,o,{a:.22,f:240,to:2400,q:.8,d:.5,g:.6});for(const[f,g]of[[73.4,.6],[110,.5],[146.8,.45],[174.6,.35],[220,.25]]){osc(c,l,{a:.12,f:f*.995,d:1.9,g:g*.5,type:'sawtooth'});osc(c,l,{a:.16,f:f*1.006,d:1.8,g:g*.5,type:'sawtooth'})}
  for(const f of[587,698,880])osc(c,o,{t:.1,a:.3,f,d:1.4,g:.1,vib:5,vr:5.5});metal(c,o,{t:.02,f:740,d:1.4,g:.22})}],
 ezaa:[.3,4,.42,.14,(c,o,v)=>{hiss(c,o,{f:3800*v,to:1500,q:1.2,d:.09,g:.9});osc(c,o,{f:920*v,to:330,d:.11,g:.55,type:'triangle'});osc(c,o,{f:1840*v,to:760,d:.06,g:.22});hiss(c,o,{t:.02,a:.01,f:2400*v,to:900,q:1,d:.12,g:.5})}],
 ezhit:[.18,4,.32,.1,(c,o,v)=>{thud(c,o,{f:200*v,d:.07,g:.7});hiss(c,o,{f:3000*v,to:1300,q:1.4,d:.06,g:1});osc(c,o,{f:1300*v,to:520,d:.06,g:.25,type:'triangle'})}],
 ezq:[.5,3,.55,.2,(c,o,v)=>{ /* a hard magic crack with a falling tail */
  hiss(c,o,{f:5200*v,to:1500,q:.9,d:.11,g:1.2});osc(c,o,{f:1500*v,to:240,d:.17,g:.7,type:'sawtooth'});osc(c,o,{f:1510*v,to:250,d:.15,g:.4,type:'triangle'});osc(c,o,{f:170,to:60,d:.14,g:.8});hiss(c,o,{t:.03,a:.015,f:2800*v,to:600,q:1,d:.28,g:.65})}],
 ezqhit:[.35,3,.5,.18,(c,o,v)=>{thud(c,o,{f:160*v,d:.14});hiss(c,o,{f:2600*v,to:700,q:1,d:.11,g:1.1});osc(c,o,{f:980*v,to:300,d:.12,g:.35,type:'triangle'});for(let i=0;i<4;i++)hiss(c,o,{t:.04+i*.03,f:rnd(3000,6000),q:6,d:.025,g:.35})}],
 ezw:[.6,2,.42,.25,(c,o,v)=>{hiss(c,o,{a:.03,f:900*v,to:2600,q:2.2,d:.32,g:1});osc(c,o,{a:.02,f:430*v,to:720,d:.3,g:.35,vib:18,vr:17});osc(c,o,{f:140,to:70,d:.12,g:.5})}],
 ezwhit:[.35,2,.3,.25,(c,o,v)=>{hiss(c,o,{f:1800*v,to:3600,q:4,d:.16,g:1});osc(c,o,{f:560*v,to:840,d:.16,g:.4,type:'triangle'})}],
 ezpop:[.7,2,.6,.3,(c,o,v)=>{thud(c,o,{f:135*v,d:.2,g:1.1});hiss(c,o,{f:4200*v,to:700,q:.9,d:.24,g:1.2});osc(c,o,{f:1250*v,to:210,d:.22,g:.45,type:'sawtooth'});for(let i=0;i<7;i++)hiss(c,o,{t:.05+i*.035,f:rnd(2500,6500),q:6,d:.03,g:.4*(1-i/9)})}],
 eze:[.35,1,.34,.25,(c,o)=>{hiss(c,o,{a:.2,f:500,to:4200,q:2,d:.06,g:1});osc(c,o,{a:.2,f:240,to:980,d:.05,g:.4})}],
 ezblink:[.6,2,.55,.3,(c,o,v)=>{hiss(c,o,{f:6000*v,to:800,q:.9,d:.2,g:1.2});osc(c,o,{f:1200*v,to:170,d:.17,g:.6,type:'triangle'});thud(c,o,{f:120,d:.17,g:.9});hiss(c,o,{t:.06,a:.01,f:3400,to:1100,q:1.4,d:.25,g:.45})}],
 ezrc:[1.1,1,.5,.35,(c,o)=>{hiss(c,o,{a:.95,f:300,to:3400,q:1.8,d:.08,g:1});osc(c,o,{a:.95,f:92,to:370,d:.08,g:.5,type:'sawtooth'});osc(c,o,{a:.95,f:184,to:744,d:.08,g:.3,vib:12,vr:14})}],
 ezr:[1.9,1,.85,.5,(c,o)=>{thud(c,o,{f:85,d:.7,g:1.7});hiss(c,o,{f:5000,to:260,q:.6,d:1.2,g:1.2});osc(c,o,{f:880,to:88,d:.6,g:.6,type:'sawtooth'});osc(c,o,{f:660,to:66,d:.8,g:.4,type:'sawtooth'});hiss(c,o,{t:.05,a:.1,f:1200,to:3600,q:1.2,d:.9,g:.45})}],
 jgun:[.22,5,.4,.08,(c,o,v)=>{ /* a three round burst with loose metal */
  for(let i=0;i<3;i++){const t=i*.036;hiss(c,o,{t,f:2100*v*rnd(.9,1.1),to:700,q:.8,d:.034,g:1.2});osc(c,o,{t,f:210*v,to:75,d:.032,g:.9});hiss(c,o,{t:t+.004,f:5200,q:5,d:.014,g:.45})}}],
 jhit:[.12,4,.24,.05,(c,o,v)=>{for(const t of[0,.028])hiss(c,o,{t,f:1700*v,to:800,q:1.3,d:.026,g:1});thud(c,o,{f:220*v,d:.05,g:.7})}],
 jrock:[.6,3,.55,.16,(c,o,v)=>{osc(c,o,{f:240*v,to:58,d:.16,g:1.2});hiss(c,o,{f:900*v,to:350,q:1,d:.07,g:1.2});hiss(c,o,{t:.03,a:.04,f:700*v,to:2100,q:.8,d:.34,g:.85});hiss(c,o,{t:.01,f:3600,q:3,d:.03,g:.4})}],
 jboom:[.8,3,.6,.25,(c,o,v)=>{thud(c,o,{f:120*v,d:.3,g:1.5});hiss(c,o,{f:2400*v,to:180,q:.5,d:.36,g:1.3,type:'lowpass'});hiss(c,o,{f:3600,q:.8,d:.03,g:.9});for(let i=0;i<5;i++)hiss(c,o,{t:.09+i*.05,f:rnd(800,2400),q:4,d:.03,g:.35})}],
 jswapr:[.3,1,.32,.08,(c,o)=>{hiss(c,o,{f:1500,q:4,d:.03,g:1});thud(c,o,{t:.07,f:210,d:.09});hiss(c,o,{t:.07,f:2600,q:5,d:.05,g:.8});hiss(c,o,{t:.14,f:1100,q:5,d:.04,g:.7})}],
 jswapm:[.3,1,.3,.08,(c,o)=>{for(let i=0;i<5;i++)hiss(c,o,{t:i*.032,f:1900+i*260,q:6,d:.02,g:.8});osc(c,o,{t:.05,a:.08,f:130,to:290,d:.09,g:.45,type:'sawtooth'})}],
 jwc:[.55,1,.34,.15,(c,o)=>{osc(c,o,{a:.4,f:320,to:2100,d:.05,g:.4,type:'sawtooth'});hiss(c,o,{a:.4,f:900,to:5200,q:3,d:.05,g:1});for(let i=0;i<8;i++)hiss(c,o,{t:.05*i,f:4600,q:5,d:.012,g:.5})}],
 jw:[.6,2,.62,.25,(c,o,v)=>{hiss(c,o,{f:7000*v,to:1200,q:.8,d:.13,g:1.3});osc(c,o,{f:2600*v,to:130,d:.2,g:.7,type:'sawtooth'});osc(c,o,{f:150,to:52,d:.2,g:1});for(let i=0;i<9;i++)hiss(c,o,{t:.03+i*.028,f:rnd(3500,7000),q:4,d:.014,g:.6*(1-i/11)})}],
 jwhit:[.45,2,.46,.2,(c,o,v)=>{thud(c,o,{f:150*v,d:.13});for(let i=0;i<11;i++)hiss(c,o,{t:i*.024,f:rnd(2200,6500),q:4,d:.015,g:1*(1-i/13)});osc(c,o,{f:118,d:.22,g:.4,type:'sawtooth'})}],
 jtoss:[.5,1,.34,.1,(c,o)=>{hiss(c,o,{a:.05,f:500,to:1500,q:1,d:.14,g:.8});for(const t of[.28,.33,.38]){thud(c,o,{t,f:260,d:.05,g:.8});hiss(c,o,{t,f:2900,q:6,d:.025,g:.6})}}],
 jsnap:[.5,2,.6,.18,(c,o,v)=>{hiss(c,o,{f:3000*v,q:3,d:.03,g:1.4});hiss(c,o,{t:.025,f:1500*v,q:2,d:.05,g:1.2});thud(c,o,{t:.02,f:140*v,d:.18,g:1.2});hiss(c,o,{t:.05,f:1900,to:300,q:.7,d:.22,g:.7})}],
 jrc:[.65,1,.4,.15,(c,o)=>{thud(c,o,{f:130,d:.1});hiss(c,o,{t:.1,f:1700,q:5,d:.05,g:.8});hiss(c,o,{t:.22,f:2300,q:5,d:.05,g:.8});osc(c,o,{t:.1,a:.4,f:90,to:260,d:.06,g:.5,type:'sawtooth'})}],
 jr:[1.7,1,.8,.4,(c,o)=>{thud(c,o,{f:95,d:.45,g:1.6});hiss(c,o,{a:.02,f:500,to:2600,q:.7,d:1.3,g:1.2});osc(c,o,{a:.05,f:170,to:610,d:1.1,g:.35,type:'sawtooth'});hiss(c,o,{f:3200,to:500,q:.8,d:.2,g:1})}],
 jrboom:[2,1,.9,.5,(c,o)=>{thud(c,o,{f:74,d:1,g:1.9});hiss(c,o,{f:3400,to:90,q:.5,d:1.1,g:1.5,type:'lowpass'});hiss(c,o,{f:4200,q:.7,d:.05,g:1});for(let i=0;i<14;i++)hiss(c,o,{t:.14+i*.06+rnd(0,.03),f:rnd(500,2200),q:4,d:.04,g:.45*(1-i/16)})}],
 /* water: a pump, a wet burst, then drops */
 paa:[.22,4,.34,.08,(c,o,v)=>{hiss(c,o,{f:2600*v,to:1100,q:1.6,d:.08,g:1});osc(c,o,{f:520*v,to:980*v,d:.05,g:.4});hiss(c,o,{t:.02,f:5200*v,q:3,d:.07,g:.4})}],
 pboost:[.4,2,.4,.25,(c,o,v)=>{hiss(c,o,{a:.02,f:900*v,to:4200*v,q:1.2,d:.14,g:1.1});osc(c,o,{a:.01,f:420*v,to:1250*v,d:.14,g:.35,type:'triangle'});for(let i=0;i<4;i++)osc(c,o,{t:.06+i*.035,f:rnd(800,1500),to:rnd(1700,2700),d:.03,g:.2})}],
 ppump:[.16,3,.22,.04,(c,o,v)=>{thud(c,o,{f:210*v,d:.04,g:.8});hiss(c,o,{a:.04,f:500*v,to:1700*v,q:2,d:.07,g:.9})}],
 pahit:[.22,4,.3,.1,(c,o,v)=>{hiss(c,o,{f:1500*v,to:500,q:.9,d:.08,g:1.1,type:'lowpass'});for(let i=0;i<3;i++)osc(c,o,{t:.02+i*.03+rnd(0,.01),f:rnd(700,1300)*v,to:rnd(1500,2300)*v,d:.025,g:.22})}],
 pq:[.45,3,.5,.14,(c,o,v)=>{osc(c,o,{f:300*v,to:760*v,d:.05,g:.5});hiss(c,o,{t:.01,f:3400*v,to:900,q:1.1,d:.2,g:1.2});hiss(c,o,{t:.03,a:.02,f:6200*v,to:2600,q:2,d:.2,g:.5});thud(c,o,{f:170,d:.07,g:.6})}],
 pq2:[.45,3,.5,.14,(c,o,v)=>{osc(c,o,{f:380*v,to:960*v,d:.05,g:.5});hiss(c,o,{t:.01,f:4100*v,to:1100,q:1.1,d:.2,g:1.2});hiss(c,o,{t:.03,a:.02,f:7000*v,to:3000,q:2,d:.2,g:.5});thud(c,o,{f:190,d:.07,g:.6})}],
 pqhit:[.45,4,.5,.16,(c,o,v)=>{thud(c,o,{f:160*v,d:.1,g:.9});hiss(c,o,{f:2200*v,to:420,q:.7,d:.15,g:1.3,type:'lowpass'});for(let i=0;i<6;i++)osc(c,o,{t:.05+i*.035+rnd(0,.015),f:rnd(600,1400)*v,to:rnd(1500,2600)*v,d:.03,g:.26*(1-i/8)})}],
 pw:[.9,2,.62,.22,(c,o,v)=>{thud(c,o,{f:105*v,d:.22,g:1.5});hiss(c,o,{a:.02,f:500*v,to:2900*v,q:.6,d:.34,g:1.3});hiss(c,o,{t:.16,a:.06,f:2400,to:500,q:.7,d:.4,g:.7,type:'lowpass'});for(let i=0;i<9;i++)osc(c,o,{t:.2+i*.05+rnd(0,.02),f:rnd(500,1300),to:rnd(1300,2400),d:.03,g:.2*(1-i/11)})}],
 pe:[.6,2,.5,.16,(c,o,v)=>{hiss(c,o,{a:.05,f:700*v,to:3600*v,q:.8,d:.24,g:1.2});hiss(c,o,{t:.1,a:.02,f:2600*v,to:500,q:.7,d:.26,g:.9,type:'lowpass'});thud(c,o,{t:.02,f:140,d:.1,g:.7})}],
 pr1:[.9,2,.72,.2,(c,o,v)=>{thud(c,o,{f:120*v,d:.24,g:1.5});hiss(c,o,{f:3600*v,to:380,q:.5,d:.42,g:1.5,type:'lowpass'});hiss(c,o,{t:.02,a:.03,f:5200,to:1800,q:1,d:.35,g:.6});for(let i=0;i<8;i++)osc(c,o,{t:.2+i*.05,f:rnd(500,1200),to:rnd(1300,2200),d:.03,g:.2*(1-i/10)})}],
 pr2:[.8,2,.76,.2,(c,o,v)=>{osc(c,o,{f:260*v,to:70,d:.2,g:1});thud(c,o,{f:130*v,d:.2,g:1.4});hiss(c,o,{f:4600*v,to:600,q:.7,d:.3,g:1.5});hiss(c,o,{t:.02,f:6800,to:2400,q:1.4,d:.22,g:.6})}],
 pr3c:[.65,1,.42,.2,(c,o)=>{for(let i=0;i<3;i++){thud(c,o,{t:i*.13,f:240+i*60,d:.05,g:.8});hiss(c,o,{t:i*.13+.02,a:.05,f:500+i*300,to:1300+i*500,q:2,d:.06,g:.9})}osc(c,o,{t:.36,a:.14,f:320,to:1150,d:.05,g:.4})}],
 pr3:[1.3,2,.9,.35,(c,o,v)=>{hiss(c,o,{f:6800,type:'highpass',q:.5,d:.02,g:1});osc(c,o,{f:420*v,to:48,d:.3,g:1.4});thud(c,o,{f:95*v,d:.4,g:1.7});hiss(c,o,{f:5200*v,to:340,q:.6,d:.55,g:1.4});hiss(c,o,{t:.05,a:.05,f:3000,to:900,q:1.4,d:.6,g:.4})}],
 pr3hit:[.9,2,.78,.25,(c,o,v)=>{thud(c,o,{f:110*v,d:.32,g:1.6});hiss(c,o,{f:2800*v,to:260,q:.6,d:.36,g:1.5,type:'lowpass'});for(let i=0;i<9;i++)osc(c,o,{t:.1+i*.04,f:rnd(500,1400),to:rnd(1400,2600),d:.03,g:.24*(1-i/11)})}],
 jexc:[1,1,.45,.3,(c,o)=>{const l=low(c,o,3000);for(const[t,f]of[[0,196],[.09,247],[.18,294],[.27,392]])osc(c,l,{t,a:.004,f,d:.26,g:.5,type:'square'});hiss(c,o,{t:.1,a:.2,f:600,to:3400,q:1.4,d:.4,g:.6})}],
 tick:[.1,4,.07,.03,(c,o,v)=>{metal(c,o,{f:1700*v,d:.05,g:.3,p:[1,1.6,2.3]});thud(c,o,{f:290*v,d:.04,g:.7})}], pew:[.16,4,.07,.08,(c,o,v)=>{osc(c,o,{f:1250*v,to:420,d:.09,g:.5,type:'triangle'});hiss(c,o,{f:2900*v,to:1200,q:1.4,d:.08,g:.5})}]};
let baking=null;const bake=()=>baking||(baking=(async()=>{for(const n in S)try{const[d,ver,lv,,fn]=S[n],out=[];for(let i=0;i<ver;i++){const c=new OfflineAudioContext(1,Math.ceil(SR*(d+.05)),SR);fn(c,c.destination,ver>1?.94+.12*i/(ver-1):1);const b=await c.startRendering(),x=b.getChannelData(0);let m=0;for(const v of x)m=Math.max(m,Math.abs(v));const k=Math.tanh(2),e=SR*.01;for(let j=0;j<x.length;j++)x[j]=Math.tanh(x[j]/(m||1)*2)/k*lv*Math.min(1,(x.length-j)/e);out.push(b)}BK[n]=out}catch{}})());
function wake(){bake();if(ac){if(ac.state!=='running')ac.resume?.();return}try{ac=new AudioContext({latencyHint:'interactive'});const k=ac.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=4;k.attack.value=.002;k.release.value=.12;bus=ac.createGain();bus.connect(k).connect(ac.destination);const v=ac.createConvolver(),n=Math.floor(ac.sampleRate*1.2),b=ac.createBuffer(2,n,ac.sampleRate);for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);let y=0;for(let i=0;i<n;i++){const t=i/n;y+=(Math.random()*2-1-y)*(.75-.6*t);x[i]=y*Math.pow(1-t,3.2)}}v.buffer=b;wet=ac.createGain();wet.gain.value=.8;wet.connect(v).connect(bus)}catch{ac=null}}
function play(n,at,rate=1,k=1){if(!ac||!vol||!BK[n]||!BK[n].length)return null;const t=ac.currentTime;if(t-(heard[n]??-1)<(S[n][2]<.1?.07:.02))return null;if(at){const d=Math.hypot(at.x-ear.x,at.y-ear.y);if(d>2600)return null;k/=1+(d/1000)**2}heard[n]=t;const bs=BK[n],s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();s.buffer=bs[Math.floor(Math.random()*bs.length)];s.playbackRate.value=rate*(bs.length>1?rnd(.98,1.02):1);if(at)p.pan.value=Math.max(-.7,Math.min(.7,(at.x-ear.x)/1500));g.gain.value=k*(vol/100)**1.5*2;s.connect(g).connect(p).connect(bus);const e=ac.createGain();e.gain.value=S[n][3];p.connect(e).connect(wet);s.start();return s}
return{wake,play,bake,BK,names:Object.keys(S),set vol(v){vol=v},set ear(v){ear=v}}})();
