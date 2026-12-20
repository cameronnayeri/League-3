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
 no:[0.16,1,0.14,0,(c,o)=>{osc(c,o,{f:210,d:.05,g:.7,type:'triangle'});osc(c,o,{t:.06,f:165,d:.08,g:.7,type:'triangle'})}],
 slip:[0.16,2,0.24,0.03,(c,o,v)=>{hiss(c,o,{f:800*v,to:380,q:2,d:.045,g:1});hiss(c,o,{t:.05,f:500,to:260,q:2,d:.06,g:.8})}],
 recall:[6,1,0.16,0.4,(c,o)=>{for(const f of[220,330,440])osc(c,o,{a:4,f,to:f*1.5,bend:5.6,d:1.8,g:.3,vib:3});hiss(c,o,{a:5,f:500,to:3400,q:3,d:.8,g:.6})}],
 home:[1,1,0.42,0.4,(c,o)=>{hiss(c,o,{f:5000,to:500,q:1,d:.5,g:1});osc(c,o,{f:880,to:440,d:.4,g:.4,type:'triangle'})}],
 growl:[0.8,2,0.66,0.2,(c,o,v)=>{const l=low(c,o,900);osc(c,l,{a:.05,f:96*v,to:72*v,bend:.5,d:.5,g:1,type:'sawtooth',vib:20,vr:27});hiss(c,l,{a:.05,f:500,to:260,q:.8,d:.45,g:.9})}],
 roar:[1.8,1,0.6,0.4,(c,o)=>{for(const f of[55,82,83.5])osc(c,o,{a:.1,f:f*1.5,to:f,d:1.3,g:.6,type:'sawtooth',vib:9,vr:19});hiss(c,o,{a:.1,f:900,to:280,q:.8,d:1.2,g:1})}],
 buff:[1.2,1,0.42,0.4,(c,o)=>{for(const[t,f]of[[0,196],[.1,294],[.2,440]])osc(c,o,{t,a:.03,f,d:.7,g:.35,type:'triangle'});hiss(c,o,{a:.2,f:700,to:3600,q:1.5,d:.5,g:.7})}],
 die:[2,1,0.6,0.5,(c,o)=>{thud(c,o,{f:75,d:.9,g:1.6});for(const f of[147,175,220])osc(c,o,{a:.05,f,to:f*.5,d:1.5,g:.25,type:'triangle'});hiss(c,o,{a:.05,f:1500,to:110,q:.8,d:1.2,g:.7})}],
 win:[3,1,0.6,0.5,(c,o)=>{for(const[t,f]of[[0,262],[.2,330],[.4,392],[.6,523],[.6,392],[.6,659]]){osc(c,o,{t,a:.02,f,d:1.6,g:.3,type:'triangle'});osc(c,o,{t,a:.02,f:f*1.004,d:1.4,g:.12,type:'sawtooth'})}thud(c,o,{t:.6,f:85,d:.8,g:1})}],
 /* Eon. Soft and low on purpose: nothing bright above about 3000, no buzzing waves. A stand-in until there are real recordings */
 eonaa:[0.3,5,0.3,0.08,(c,o,v)=>{o=low(c,o,2600);osc(c,o,{f:430*v,to:165,d:.1,g:.9});osc(c,o,{t:.002,f:860*v,to:390,d:.05,g:.3,type:'triangle'});hiss(c,o,{f:1500*v,to:600,q:.6,d:.04,g:1.5});hiss(c,o,{t:.015,a:.02,f:900*v,to:280,q:.7,d:.2,g:1})}],
 eondraw:[0.24,3,0.07,0.08,(c,o,v)=>{o=low(c,o,2000);hiss(c,o,{a:.15,f:420*v,to:1100,q:1.2,d:.06,g:1});osc(c,o,{a:.15,f:190*v,to:300,d:.05,g:.4})}],
 eonhit:[0.16,6,0.3,0.03,(c,o,v)=>{o=low(c,o,2400);thud(c,o,{f:190*v,d:.09,g:1.2});osc(c,o,{f:520*v,to:200,d:.05,g:.5,type:'triangle'});hiss(c,o,{f:1600*v,to:700,q:.6,d:.025,g:1.8})}],
 meat:[0.22,4,0.4,0.04,(c,o,v)=>{thud(c,o,{f:125*v,d:.11,g:1.5});hiss(c,o,{f:1300*v,to:320,q:.7,d:.06,g:1.2,type:'lowpass'});hiss(c,o,{f:2400*v,q:1.5,d:.016,g:3.5})}],
 lasthit:[0.34,4,0.46,0.08,(c,o,v)=>{o=low(c,o,3000);thud(c,o,{f:135*v,d:.15,g:1.6});osc(c,o,{f:620*v,to:280,d:.08,g:.5,type:'triangle'});hiss(c,o,{f:1900*v,to:600,q:.6,d:.04,g:2});for(let i=0;i<3;i++)hiss(c,o,{t:.035+i*.028+rnd(0,.008),f:rnd(700,1700)*v,q:2.5,d:.035,g:1.5-.4*i})}],
 eonq:[0.6,3,0.42,0.22,(c,o,v)=>{o=low(c,o,2800);osc(c,o,{f:150,to:52,d:.2,g:1.1});osc(c,o,{f:640*v,to:190,d:.2,g:.6});osc(c,o,{f:966*v,to:300,d:.14,g:.25,type:'triangle'});hiss(c,o,{f:1900*v,to:520,q:.6,d:.08,g:1.3});hiss(c,o,{t:.03,a:.03,f:1300*v,to:320,q:.8,d:.36,g:.8})}],
 eonqhit:[0.5,3,0.46,0.2,(c,o,v)=>{o=low(c,o,2800);thud(c,o,{f:120*v,d:.22,g:1.5});osc(c,o,{f:560*v,to:210,d:.14,g:.5});hiss(c,o,{f:1700*v,to:420,q:.6,d:.14,g:1.2});for(const[t,f]of[[.04,1174],[.085,1568],[.13,1318]])osc(c,o,{t,a:.004,f:f*v,d:.2,g:.1})}],
 eonw:[0.6,2,0.32,0.25,(c,o,v)=>{o=low(c,o,2400);hiss(c,o,{a:.04,f:600*v,to:1500,q:1.4,d:.32,g:1});osc(c,o,{a:.03,f:320*v,to:500,d:.3,g:.4,vib:8,vr:9});osc(c,o,{f:130,to:62,d:.16,g:.7})}],
 eonwhit:[0.4,2,0.24,0.25,(c,o,v)=>{o=low(c,o,2600);osc(c,o,{f:523*v,to:784,d:.2,g:.5});hiss(c,o,{f:1000*v,to:1900,q:2,d:.14,g:.8});thud(c,o,{f:150*v,d:.08,g:.6})}],
 eonpop:[0.7,2,0.5,0.3,(c,o,v)=>{o=low(c,o,2800);thud(c,o,{f:110*v,d:.28,g:1.5});hiss(c,o,{f:1900*v,to:400,q:.6,d:.26,g:1.2});osc(c,o,{f:720*v,to:170,d:.22,g:.5,type:'triangle'});for(const[t,f]of[[.05,1174],[.1,1568],[.15,1975]])osc(c,o,{t,a:.004,f:f*v,d:.26,g:.1})}],
 eone:[0.35,1,0.24,0.25,(c,o)=>{o=low(c,o,2400);hiss(c,o,{a:.2,f:350,to:1800,q:1.2,d:.06,g:1});osc(c,o,{a:.2,f:180,to:520,d:.05,g:.4})}],
 eonblink:[0.7,2,0.42,0.3,(c,o,v)=>{o=low(c,o,3000);thud(c,o,{f:105,d:.22,g:1.2});hiss(c,o,{f:2200*v,to:420,q:.6,d:.22,g:1.1});osc(c,o,{f:640*v,to:150,d:.18,g:.5});for(const[t,f]of[[.07,1568],[.12,1174],[.18,1975],[.25,1568]])osc(c,o,{t,a:.004,f:f*v,d:.22,g:.08})}],
 eonrc:[1.1,1,0.38,0.35,(c,o)=>{o=low(c,o,2200);hiss(c,o,{a:.95,f:240,to:1700,q:1.2,d:.08,g:1});osc(c,o,{a:.95,f:82,to:247,d:.08,g:.7});osc(c,o,{a:.95,f:164,to:494,d:.08,g:.3,type:'triangle',vib:5,vr:8})}],
 eonr:[1.9,1,0.75,0.5,(c,o)=>{o=low(c,o,2600);thud(c,o,{f:75,d:.9,g:2});hiss(c,o,{f:2400,to:200,q:.5,d:1.3,g:1.3});osc(c,o,{f:440,to:66,d:.7,g:.6});osc(c,o,{f:660,to:99,d:.5,g:.3,type:'triangle'});hiss(c,o,{t:.06,a:.12,f:700,to:1700,q:.9,d:.9,g:.5})}],
 slap:[0.35,3,0.55,0.12,(c,o,v)=>{hiss(c,o,{f:1800*v,to:420,q:.8,d:.09,g:1.5});thud(c,o,{f:180*v,d:.1,g:1.1});hiss(c,o,{t:.03,f:3600,to:1200,q:1,d:.14,g:.5})}],
 hop:[0.35,3,0.34,0.1,(c,o,v)=>{osc(c,o,{f:180*v,to:420*v,d:.11,g:.7,type:'triangle'});hiss(c,o,{a:.02,f:600,to:1900,q:1,d:.12,g:.6})}],
 counter:[0.8,1,0.66,0.25,(c,o)=>{metal(c,o,{f:820,d:.5,g:.5});hiss(c,o,{f:5200,to:1600,q:1.2,d:.1,g:1.2});thud(c,o,{f:140,d:.16})}],
 bite:[0.25,4,0.46,0.06,(c,o,v)=>{hiss(c,o,{f:2600*v,q:3,d:.02,g:1.3});thud(c,o,{f:210*v,d:.06});hiss(c,o,{t:.035,f:1500*v,to:600,q:1,d:.07,g:1})}],
 bell:[1.6,1,0.42,0.4,(c,o)=>{metal(c,o,{f:620,d:1.2,g:.5,p:[1,2,2.4,3,4.5]})}],
 motorbig:[1.1,1,0.6,0.14,(c,o)=>{for(let i=0;i<4;i++)thud(c,o,{t:i*.08,f:110,d:.05,g:1});osc(c,o,{t:.2,a:.2,f:70,to:230,bend:.6,d:.6,g:.8,type:'sawtooth'});osc(c,o,{t:.2,a:.2,f:105,to:345,bend:.6,d:.6,g:.4,type:'square'})}],
 ember:[0.3,4,0.34,0.08,(c,o,v)=>{hiss(c,o,{a:.01,f:1400*v,to:600,q:.8,d:.14,g:1.1});osc(c,o,{f:300*v,to:150,d:.08,g:.4})}],
 stomp:[0.9,2,0.8,0.2,(c,o,v)=>{thud(c,o,{f:80*v,d:.4,g:2});hiss(c,o,{f:1300*v,to:140,q:.5,d:.35,g:1.5,type:'lowpass'});metal(c,o,{f:260*v,d:.3,g:.2})}],
 punch:[0.4,3,0.55,0.12,(c,o,v)=>{thud(c,o,{f:120*v,d:.18,g:1.7});metal(c,o,{f:340*v,d:.14,g:.2});hiss(c,o,{f:1100*v,to:350,q:.8,d:.08,g:1})}],
 jab:[0.25,5,0.5,0.06,(c,o,v)=>{thud(c,o,{f:175*v,d:.08,g:1.5});hiss(c,o,{f:1500*v,to:480,q:.9,d:.06,g:1.2});hiss(c,o,{f:3600,q:2,d:.012,g:.8})}],
 twang:[0.6,2,0.56,0.16,(c,o,v)=>{osc(c,o,{f:150*v,to:110,d:.4,g:.9,type:'triangle',vib:26,vr:17});hiss(c,o,{f:1700,to:700,q:1.4,d:.07,g:1})}],
 cannon:[1,1,0.85,0.3,(c,o)=>{boom(c,o,95,.45,1);osc(c,o,{t:.05,a:.05,f:900,to:1700,bend:.5,d:.45,g:.3})}],
 tick:[0.1,4,0.07,0.03,(c,o,v)=>{metal(c,o,{f:1700*v,d:.05,g:.3,p:[1,1.6,2.3]});thud(c,o,{f:290*v,d:.04,g:.7})}],
 pew:[0.16,4,0.07,0.08,(c,o,v)=>{osc(c,o,{f:1250*v,to:420,d:.09,g:.5,type:'triangle'});hiss(c,o,{f:2900*v,to:1200,q:1.4,d:.08,g:.5})}]};
