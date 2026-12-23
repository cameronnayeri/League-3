/* dust thrown out of the ground. f: the push, as a direction on the screen */
const DUST={pal:['#e0d6c3','#a2937f'],small:{end:12},big:{end:23}};
function dust(d,{f=[.42,.9],seed=7,big=false}={}){
  /* an angle: the way of the push on the screen. Dust always goes up as well, and never quite straight */
  if(typeof f==='number'){const c=Math.cos(f);f=[(Math.abs(c)<.05?.22:c*.72),.86+.22*Math.sin(f)];}
  if(!big)return burst(d,{f,seed});
  /* the big one is more parts, one after the other: blades first, the cloud, then two small clouds that the first one throws to the sides, and a ring on the street */
  const when=[0,1,2,2.8,3.4,3.9,4.4,4.9,5.4,5.9,6.3,6.7,7.1,7.1,7.6,7.6,8.1,8.1,8.7,8.7,9.4,9.4,10.3,10.3],[LIT,DIM]=DUST.pal,g=dice(seed+5),side=f[0]<0?-1:1,L=[],move=(P,k,ox,oy)=>P.map(l=>({col:l.col,f:(x,y)=>l.f((x-ox)/k,(y-oy)/k)*k}));
  const t=d-1;if(t>=0&&t<4){const R=[130,215,250,268,276,280][t],w=[34,24,15,10,6,3][t],N=[],open=[0,.25,.5,.75,1.1,1.3][t],r=dice(seed+8),gaps=[r(0,TAU),r(0,TAU),r(0,TAU)],flat=(x,y)=>{const Y=(y+6)/.62,l=Math.hypot(x,Y),a=Math.atan2(Y,x);let v=1;for(const q of gaps){const e=Math.abs(((a-q+Math.PI*3)%TAU)-Math.PI);v=Math.min(v,(e-open)/.5);}return(Math.abs(l-R)-w*clamp(v,-1,1)*(1+.3*Math.sin(a*3+seed)))*.7;};L.push({col:DIM,f:flat});}
  const s=d-3;for(const q of [-1,1]){const e=(q===side?s:s-1);if(e>=0){const i=Math.min(11,e*.8);if(i<11)L.push(...move(burst(e<3?Math.floor(e):i,{f:[q,.42],seed:seed+20+q}),q===side?.62:.5,q*(q===side?70:58),-10));}}
  const fl=Math.hypot(...f),a0=Math.atan2(f[1],f[0]),B=[];if(d<8)for(const[a,l,w,j]of [[.2,424,58,0],[-.3,440,62,0],[.56,330,44,0],[-.72,372,46,1]]){const e=d-j;if(e<0)continue;const k=[.42,.86,1,1.04,1.06,1.07,1.08,1.08][e],from=[0,0,.06,.24,.46,.64,.78,.88][e],a1=a0+a*side+g(-.08,.08),X=Math.cos(a1),Y=Math.max(.12,Math.sin(a1)),ln=l*g(.9,1.1);B.push([X*ln*from*k,Y*ln*from*k,X*ln*k,Y*ln*k,w*[.8,1,.95,.8,.6,.42,.26,.14][e]]);}
  if(B.length){const S=B.map(([x,y,X,Y,w])=>stroke(leaf(x,y,X,Y,w,{at:d<3?.3:.22,foot:d<3?.8:0,curl:-.09*side}))),all=(x,y)=>{let v=FAR;for(const q of S)v=smin(v,q(x,y),d<3?18:0);return v-(d<3?0:0);};L.push({col:DIM,f:all},{col:LIT,f:(x,y)=>Math.max(all(x,y),all(x+side*2,y-9))});}
  L.push(...move(burst(when[Math.min(23,d)],{f,seed}),1.32,0,0));return L;}
