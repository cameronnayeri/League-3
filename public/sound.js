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
/* name: [seconds, versions, loudness, reverb, recipe] */
const S={
 coin:[0.75,4,0.5,0.16,(c,o)=>{thud(c,o,{f:190,d:.09,g:.75});coin(c,o,.004,1480);coin(c,o,.058,1976,.95);for(let i=0;i<4;i++)coin(c,o,.11+i*.037+rnd(0,.014),rnd(2100,3300),.28-.05*i)}],
 toss:[0.3,3,0.14,0.1,(c,o,v)=>hiss(c,o,{a:.05,f:700*v,to:2300*v,q:1.4,d:.12,g:1})],
 miss:[0.3,2,0.2,0.06,(c,o,v)=>{thud(c,o,{f:120*v,d:.1});hiss(c,o,{f:900*v,to:350,q:1.4,d:.08,g:.8})}],
 blade:[0.2,4,0.3,0.06,(c,o,v)=>{hiss(c,o,{a:.02,f:1500*v,to:4300*v,q:1.5,d:.09,g:1});hiss(c,o,{t:.02,f:5200*v,q:5,d:.08,g:.35})}],
 cut:[0.2,4,0.42,0.06,(c,o,v)=>{hiss(c,o,{f:2900*v,to:900,q:1.2,d:.07,g:1.2});thud(c,o,{f:180*v,d:.09});hiss(c,o,{t:.01,f:4300*v,q:6,d:.06,g:.5})}],
 crash:[1,2,0.75,0.25,(c,o,v)=>boom(c,o,95,.5,v)],
 thump:[0.5,3,0.45,0.14,(c,o,v)=>boom(c,o,120,.22,v)],
 fire:[0.8,2,0.5,0.2,(c,o,v)=>{hiss(c,o,{a:.05,f:420*v,to:1500,q:.6,d:.5,g:1.2});thud(c,o,{f:100,d:.25,g:.9})}],
 wall:[1.1,2,0.75,0.3,(c,o,v)=>boom(c,o,105,.4,v)],
 blink:[0.8,2,0.5,0.3,(c,o,v)=>{hiss(c,o,{f:4500,type:'highpass',q:.6,d:.04,g:.9});hiss(c,o,{a:.004,f:7000*v,to:700,q:1,d:.26,g:1.1});osc(c,o,{f:130,to:46,d:.25,g:.9});for(let i=0;i<8;i++)hiss(c,o,{t:.05+i*.04,f:rnd(4000,8000),q:8,d:.03,g:.4})}],
 rush:[1,1,0.38,0.35,(c,o)=>{hiss(c,o,{a:.3,f:280,to:2200,q:1.6,d:.55,g:1});for(const f of[293,440])osc(c,o,{a:.2,f:f*.75,to:f,bend:.3,d:.6,g:.2})}],
 hurt:[0.24,3,0.42,0.06,(c,o,v)=>{thud(c,o,{f:165*v,d:.14,g:1.3});hiss(c,o,{f:950*v,to:420,q:1,d:.07,g:1})}],
 tower:[0.6,3,0.5,0.25,(c,o,v)=>{osc(c,o,{f:680*v,to:120,d:.24,g:.6,type:'sawtooth'});hiss(c,o,{f:3000*v,to:400,q:.9,d:.3,g:1});thud(c,o,{f:120,d:.16,g:.9})}],
 warn:[0.35,1,0.34,0.1,(c,o)=>{for(const t of[0,.12])osc(c,o,{t,f:620,to:560,d:.1,g:.8,type:'square'})}],
 fall:[2.2,1,0.85,0.45,(c,o)=>{boom(c,o,70,1.2);for(let i=0;i<22;i++)hiss(c,o,{t:.15+i*.06+rnd(0,.04),f:rnd(400,2000),q:4,d:.05,g:.8*(1-i/26)})}],
 level:[1,1,0.34,0.4,(c,o)=>{for(const[t,f]of[[0,392],[.09,494],[.18,587],[.27,784]]){osc(c,o,{t,a:.006,f,d:.4,g:.4,type:'triangle'});hiss(c,o,{t,f:f*6,q:5,d:.06,g:.2})}}],
 buy:[0.5,2,0.3,0.1,(c,o)=>{thud(c,o,{f:200,d:.07,g:.8});coin(c,o,.03,1300,.7);hiss(c,o,{f:900,q:1,d:.06,g:.7})}],
 no:[0.1,1,0.04,0,(c,o)=>osc(c,o,{a:.016,f:190,to:155,d:.05,g:1})], // not ready: one dull low pat, barely there
 ping:[0.5,1,0.36,0.2,(c,o)=>{for(const[t,f]of[[0,740],[.085,988]]){osc(c,o,{t,a:.003,f,d:.24,g:.6,type:'triangle'});osc(c,o,{t,f:f*2,d:.1,g:.2});hiss(c,o,{t,f:f*5,q:5,d:.02,g:.3})}}],
 pingbad:[0.6,1,0.42,0.16,(c,o)=>{for(const t of[0,.11,.22]){osc(c,o,{t,a:.003,f:523,to:494,d:.1,g:.6,type:'square'});osc(c,o,{t,f:262,d:.1,g:.6,type:'triangle'})}}],
 recall:[6,1,0.16,0.4,(c,o)=>{for(const f of[220,330,440])osc(c,o,{a:4,f,to:f*1.5,bend:5.6,d:1.8,g:.3,vib:3});hiss(c,o,{a:5,f:500,to:3400,q:3,d:.8,g:.6})}],
 home:[1,1,0.42,0.4,(c,o)=>{hiss(c,o,{f:5000,to:500,q:1,d:.5,g:1});osc(c,o,{f:880,to:440,d:.4,g:.4,type:'triangle'})}],
 growl:[0.8,2,0.66,0.2,(c,o,v)=>{const l=low(c,o,900);osc(c,l,{a:.05,f:96*v,to:72*v,bend:.5,d:.5,g:1,type:'sawtooth',vib:20,vr:27});hiss(c,l,{a:.05,f:500,to:260,q:.8,d:.45,g:.9})}],
 roar:[1.8,1,0.6,0.4,(c,o)=>{for(const f of[55,82,83.5])osc(c,o,{a:.1,f:f*1.5,to:f,d:1.3,g:.6,type:'sawtooth',vib:9,vr:19});hiss(c,o,{a:.1,f:900,to:280,q:.8,d:1.2,g:1})}],
 buff:[1.2,1,0.42,0.4,(c,o)=>{for(const[t,f]of[[0,196],[.1,294],[.2,440]])osc(c,o,{t,a:.03,f,d:.7,g:.35,type:'triangle'});hiss(c,o,{a:.2,f:700,to:3600,q:1.5,d:.5,g:.7})}],
 die:[2,1,0.6,0.5,(c,o)=>{thud(c,o,{f:75,d:.9,g:1.6});for(const f of[147,175,220])osc(c,o,{a:.05,f,to:f*.5,d:1.5,g:.25,type:'triangle'});hiss(c,o,{a:.05,f:1500,to:110,q:.8,d:1.2,g:.7})}],
 win:[3,1,0.6,0.5,(c,o)=>{for(const[t,f]of[[0,262],[.2,330],[.4,392],[.6,523],[.6,392],[.6,659]]){osc(c,o,{t,a:.02,f,d:1.6,g:.3,type:'triangle'});osc(c,o,{t,a:.02,f:f*1.004,d:1.4,g:.12,type:'sawtooth'})}thud(c,o,{t:.6,f:85,d:.8,g:1})}],
 eonaa:[0.3,4,0.42,0.14,(c,o,v)=>{hiss(c,o,{f:3800*v,to:1500,q:1.2,d:.09,g:.9});osc(c,o,{f:920*v,to:330,d:.11,g:.55,type:'triangle'});osc(c,o,{f:1840*v,to:760,d:.06,g:.22});hiss(c,o,{t:.02,a:.01,f:2400*v,to:900,q:1,d:.12,g:.5})}],
 eonhit:[0.18,4,0.32,0.1,(c,o,v)=>{thud(c,o,{f:200*v,d:.07,g:.7});hiss(c,o,{f:3000*v,to:1300,q:1.4,d:.06,g:1});osc(c,o,{f:1300*v,to:520,d:.06,g:.25,type:'triangle'})}],
 eonq:[0.5,3,0.55,0.2,(c,o,v)=>{ /* a hard magic crack with a falling tail */
  hiss(c,o,{f:5200*v,to:1500,q:.9,d:.11,g:1.2});osc(c,o,{f:1500*v,to:240,d:.17,g:.7,type:'sawtooth'});osc(c,o,{f:1510*v,to:250,d:.15,g:.4,type:'triangle'});osc(c,o,{f:170,to:60,d:.14,g:.8});hiss(c,o,{t:.03,a:.015,f:2800*v,to:600,q:1,d:.28,g:.65})}],
 eonqhit:[0.35,3,0.5,0.18,(c,o,v)=>{thud(c,o,{f:160*v,d:.14});hiss(c,o,{f:2600*v,to:700,q:1,d:.11,g:1.1});osc(c,o,{f:980*v,to:300,d:.12,g:.35,type:'triangle'});for(let i=0;i<4;i++)hiss(c,o,{t:.04+i*.03,f:rnd(3000,6000),q:6,d:.025,g:.35})}],
 eonw:[0.6,2,0.42,0.25,(c,o,v)=>{hiss(c,o,{a:.03,f:900*v,to:2600,q:2.2,d:.32,g:1});osc(c,o,{a:.02,f:430*v,to:720,d:.3,g:.35,vib:18,vr:17});osc(c,o,{f:140,to:70,d:.12,g:.5})}],
 eonwhit:[0.35,2,0.3,0.25,(c,o,v)=>{hiss(c,o,{f:1800*v,to:3600,q:4,d:.16,g:1});osc(c,o,{f:560*v,to:840,d:.16,g:.4,type:'triangle'})}],
 eonpop:[0.7,2,0.6,0.3,(c,o,v)=>{thud(c,o,{f:135*v,d:.2,g:1.1});hiss(c,o,{f:4200*v,to:700,q:.9,d:.24,g:1.2});osc(c,o,{f:1250*v,to:210,d:.22,g:.45,type:'sawtooth'});for(let i=0;i<7;i++)hiss(c,o,{t:.05+i*.035,f:rnd(2500,6500),q:6,d:.03,g:.4*(1-i/9)})}],
 eone:[0.35,1,0.34,0.25,(c,o)=>{hiss(c,o,{a:.2,f:500,to:4200,q:2,d:.06,g:1});osc(c,o,{a:.2,f:240,to:980,d:.05,g:.4})}],
 eonblink:[0.6,2,0.55,0.3,(c,o,v)=>{hiss(c,o,{f:6000*v,to:800,q:.9,d:.2,g:1.2});osc(c,o,{f:1200*v,to:170,d:.17,g:.6,type:'triangle'});thud(c,o,{f:120,d:.17,g:.9});hiss(c,o,{t:.06,a:.01,f:3400,to:1100,q:1.4,d:.25,g:.45})}],
 eonrc:[1.1,1,0.5,0.35,(c,o)=>{hiss(c,o,{a:.95,f:300,to:3400,q:1.8,d:.08,g:1});osc(c,o,{a:.95,f:92,to:370,d:.08,g:.5,type:'sawtooth'});osc(c,o,{a:.95,f:184,to:744,d:.08,g:.3,vib:12,vr:14})}],
 eonr:[1.9,1,0.85,0.5,(c,o)=>{thud(c,o,{f:85,d:.7,g:1.7});hiss(c,o,{f:5000,to:260,q:.6,d:1.2,g:1.2});osc(c,o,{f:880,to:88,d:.6,g:.6,type:'sawtooth'});osc(c,o,{f:660,to:66,d:.8,g:.4,type:'sawtooth'});hiss(c,o,{t:.05,a:.1,f:1200,to:3600,q:1.2,d:.9,g:.45})}],
 ash:[0.2,4,0.3,0.08,(c,o,v)=>{hiss(c,o,{a:.008,f:2600*v,to:5200*v,q:1.6,d:.06,g:1});hiss(c,o,{f:900*v,q:4,d:.018,g:.9})}],
 ashhit:[0.25,4,0.3,0.08,(c,o,v)=>{hiss(c,o,{f:1700*v,to:700,q:.9,d:.09,g:1.1});for(let i=0;i<4;i++)hiss(c,o,{t:.02+i*.03,f:rnd(3500,7000),q:7,d:.014,g:.5})}],
 flick:[0.35,3,0.5,0.1,(c,o,v)=>{hiss(c,o,{f:2400*v,q:5,d:.014,g:1.2});osc(c,o,{f:760*v,to:300,d:.04,g:.5,type:'triangle'});hiss(c,o,{t:.015,a:.04,f:900*v,to:3800,q:1.6,d:.16,g:.9})}],
 cigpop:[0.5,3,0.5,0.14,(c,o,v)=>{thud(c,o,{f:130*v,d:.12,g:1});hiss(c,o,{f:2400*v,to:500,q:.7,d:.2,g:1.1});for(let i=0;i<7;i++)hiss(c,o,{t:.05+i*.035+rnd(0,.02),f:rnd(2500,6500),q:7,d:.016,g:.6*(1-i/9)})}],
 lob:[0.4,2,0.45,0.1,(c,o,v)=>{hiss(c,o,{a:.07,f:420*v,to:1300,q:1.3,d:.16,g:1});metal(c,o,{t:.03,f:310*v,d:.16,g:.25});osc(c,o,{t:.08,f:230*v,to:140,d:.09,g:.5})}],
 splash:[0.7,3,0.6,0.16,(c,o,v)=>{metal(c,o,{f:260*v,d:.22,g:.5});thud(c,o,{f:120*v,d:.12,g:1});hiss(c,o,{t:.03,f:1100*v,to:280,q:.8,d:.26,g:1.1});for(let i=0;i<6;i++)osc(c,o,{t:.08+i*.06+rnd(0,.03),f:rnd(180,420),to:rnd(420,800),d:.045,g:.4*(1-i/8)})}],
 ignite:[1,2,0.75,0.24,(c,o,v)=>{thud(c,o,{f:80*v,d:.34,g:1.5});hiss(c,o,{a:.07,f:260*v,to:1900,q:.5,d:.5,g:1.5,type:'lowpass'});hiss(c,o,{t:.03,a:.05,f:900,to:2600,q:.8,d:.3,g:.7});for(let i=0;i<10;i++)hiss(c,o,{t:.15+i*.06+rnd(0,.03),f:rnd(1800,5200),q:6,d:.018,g:.5})}],
 dust:[0.6,2,0.55,0.14,(c,o,v)=>{thud(c,o,{f:95*v,d:.12,g:1.1});hiss(c,o,{a:.02,f:1500*v,to:300,q:.6,d:.34,g:1.3});hiss(c,o,{t:.03,a:.05,f:500,to:1700,q:1.4,d:.12,g:.5})}],
 pour:[0.9,1,0.6,0.2,(c,o)=>{metal(c,o,{f:290,d:.2,g:.3});hiss(c,o,{a:.2,f:500,to:1500,q:1.2,d:.5,g:1});for(let i=0;i<11;i++)osc(c,o,{t:.05+i*.06,f:rnd(150,360),to:rnd(380,760),d:.05,g:.45})}],
 breath:[1.4,1,0.85,0.28,(c,o)=>{hiss(c,o,{a:.12,f:300,to:1500,q:.5,d:1,g:1.5,type:'lowpass'});hiss(c,o,{a:.1,f:1200,to:2400,q:.9,d:.8,g:.6});thud(c,o,{f:70,d:.5,g:1.3});osc(c,o,{a:.1,f:60,to:90,d:.8,g:.5,type:'sawtooth',vib:8,vr:23})}],
 slap:[0.35,3,0.55,0.12,(c,o,v)=>{hiss(c,o,{f:1800*v,to:420,q:.8,d:.09,g:1.5});thud(c,o,{f:180*v,d:.1,g:1.1});hiss(c,o,{t:.03,f:3600,to:1200,q:1,d:.14,g:.5})}],
 hop:[0.35,3,0.34,0.1,(c,o,v)=>{osc(c,o,{f:180*v,to:420*v,d:.11,g:.7,type:'triangle'});hiss(c,o,{a:.02,f:600,to:1900,q:1,d:.12,g:.6})}],
 counter:[0.8,1,0.66,0.25,(c,o)=>{metal(c,o,{f:820,d:.5,g:.5});hiss(c,o,{f:5200,to:1600,q:1.2,d:.1,g:1.2});thud(c,o,{f:140,d:.16})}],
 bite:[0.25,4,0.46,0.06,(c,o,v)=>{hiss(c,o,{f:2600*v,q:3,d:.02,g:1.3});thud(c,o,{f:210*v,d:.06});hiss(c,o,{t:.035,f:1500*v,to:600,q:1,d:.07,g:1})}],
 motorbig:[1.1,1,0.6,0.14,(c,o)=>{for(let i=0;i<4;i++)thud(c,o,{t:i*.08,f:110,d:.05,g:1});osc(c,o,{t:.2,a:.2,f:70,to:230,bend:.6,d:.6,g:.8,type:'sawtooth'});osc(c,o,{t:.2,a:.2,f:105,to:345,bend:.6,d:.6,g:.4,type:'square'})}],
 ember:[0.3,4,0.34,0.08,(c,o,v)=>{hiss(c,o,{a:.01,f:1400*v,to:600,q:.8,d:.14,g:1.1});osc(c,o,{f:300*v,to:150,d:.08,g:.4})}],
 stomp:[0.9,2,0.8,0.2,(c,o,v)=>{thud(c,o,{f:80*v,d:.4,g:2});hiss(c,o,{f:1300*v,to:140,q:.5,d:.35,g:1.5,type:'lowpass'});metal(c,o,{f:260*v,d:.3,g:.2})}],
 punch:[0.4,3,0.55,0.12,(c,o,v)=>{thud(c,o,{f:120*v,d:.18,g:1.7});metal(c,o,{f:340*v,d:.14,g:.2});hiss(c,o,{f:1100*v,to:350,q:.8,d:.08,g:1})}],
 jab:[0.25,5,0.5,0.06,(c,o,v)=>{thud(c,o,{f:175*v,d:.08,g:1.5});hiss(c,o,{f:1500*v,to:480,q:.9,d:.06,g:1.2});hiss(c,o,{f:3600,q:2,d:.012,g:.8})}],
 cannon:[1,1,0.85,0.3,(c,o)=>{boom(c,o,95,.45,1);osc(c,o,{t:.05,a:.05,f:900,to:1700,bend:.5,d:.45,g:.3})}],
 paa:[.22,4,.34,.08,(c,o,v)=>{hiss(c,o,{f:2600*v,to:1100,q:1.6,d:.08,g:1});osc(c,o,{f:520*v,to:980*v,d:.05,g:.4});hiss(c,o,{t:.02,f:5200*v,q:3,d:.07,g:.4})}],
 ppump:[.16,3,.22,.04,(c,o,v)=>{thud(c,o,{f:210*v,d:.04,g:.8});hiss(c,o,{a:.04,f:500*v,to:1700*v,q:2,d:.07,g:.9})}],
 pahit:[.22,4,.3,.1,(c,o,v)=>{hiss(c,o,{f:1500*v,to:500,q:.9,d:.08,g:1.1,type:'lowpass'});for(let i=0;i<3;i++)osc(c,o,{t:.02+i*.03+rnd(0,.01),f:rnd(700,1300)*v,to:rnd(1500,2300)*v,d:.025,g:.22})}],
 pq:[.45,3,.5,.14,(c,o,v)=>{osc(c,o,{f:300*v,to:760*v,d:.05,g:.5});hiss(c,o,{t:.01,f:3400*v,to:900,q:1.1,d:.2,g:1.2});hiss(c,o,{t:.03,a:.02,f:6200*v,to:2600,q:2,d:.2,g:.5});thud(c,o,{f:170,d:.07,g:.6})}],
 pq2:[.45,3,.5,.14,(c,o,v)=>{osc(c,o,{f:380*v,to:960*v,d:.05,g:.5});hiss(c,o,{t:.01,f:4100*v,to:1100,q:1.1,d:.2,g:1.2});hiss(c,o,{t:.03,a:.02,f:7000*v,to:3000,q:2,d:.2,g:.5});thud(c,o,{f:190,d:.07,g:.6})}],
 pqhit:[.45,4,.5,.16,(c,o,v)=>{thud(c,o,{f:160*v,d:.1,g:.9});hiss(c,o,{f:2200*v,to:420,q:.7,d:.15,g:1.3,type:'lowpass'});for(let i=0;i<6;i++)osc(c,o,{t:.05+i*.035+rnd(0,.015),f:rnd(600,1400)*v,to:rnd(1500,2600)*v,d:.03,g:.26*(1-i/8)})}],
 pw:[.9,2,.5,.2,(c,o,v)=>{for(const[t,d]of[[0,.09],[.13,.42]]){for(const[f,g]of[[2350,.5],[2480,.4],[4760,.12]])osc(c,o,{t,a:.012,f:f*v*.97,to:f*v,d,g,type:'triangle',vib:150,vr:34});hiss(c,o,{t,a:.01,f:2600*v,to:2400*v,q:3,d,g:.7});hiss(c,o,{t,f:6500,q:1,d:d*.7,g:.2})}}],
 pe:[.7,2,.66,.18,(c,o,v)=>{osc(c,o,{f:330*v,to:62,d:.2,g:1.1});thud(c,o,{f:125*v,d:.2,g:1.4});hiss(c,o,{f:3900*v,to:420,q:.6,d:.32,g:1.4});hiss(c,o,{t:.06,a:.04,f:900*v,to:3000*v,q:1,d:.26,g:.6})}],
 pehit:[.6,3,.62,.18,(c,o,v)=>{thud(c,o,{f:120*v,d:.2,g:1.4});hiss(c,o,{f:2400*v,to:300,q:.6,d:.26,g:1.5,type:'lowpass'});for(let i=0;i<8;i++)osc(c,o,{t:.07+i*.04+rnd(0,.015),f:rnd(500,1200)*v,to:rnd(1300,2400)*v,d:.03,g:.24*(1-i/10)})}],
 pr1:[.9,2,.72,.2,(c,o,v)=>{thud(c,o,{f:120*v,d:.24,g:1.5});hiss(c,o,{f:3600*v,to:380,q:.5,d:.42,g:1.5,type:'lowpass'});hiss(c,o,{t:.02,a:.03,f:5200,to:1800,q:1,d:.35,g:.6});for(let i=0;i<8;i++)osc(c,o,{t:.2+i*.05,f:rnd(500,1200),to:rnd(1300,2200),d:.03,g:.2*(1-i/10)})}],
 pr2:[.8,2,.76,.2,(c,o,v)=>{osc(c,o,{f:260*v,to:70,d:.2,g:1});thud(c,o,{f:130*v,d:.2,g:1.4});hiss(c,o,{f:4600*v,to:600,q:.7,d:.3,g:1.5});hiss(c,o,{t:.02,f:6800,to:2400,q:1.4,d:.22,g:.6})}],
 pr3c:[.65,1,.42,.2,(c,o)=>{for(let i=0;i<3;i++){thud(c,o,{t:i*.13,f:240+i*60,d:.05,g:.8});hiss(c,o,{t:i*.13+.02,a:.05,f:500+i*300,to:1300+i*500,q:2,d:.06,g:.9})}osc(c,o,{t:.36,a:.14,f:320,to:1150,d:.05,g:.4})}],
 pr3:[1.3,2,.9,.35,(c,o,v)=>{hiss(c,o,{f:6800,type:'highpass',q:.5,d:.02,g:1});osc(c,o,{f:420*v,to:48,d:.3,g:1.4});thud(c,o,{f:95*v,d:.4,g:1.7});hiss(c,o,{f:5200*v,to:340,q:.6,d:.55,g:1.4});hiss(c,o,{t:.05,a:.05,f:3000,to:900,q:1.4,d:.6,g:.4})}],
 pr3hit:[.9,2,.78,.25,(c,o,v)=>{thud(c,o,{f:110*v,d:.32,g:1.6});hiss(c,o,{f:2800*v,to:260,q:.6,d:.36,g:1.5,type:'lowpass'});for(let i=0;i<9;i++)osc(c,o,{t:.1+i*.04,f:rnd(500,1400),to:rnd(1400,2600),d:.03,g:.24*(1-i/11)})}],
/* the cast in champs.js. Short recipes, and several names can share one */
 tick:[0.1,4,0.07,0.03,(c,o,v)=>{metal(c,o,{f:1700*v,d:.05,g:.3,p:[1,1.6,2.3]});thud(c,o,{f:290*v,d:.04,g:.7})}],
 pew:[0.16,4,0.07,0.08,(c,o,v)=>{osc(c,o,{f:1250*v,to:420,d:.09,g:.5,type:'triangle'});hiss(c,o,{f:2900*v,to:1200,q:1.4,d:.08,g:.5})}]};
