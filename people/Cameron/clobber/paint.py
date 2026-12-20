from glb import *; import sys
g=G('source.glb'); j=g.j; p=j['meshes'][0]['primitives'][0]; A=p['attributes']; P=g.get(A['POSITION']); J=g.get(A['JOINTS_0']); W=g.get(A['WEIGHTS_0']); I=g.get(p['indices']).reshape(-1,3); sk=j['skins'][0]['joints']; N=[j['nodes'][i]['name'] for i in sk]
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
RED,RED2,BLUE,SKIN,HAIR,WHITE,GOLD,BOW,SOLE=map(hx,['#d63a26','#a3241b','#2f45c9','#c79a78','#4a3428','#f3ece6','#e8b24a','#7d68bd','#2b3350'])
key={};w=np.array([key.setdefault(tuple(np.round(v,2)),len(key)) for v in P]); par=list(range(len(key)))
def f(a):
    while par[a]!=a: a=par[a]
    return a
for t in w[I]:
    for a in t[1:]: par[f(a)]=f(t[0])
root=np.array([f(w[t[0]]) for t in I]); size={c:(root==c).sum() for c in set(root)}; main=max(size,key=size.get)
pos,jn,wt,col=[],[],[],[]
L=np.array([.35,.75,.6]); L/=np.linalg.norm(L)
for t,c in zip(I,root):
    V=P[t]; m=V.mean(0); x,y,z=abs(m[0]),m[1],m[2]; n=np.cross(V[1]-V[0],V[2]-V[0]); n/=np.linalg.norm(n)+1e-9
    b={}
    for i in t:
        for k in range(4): b[N[J[i][k]]]=b.get(N[J[i][k]],0)+W[i][k]
    b=max(b,key=b.get); lo=P[I[root==c]].reshape(-1,3)
    if c!=main:
        if 'antenna' in b: k=HAIR
        elif lo[:,1].min()>130: k=BOW
        elif lo[:,1].min()>110: k=WHITE
        elif lo[:,1].max()>40: k=SKIN
        else: k=SOLE if n[1]<-.6 and y<6 else WHITE
    elif y>146 or b=='head': k=SKIN if x>15 or (z>14 and y<172 and not(z<24 and y>166)) or y<152 else HAIR
    elif b.startswith('hand'): k=BLUE
    elif b.startswith('fore'): k=BLUE if x>44 else RED
    elif b.startswith('cape'): k=RED if n[2]<.15 or x>24 else RED2
    elif b.startswith(('arm','shoulder')): k=RED
    elif b.startswith(('leg','shin')) or y<112.8: k=WHITE if z>-3 and x<29 and not(z<4 and y>100) else RED
    elif 112.5<y<121.2: k=GOLD if x<15 and z>3 else RED
    elif x<13.5 and z>10: k=SKIN
    elif y>140 and x<9: k=SKIN
    else: k=RED
    s=.74+.3*max(0,n@L)+.04*n[1]; q=np.clip(k*s,0,1); q=q*(np.array([1,.96,.97]) if s<.85 else 1)
    q=np.where(q<=.04045,q/12.92,((q+.055)/1.055)**2.4)   # vertex colours are stored linear
    for i in t: pos.append(P[i]); jn.append(J[i]); wt.append(W[i]); col.append(q)
hd=N.index('head')
def add(tri,k):
    q=hx(k); q=((q+.055)/1.055)**2.4
    for v in tri: pos.append(v); jn.append([hd,0,0,0]); wt.append([1,0,0,0]); col.append(q)
def quad(a,b,c,d,k): add((a,b,c),k); add((a,c,d),k)
# eyes, brows and half a smile, a hair in front of the face
tris=P[I[(root==main)]]
def zat(x,y):
    best=-99
    for a,b,c in tris:
        d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-6: continue
        u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d; v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d
        if min(u,v,1-u-v)>=-1e-3: best=max(best,u*a[2]+v*b[2]+(1-u-v)*c[2])
    return best
F=lambda x,y,o=.7:[x,y,zat(x,y)+o]
for s in(-1,1):
    quad(F(3*s,158.5),F(9.5*s,159),F(9.5*s,163.5),F(3*s,162),'#f6f0e8'); quad(F(4.2*s,158.5,1.1),F(7.4*s,158.8,1.1),F(7.4*s,163,1.1),F(4.2*s,162.3,1.1),'#1d1a2a')
    quad(F(2.4*s,162.4,1.3),F(10.8*s,165,1.3),F(10.8*s,167,1.3),F(2.4*s,164.6,1.3),'#3a281e')
quad(F(-5,149.6,.9),F(4,148.8,.9),F(6.5,151.6,.9),F(-4,150.6,.9),'#5b2a26')
pos,jn,wt,col=[np.array(q) for q in(pos,jn,wt,col)]
n=np.cross(pos[1::3]-pos[0::3],pos[2::3]-pos[0::3]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; nor=np.repeat(n,3,0)
np.savez('painted.npz',pos=pos.astype('f4'),jn=jn.astype('u1'),wt=wt.astype('f4'),col=col.astype('f4'),nor=nor.astype('f4')); print(len(pos)/3,'tris')
