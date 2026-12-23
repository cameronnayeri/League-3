# finds the hair on texture.png and writes hair.png: white where it may turn white at a full combo. His brows and belt are just as dark, so color alone cannot tell.
# Run after a new texture.png or uv.npy, before anim.py
from glb import *; from PIL import Image, ImageFilter
g=G('source.glb'); p=g.j['meshes'][0]['primitives'][0]; at=p['attributes']; I=g.get(p['indices']).ravel(); names=[g.j['nodes'][i]['name'] for i in g.j['skins'][0]['joints']]
P=g.get(at['POSITION'])[I]; J=g.get(at['JOINTS_0'])[I]; W=g.get(at['WEIGHTS_0'])[I]; uv=np.load('uv.npy'); T=np.array(Image.open('texture.png').convert('RGB')).astype(int); S=len(T)
is_=lambda f:np.array([f(n) for n in names])[J]*W
tuft=is_(lambda n:n.startswith('antenna')).sum(1)>.5; head=is_(lambda n:n=='head' or n.startswith('antenna')).sum(1)>.5
front=P[head&~tuft][:,2].max(); dark=(T.max(2)<95)&(T.max(2)-T.min(2)<26); M=np.zeros((S,S),bool); FULL=np.zeros((S,S),bool)
for t in range(0,len(I),3):
    if not head[t:t+3].all(): continue
    q=uv[t:t+3]*S; lo=np.maximum(np.floor(q.min(0)).astype(int)-1,0); hi=np.minimum(np.ceil(q.max(0)).astype(int)+2,S); gx,gy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5)
    d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(d)<1e-9: continue
    b=((gx-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(gy-q[0,1]))/d; c=((q[1,0]-q[0,0])*(gy-q[0,1])-(gx-q[0,0])*(q[1,1]-q[0,1]))/d; a=1-b-c; e=-.02
    at3=a[...,None]*P[t]+b[...,None]*P[t+1]+c[...,None]*P[t+2]; ok=(a>e)&(b>e)&(c>e); r=np.s_[lo[1]:hi[1],lo[0]:hi[0]]
    if tuft[t:t+3].all(): M[r]|=ok; continue
    x,y,z=at3[...,0],at3[...,1],at3[...,2]; brow=(z>front-14)&(np.abs(x)<15.6)&(y<169.5)
    M[r]|=ok&dark[r]&~brow&(y>147)
m=Image.fromarray((M*255).astype('u1')).filter(ImageFilter.MaxFilter(3)); m.save('hair.png'); print(M.sum(),'hair pixels', np.median(T[M],0))
