'use strict';
/* shapes as distances: below 0 is inside. y goes up */
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,ramp=(a,b,t)=>clamp((t-a)/(b-a)),FAR=1e4;
const dice=seed=>{let s=Math.floor(seed*7919+13)>>>0||1;return(a=0,b=1)=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return a+((t^t>>>14)>>>0)/4294967296*(b-a);};};
const smin=(a,b,k)=>{if(k<=0)return Math.min(a,b);const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);};
/* a round thing drawn by hand: a bit uneven, with nicks that rise slowly and drop at once */
function round(x,y,r,{s=1,rot=0,seed=1,nicks=2,deep=.08,uneven=.045}={}){const g=dice(seed),a=g(0,TAU),b=g(0,TAU),N=[];for(let i=0;i<nicks;i++)N.push([g(0,TAU),g(.3,.75),deep*g(.5,1.3),g()<.5?-1:1]);const c=Math.cos(rot),q=Math.sin(rot);
  return(X,Y)=>{const dx=X-x,dy=Y-y,u=(dx*c+dy*q)/s,v=-dx*q+dy*c,l=Math.hypot(u,v);if(l>r*1.7)return l-r;const t=Math.atan2(v,u);let k=1+uneven*Math.sin(2*t+a)+uneven*.6*Math.sin(3*t+b);for(const[p,w,h,d]of N){const m=((d*(t-p))%TAU+TAU)%TAU;if(m<w)k+=h*(m/w)**1.6;}return l-r*k;};}
/* a stroke along points [x,y,r]. The radius may go below 0: there it is broken */
function stroke(P){return(X,Y)=>{let m=FAR;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],vx=b[0]-a[0],vy=b[1]-a[1],l=vx*vx+vy*vy||1,t=clamp(((X-a[0])*vx+(Y-a[1])*vy)/l),r=mix(a[2],b[2],t),d=Math.hypot(X-a[0]-vx*t,Y-a[1]-vy*t)-r;if(r>.3&&d<m)m=d;}return m;};}
const along=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const bend=(x0,y0,x1,y1,x2,y2,w,n=14)=>along(n,t=>{const q=1-t;return[q*q*x0+2*q*t*x1+t*t*x2,q*q*y0+2*q*t*y1+t*t*y2,w(t)];});
function poly(P){return(X,Y)=>{let d=FAR**2,s=1;for(let i=0,j=P.length-1;i<P.length;j=i++){const ex=P[j][0]-P[i][0],ey=P[j][1]-P[i][1],wx=X-P[i][0],wy=Y-P[i][1],t=clamp((wx*ex+wy*ey)/(ex*ex+ey*ey||1)),bx=wx-ex*t,by=wy-ey*t;d=Math.min(d,bx*bx+by*by);const a=Y>=P[i][1],b=Y<P[j][1],c=ex*wy>ey*wx;if((a&&b&&c)||(!a&&!b&&!c))s=-s;}return s*Math.sqrt(d);};}
/* pointed at both ends, fattest at `at` */
const leaf=(x0,y0,x1,y1,w,{at=.35,curl=0,foot=0}={})=>{const dx=x1-x0,dy=y1-y0;return bend(x0,y0,(x0+x1)/2-dy*curl,(y0+y1)/2+dx*curl,x1,y1,t=>w*(t<at?mix(foot,1,(t/at)**.7):((1-t)/(1-at))**.9),12);};
/* paint: L = [{f, col}] over each other, on the grid of an ImageData. Every f(x,y) is a distance */
function paint(c,w,h,scale,ox,oy,L){const I=c.createImageData(w,h),D=I.data,px=1/scale;const G=L.map(l=>{const a=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)a[j*w+i]=l.f((i+.5-ox)*px,(oy-j-.5)*px,i,j);return a;});const C=L.map(l=>{const n=parseInt(l.col.slice(1),16);return[n>>16,n>>8&255,n&255];});
  for(let k=0;k<w*h;k++){let r=0,g=0,b=0,a=0;for(let n=0;n<L.length;n++){const v=clamp(.5-G[n][k]*scale);if(v<=0)continue;const z=C[n];r=mix(r,z[0],v);g=mix(g,z[1],v);b=mix(b,z[2],v);a=a+(1-a)*v;}if(a>0){D[k*4]=r;D[k*4+1]=g;D[k*4+2]=b;D[k*4+3]=a*255;}}c.putImageData(I,0,0);}