/* sounds made from real recordings, and how many versions there are. npm run sfx makes the files, tools/sfx/mix.json says how. The recipe above still gives the loudness and the reverb, and plays if a file does not load */
const FILES={eonaa:5,eondraw:3,eonhit:6,meat:4,lasthit:4,eonq:3,eonqhit:3,eonw:2,eonwhit:2,eonpop:2,eone:1,eonblink:2,eonrc:1,eonr:1,eonaa_b:5,eonhit_b:6,eonq_b:3,eonqhit_b:3};for(const n in FILES)if(n.endsWith('_b'))S[n]=S[n.slice(0,-2)]; /* _b is the softer set, picked under Feel */
const fit=(x,lv)=>{let m=0;for(const v of x)m=Math.max(m,Math.abs(v));const k=Math.tanh(1.5);for(let j=0;j<x.length;j++)x[j]=Math.tanh(x[j]/(m||1)*1.5)/k*lv};
const fetched=()=>Promise.all(Object.entries(FILES).map(async([n,many])=>{try{const c=new OfflineAudioContext(1,1,SR),out=await Promise.all(Array.from({length:many},async(_,i)=>{const r=await fetch(`sfx/${n}_${i+1}.ogg`);if(!r.ok)throw 0;const b=await c.decodeAudioData(await r.arrayBuffer());fit(b.getChannelData(0),S[n][2]);return b}));BK[n]=out}catch{}}));
let baking=null;const bake=()=>baking||(baking=(async()=>{for(const n in S)try{const[d,ver,lv,,fn]=S[n],out=[];for(let i=0;i<ver;i++){const c=new OfflineAudioContext(1,Math.ceil(SR*(d+.05)),SR);fn(c,c.destination,ver>1?.94+.12*i/(ver-1):1);const b=await c.startRendering(),x=b.getChannelData(0);let m=0;for(const v of x)m=Math.max(m,Math.abs(v));const k=Math.tanh(2),e=SR*.01;for(let j=0;j<x.length;j++)x[j]=Math.tanh(x[j]/(m||1)*2)/k*lv*Math.min(1,(x.length-j)/e);out.push(b)}BK[n]=out}catch{}await fetched()})());
function wake(){bake();if(ac){if(ac.state!=='running')ac.resume?.();return}try{ac=new AudioContext({latencyHint:'interactive'});const k=ac.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=4;k.attack.value=.002;k.release.value=.12;bus=ac.createGain();bus.connect(k).connect(ac.destination);const v=ac.createConvolver(),n=Math.floor(ac.sampleRate*1.2),b=ac.createBuffer(2,n,ac.sampleRate);for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);let y=0;for(let i=0;i<n;i++){const t=i/n;y+=(Math.random()*2-1-y)*(.75-.6*t);x[i]=y*Math.pow(1-t,3.2)}}v.buffer=b;wet=ac.createGain();wet.gain.value=.8;wet.connect(v).connect(bus)}catch{ac=null}}
/* names that share a recipe */
const AS={motorup:'motorbig'};
function play(n,at,rate=1,k=1){n=AS[n]||n;const other=n+(window.Juice?Juice.P.snd:'');if(other!==n&&BK[other])n=other;if(!ac||!vol||!BK[n]||!BK[n].length)return null;const t=ac.currentTime;if(t-(heard[n]??-1)<(S[n][2]<.1?.07:.02))return null;if(at){const d=Math.hypot(at.x-ear.x,at.y-ear.y);if(d>2600)return null;k/=1+(d/1000)**2}heard[n]=t;const bs=BK[n],s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();s.buffer=bs[Math.floor(Math.random()*bs.length)];s.playbackRate.value=rate*(bs.length>1?rnd(.98,1.02):1);if(at)p.pan.value=Math.max(-.7,Math.min(.7,(at.x-ear.x)/1500));g.gain.value=k*(vol/100)**1.5*2;s.connect(g).connect(p).connect(bus);const e=ac.createGain();e.gain.value=S[n][3];p.connect(e).connect(wet);s.start();return s}
return{wake,play,bake,BK,names:Object.keys(S),set vol(v){vol=v},set ear(v){ear=v}}})();