function burst(d,{f=[.42,.9],seed=1}={}){const g=dice(seed),fl=Math.hypot(...f),u=[f[0]/fl,f[1]/fl],side=u[0]<0?-1:1,at=(a,b)=>[u[0]*a-u[1]*b*side,u[1]*a+u[0]*b*side],[LIT,DIM]=DUST.pal,rot=Math.atan2(u[1],u[0]),X=x=>x*side,pick=L=>{const i=Math.min(L.length-1,Math.floor(d)),j=Math.min(L.length-1,i+1);return mix(L[i],L[j],d-i);};
  /* 1. the seed: one pointed piece that already leans the way it will go */
  if(d>=12)return[];if(d<1){const t=at(100,0),m=at(48,9),n=at(40,-13);return[{col:DIM,f:poly([[X(-46),0],[X(-34),10],[X(-20),12],m,t,n,[X(24),16],[X(22),0]])},{col:LIT,f:poly([[X(-38),6],[X(-18),9],[m[0]+X(2),m[1]-3],[t[0]-u[0]*5,t[1]-u[1]*5],at(34,-2),[X(2),14],[X(-10),5]])}];}
  /* 2. lumps. Full in the third drawing, after that they only creep. out: the way each is thrown, its far edge is what lasts */
  const grow=pick([0,.58,.84,.97,1.04,1.08,1.11,1.125,1.135,1.14,1.145,1.15]);
  const J=[{a:196,b:8,r:78,s:1.2,out:0,from:3.2,arc:[1.62,-1.3]},{a:94,b:-64,r:50,s:1.15,out:-.85,from:3.7,arc:[1.75,-1.2]},{a:88,b:52,r:44,s:1.28,out:.95,from:2.6,arc:[1.5,-1.0]}].map((j,i)=>{const a=j.a*g(.95,1.06),b=j.b*g(.92,1.1),r=j.r*g(.95,1.07),[x,y]=at(a*grow,b*(.6+.4*grow)),R=r*(.66+.34*grow);return{...j,i,x,y:Math.max(y,R*.6),R,w:rot+j.out*side,seed:seed*10+i};});
  const[A,B,C]=J,lump=(j,m=1,dx=0,dy=0)=>round(j.x+dx,j.y+dy,j.R*m,{s:j.s,rot,seed:j.seed,nicks:3,deep:.085}),w=x=>X(x)*(.55+.45*grow);
  const foot=poly([[w(-66),0],[w(-58),12],[w(-62),20],[C.x-X(C.R*.75),C.y],[A.x-X(A.R*.6),A.y],[A.x+X(A.R*.7),A.y],[B.x+X(B.R*.85),B.y],[w(74),0]]),F=[lump(A),lump(B),lump(C),foot],body=(x,y)=>Math.min(F[0](x,y),F[1](x,y),F[2](x,y),F[3](x,y));
  /* the lit side of each lump: the dim tone is left low and between them */
  const la=lump(A,.97,0,A.R*.08),lb=lump(B,.92,X(3),B.R*.18),lc=lump(C,.9,-X(3),C.R*.16),da=lump(B,1.03),db=lump(C,1.03),lit=(x,y)=>{const b=lb(x,y),c=lc(x,y);return Math.min(b,Math.max(c,-da(x,y)),Math.max(la(x,y),-Math.min(da(x,y),db(x,y))));};
  /* 3. what will last: the far edge of every lump, curled in at its ends, on necks that meet. It is there from the start, hidden in the body */
  const m=pick([0,0,0,1.4,1.12,.9,.72,.56,.42,.31,.21,.12]),less=pick([0,0,0,0,0,.2,.9,2,3.1,3.4,2.6,1.6]),W=v=>v*m-less,K=[];
  const hook=(j,big,p)=>{const less=1-.62*ramp(6,11,d),a=j.arc[0]*g(.88,1.1)*less,b=j.arc[1]*g(.85,1.15)*less,th=j.R*.34*big;K.push(stroke(along(22,t=>{const v=mix(a,b,t)*side,e=Math.abs(t-p)/(t<p?p:1-p),R=j.R*(1.02-.1*e**3)-th*.8*m*(1-e*.6);return[j.x+Math.cos(j.w+v)*R*j.s,j.y+Math.sin(j.w+v)*R,W(th*(1-e**1.25)**1.15)];})));const v=mix(a,b,p)*side;return[j.x+Math.cos(j.w+v)*j.R*.8*j.s,j.y+Math.sin(j.w+v)*j.R*.8];};
  const ha=hook(A,1.2,.74),hb=hook(B,1.25,.3),hc=hook(C,1,.7),hub=[mix(C.x,B.x,.6),mix(A.y,B.y,.5)],low=[mix(hub[0],w(0),.5),mix(hub[1],B.y,.7)],end=[w(-6),4],barb=(f,n)=>{const e=dice(seed*9+n),p=e(.25,.4),q=e(.6,.75);return t=>{let v=f(t);for(const o of [p,q]){const k=(t-o)/.13;if(k>0&&k<1&&v>0)v+=6*m*(1-k)**1.5;}return v;};},waist=(a,b,c)=>t=>W(t<.5?mix(a,b,1-(1-2*t)**1.8):mix(b,c,(2*t-1)**1.8));
  K.push(stroke(bend(...ha,A.x+X(A.R*.25),A.y-A.R*.5,...hub,barb(waist(24,13-15*ramp(7,9.4,d),18-7*ramp(7,10,d)),1))));K.push(stroke(bend(...hub,hub[0]-X(14),mix(hub[1],low[1],.5),...low,waist(18,10-7*ramp(7,9,d),15))));K.push(stroke(bend(...low,B.x-X(B.R*.6),low[1]+B.R*.55,...hb,barb(waist(14,6,20),2))));K.push(stroke(bend(...hub,C.x+X(C.R*.9),hub[1]+4,...hc,barb(waist(15,5,13),3))));K.push(stroke(bend(...low,low[0]+X(2),low[1]*.5,...end,t=>W(17*(1-t)**.8))));
  /* small torn teeth on the sides, all pointing back to where the push came from */
  for(const[x,y,q,l,wd]of [[A.x+X(A.R*.1),A.y+A.R*.1,2.6,34,8],[hub[0]+X(10),hub[1]+10,-.5,30,7],[mix(hub[0],C.x,.5),mix(hub[1],C.y,.4),-2,26,6],[mix(low[0],B.x,.5),low[1]+B.R*.2,-1.8,24,6]]){const z=side>0?q:Math.PI-q;K.push(stroke(along(5,t=>[x+Math.cos(z)*l*t,y+Math.sin(z)*l*t,W(wd*(1-t))])));}
  const web=38*Math.min(1,m*1.1),keep=(x,y)=>{let v=FAR;for(const k of K)v=smin(v,k(x,y),web);return v;};
  /* 4. bites: round, very unequal, from behind and below. They take everything that does not last */
  const bites=[];for(const j of J){const k=ramp(j.from-1,j.from+3.2,d);if(k>0){const e=1-(1-k)**1.8,off=mix(1.4,.1,e),z=j.w;bites.push(round(j.x-Math.cos(z)*j.R*off,j.y-Math.sin(z)*j.R*off,j.R*mix(.3,1.15,e),{s:j.s,rot,seed:j.seed+50,nicks:3,deep:.1}));}}
  for(const[i,q]of [[-96,34,-40,52,40,2],[34,-24,44,14,54,2.3],[-60,-20,-22,20,54,3],[96,130,64,104,44,2.6],[150,140,104,128,40,3.2],[-70,120,-44,110,50,3.4]].entries()){const[x0,y0,x1,y1,r,t]=q,k=ramp(t-.6,t+3.4,d);if(k>0){const e=1-(1-k)**1.7;bites.push(round(X(mix(x0,x1,e)),mix(y0,y1,e),r*g(.9,1.15)*mix(.3,1.2,e),{seed:seed*30+i,nicks:3,deep:.1}));}}
  const bit=(x,y)=>{let v=FAR;for(const b of bites)v=Math.min(v,b(x,y));return v;};
  /* torn edges: teeth that all point back along the push */
  const tear=(x,y)=>{const a=x*u[0]+y*u[1],b=y*u[0]-x*u[1],k=a/34+.6*Math.sin(b/21+seed*3),n=Math.floor(k),h=Math.sin(n*12.9+Math.round(b/40)*78.2+seed)*43758.5;return h-Math.floor(h)>(d<4?.78:.86)?teeth*(k-n)**2:0;},teeth=(d<4?6:5)*Math.min(1,m||.9);
  const solid=(x,y)=>{let v=raw(x,y);return v<9&&v>-9?v+tear(x,y):v;};
  const raw=(x,y)=>{let v=d<7?body(x,y):FAR;if(v<20&&bites.length)v=Math.max(v,-bit(x,y));if(d>=3)v=Math.min(v,d<5?Math.max(keep(x,y),body(x,y)-(d-3)*4):keep(x,y));return y<0?Math.max(v,-y):v;};
  const o=pick([0,0,7,11,13,12,10,7.5,4.5,2.6,1.4,.8]);
  const bright=(x,y)=>{const v=solid(x,y);if(v>1)return v;const s=Math.max(v,solid(x-X(o*.35),y-o));return d<6?Math.max(s,Math.min(lit(x,y),d>=4?keep(x,y)+o*.4:FAR)):s;};
  /* 5. scraps: bits that broke off stay where they were and get thinner */
  const Z=[];if(d>=4){const s=pick([0,0,0,0,1,1.1,1,.85,.7,.52,.36,.22]);for(const[a,b,l,wd,r]of [[30,70,74,7,1.05],[-6,62,24,4,.8],[40,-104,24,4,2.2],[148,-96,20,3.5,1.9],[60,96,14,3,.4],[250,70,16,3,2.8],[120,-40,12,3,1]]){const[x,y0]=at(a*g(.9,1.1),b*g(.9,1.1)),y=Math.max(8,y0),q=side>0?r:Math.PI-r,c=Math.cos(q)*l*s*.5,e=Math.sin(q)*l*s*.5;Z.push(stroke(leaf(x-c,y-e,x+c,y+e,wd*s,{curl:l>60?.3:.2})));}}
  const bits=(x,y)=>{let v=FAR;for(const z of Z)v=Math.min(v,z(x,y));return v;};
  return[{col:DIM,f:(x,y)=>Math.min(solid(x,y),bits(x,y))},{col:LIT,f:(x,y)=>Math.min(bright(x,y),bits(x,y)+1.4)}];}