/* recorded sounds: name: [files, loudness, reverb, speed]. A number N is assets/sfx/punchN.wav, a word is assets/sfx/word.wav, and 'smokey/ash' is the sound ash in the pack assets/smokey.sfx
   (people/Cameron/smokey/sfx.py makes it). More than one file: one is picked at random each time. A made sound with the same name plays if the recording cannot load */
const REC={glove:[['clobber/glove1','clobber/glove2','clobber/glove3','clobber/glove4','clobber/glove5','clobber/glove6','clobber/glove7'],0.6,0.06,1],hook:[['clobber/hook1','clobber/hook2'],0.7,0.07,1],flurry:[['clobber/flurry1','clobber/flurry2'],0.6,0.03,1],upper:[['clobber/upper1','clobber/upper2'],0.8,0.1,1],whiff:[['clobber/whiff1','clobber/whiff2'],0.7,0.05,1],swish:[['clobber/swish1','clobber/swish2','clobber/swish3'],0.55,0.05,1],
 dodge:[['clobber/dodge1','clobber/dodge2'],0.6,0.12,1],grab:[['clobber/grab1','clobber/grab2'],0.55,0.08,1],slam:[['clobber/slam1','clobber/slam2'],0.8,0.12,1],leap:[['clobber/leap1','clobber/leap2'],0.65,0.1,1],windup:[['clobber/windup'],0.35,0.04,1],
 ash:[['smokey/ash'],0.3,0.05,1],ashhit:[['smokey/ashhit'],0.3,0.05,1],flick:[['smokey/flick'],0.5,0.06,1],cigpop:[['smokey/cigpop'],0.55,0.1,1],lob:[['smokey/lob'],0.45,0.06,1],splash:[['smokey/splash'],0.6,0.1,1],
 ignite:[['smokey/ignite1','smokey/ignite2','smokey/ignite3'],0.75,0.14,1],dust:[['smokey/dust1','smokey/dust2'],0.55,0.08,1],pour:[['smokey/pour1','smokey/pour2'],0.6,0.1,1],breath:[['smokey/breath'],0.85,0.16,1],catchfire:[['smokey/catchfire1','smokey/catchfire2'],0.28,0.06,1],burnloop:[['smokey/burnloop'],0.2,0,1],
 paa:[['snorkel/paa1','snorkel/paa2'],0.34,0.04,1],pq:[['snorkel/pq'],0.5,0.06,1],pq2:[['snorkel/pq'],0.5,0.06,1.12],pqhit:[['snorkel/pqhit'],0.5,0.06,1],pw:[['snorkel/pw'],0.45,0.1,1],pmope:[['snorkel/pmope'],0.42,0.08,1],pehit:[['snorkel/pehit'],0.5,0.06,1],pe:[['snorkel/pe1','snorkel/pe2'],0.55,0.08,1],pr1:[['snorkel/pr1'],0.72,0.08,1],pr2:[['snorkel/pr2'],0.76,0.08,1],pr3c:[['snorkel/pr3c'],0.5,0.05,1],pr3:[['snorkel/pr3'],0.9,0.14,1],pr3hit:[['snorkel/pr3hit'],0.78,0.1,1],
 toss:[['ui/toss'],0.17,0.04,0.85],coin:[['ui/coin'],0.42,0.06,0.88],loot:[['ui/loot1','ui/loot2'],0.5,0.08,0.9],dead:[['ui/dead'],0.9,0.2,1],back:[['ui/back'],0.6,0.16,1]};
/* a made sound to use if a recording could not load, and one to play on top */
const BACK={loot:'coin',dead:'die',back:'home',glove:'jab',hook:'punch',upper:'punch',slam:'stomp',grab:'motorbig',swish:'hop',whiff:'blade',dodge:'counter',leap:'rush',windup:'blade',flurry:'jab'},WITH={pour:'splash'};
const packs={},pack=(c,p)=>packs[p]??=fetch(`assets/${p}.sfx`).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>{const n=new DataView(a).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,n))),x=new Int16Array(a,4+n),out={};for(const k in h.at){const[i,l]=h.at[k],b=c.createBuffer(1,l,h.rate),z=b.getChannelData(0);for(let j=0;j<l;j++)z[j]=x[i+j]/32768;b.level=1;out[k]=b}return out});
const hear=async()=>{const c=new OfflineAudioContext(1,1,SR),raw={};for(const n in REC){const[fs,lv]=REC[n],out=[];for(const i of fs)try{const[pk,nm]=String(i).split('/');if(nm&&!(raw[i]??=(await pack(c,pk))[nm]))continue;raw[i]??=await fetch(`assets/sfx/${typeof i==='number'?'punch'+i:i}.wav`).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>c.decodeAudioData(a));const b=raw[i],x=b.getChannelData(0),y=c.createBuffer(1,x.length,b.sampleRate),z=y.getChannelData(0);let m=b.level||0;if(!m)for(const v of x)m=Math.max(m,Math.abs(v));for(let j=0;j<x.length;j++)z[j]=x[j]/(m||1)*lv;out.push(y)}catch{}if(out.length)BK[n]=out}};
let baking=null;const bake=()=>baking||(baking=(async()=>{hear();for(const n in S)try{const[d,ver,lv,,fn]=S[n],out=[];for(let i=0;i<ver;i++){const c=new OfflineAudioContext(1,Math.ceil(SR*(d+.05)),SR);fn(c,c.destination,ver>1?.94+.12*i/(ver-1):1);const b=await c.startRendering(),x=b.getChannelData(0);let m=0;for(const v of x)m=Math.max(m,Math.abs(v));const k=Math.tanh(2),e=SR*.01;for(let j=0;j<x.length;j++)x[j]=Math.tanh(x[j]/(m||1)*2)/k*lv*Math.min(1,(x.length-j)/e);out.push(b)}if(!REC[n]||!BK[n])BK[n]=out}catch{}})());
function wake(){bake();if(ac){if(ac.state!=='running')ac.resume?.();return}try{ac=new AudioContext({latencyHint:'interactive'});const k=ac.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=4;k.attack.value=.002;k.release.value=.12;bus=ac.createGain();bus.connect(k).connect(ac.destination);const v=ac.createConvolver(),n=Math.floor(ac.sampleRate*1.2),b=ac.createBuffer(2,n,ac.sampleRate);for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);let y=0;for(let i=0;i<n;i++){const t=i/n;y+=(Math.random()*2-1-y)*(.75-.6*t);x[i]=y*Math.pow(1-t,3.2)}}v.buffer=b;wet=ac.createGain();wet.gain.value=.8;wet.connect(v).connect(bus)}catch{ac=null}}
/* names that share a recipe */
const AS={motorup:'motorbig'};
function play(n,at,rate=1,k=1){n=AS[n]||n;if(WITH[n])play(WITH[n],at,rate,k);if(!BK[n]&&BACK[n]){if(WITH[n]===BACK[n])return null;n=BACK[n]}if(!ac||!vol||!BK[n]||!BK[n].length)return null;const R=REC[n],lv=R?R[1]:S[n][2],rv=R?R[2]:S[n][3];rate*=R?R[3]:1;const t=ac.currentTime;if(t-(heard[n]??-1)<(n==='no'?.5:lv<.1?.07:.02))return null;if(at){const d=Math.hypot(at.x-ear.x,at.y-ear.y);if(d>2600)return null;k/=1+(d/1000)**2}heard[n]=t;const bs=BK[n],s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();let pick=Math.floor(Math.random()*bs.length);if(bs.length>1&&pick===bs.last)pick=(pick+1+Math.floor(Math.random()*(bs.length-1)))%bs.length;bs.last=pick;s.buffer=bs[pick];s.playbackRate.value=rate*(bs.length>1?rnd(.98,1.02):1);if(at)p.pan.value=Math.max(-.7,Math.min(.7,(at.x-ear.x)/1500));g.gain.value=k*(vol/100)**1.5*2;s.connect(g).connect(p).connect(bus);const e=ac.createGain();e.gain.value=rv;p.connect(e).connect(wet);s.start();return s}
/* a sound that keeps going, like a fire. Call it every picture with the spots it comes from ({ x, y, k }, k is how strong). It fades out by itself when the calls stop */
const HUM={};function hum(n,spots){if(!ac||!vol||!BK[n]||!BK[n].length)return;const t=ac.currentTime;let h=HUM[n];if(h&&t-h.t<.04)return;let sum=0,side=0;for(const q of spots){const d=Math.hypot(q.x-ear.x,q.y-ear.y);if(d>2600)continue;const v=q.k/(1+(d/1000)**2);sum+=v*v;side+=v*v*Math.max(-.7,Math.min(.7,(q.x-ear.x)/1500))}if(!sum)return;
 if(!h){const s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();s.buffer=BK[n][0];s.loop=true;g.gain.value=0;s.connect(g).connect(p).connect(bus);s.start(t,Math.random()*s.buffer.duration);h=HUM[n]={s,g,p};s.onended=()=>{if(HUM[n]===h)delete HUM[n]}}
 h.t=t;const G=h.g.gain;G.cancelScheduledValues(t);G.setTargetAtTime(Math.min(1.4,Math.sqrt(sum))*(vol/100)**1.5*2,t,.06);G.setTargetAtTime(0,t+.15,.12);h.p.pan.setTargetAtTime(side/sum,t,.08);h.s.stop(t+1.2)}
return{wake,play,hum,bake,BK,names:[...Object.keys(S),...Object.keys(REC)],set vol(v){vol=v},set ear(v){ear=v}}})();
