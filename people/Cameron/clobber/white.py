# finds the hair and the gloves on texture.png and writes white.png: what turns white at a full combo. His brows and belt are as dark as his hair and his boots as blue as his gloves, so color alone cannot tell.
# Red: turns white. Green: how bright that part is in the picture, so its light and dark stay when it is white (read in gfx.js).
# Run after a new texture.png or uv.npy, before anim.py
from glb import *; from PIL import Image, ImageFilter; from scipy.ndimage import label
g=G('source.glb'); p=g.j['meshes'][0]['primitives'][0]; at=p['attributes']; I=g.get(p['indices']).ravel(); names=[g.j['nodes'][i]['name'] for i in g.j['skins'][0]['joints']]
P=g.get(at['POSITION'])[I]; J=g.get(at['JOINTS_0'])[I]; W=g.get(at['WEIGHTS_0'])[I]; uv=np.load('uv.npy'); T=np.array(Image.open('texture.png').convert('RGB')).astype(int); S=len(T)
is_=lambda f:np.array([f(n) for n in names])[J]*W
# the two tufts are loose pieces of the model: every triangle of a piece that hangs on a tuft bone is hair
_,at1=np.unique(P.round(3),axis=0,return_inverse=True); at1=at1.ravel(); tri=at1.reshape(-1,3); top=np.arange(at1.max()+1)
while True:
    was=top.copy(); low=top[tri].min(1)
    for c in range(3): np.minimum.at(top,tri[:,c],low)
    if (top==was).all(): break
piece=top[at1]; most=is_(lambda n:n.startswith('antenna')).sum(1)>.5; tuft=np.isin(piece,[p for p in np.unique(piece[most]) if (piece==p).sum()<300])
head=is_(lambda n:n=='head' or n.startswith('antenna')).sum(1)>.5
front=P[head&~tuft][:,2].max(); hand=is_(lambda n:n[:4] in ('hand','fore')).sum(1)>.5; red=T[...,0]>T[...,2]*1.05; dark=(T.max(2)<95)&(T.max(2)-T.min(2)<26); M=np.zeros((S,S),bool); GL=np.zeros((S,S),bool); TU=np.zeros((S,S),bool)
for t in range(0,len(I),3):
    if not head[t:t+3].all() and not tuft[t:t+3].all() and not hand[t:t+3].all(): continue
    q=uv[t:t+3]*S; lo=np.maximum(np.floor(q.min(0)).astype(int)-1,0); hi=np.minimum(np.ceil(q.max(0)).astype(int)+2,S); gx,gy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5)
    d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(d)<1e-9: continue
    b=((gx-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(gy-q[0,1]))/d; c=((q[1,0]-q[0,0])*(gy-q[0,1])-(gx-q[0,0])*(q[1,1]-q[0,1]))/d; a=1-b-c; e=-.02
    at3=a[...,None]*P[t]+b[...,None]*P[t+1]+c[...,None]*P[t+2]; ok=(a>e)&(b>e)&(c>e); r=np.s_[lo[1]:hi[1],lo[0]:hi[0]]
    if hand[t:t+3].all(): GL[r]|=ok&~red[r]; continue
    if tuft[t:t+3].all(): TU[r]|=ok; continue
    x,y,z=at3[...,0],at3[...,1],at3[...,2]; brow=(z>front-14)&(np.abs(x)<15.6)&(y<169.5)
    M[r]|=ok&dark[r]&~brow&(y>147)
def clean(m):  # no specks
    n,_=label(m); k=np.bincount(n.ravel()); k[0]=0; m=(k>S*S//8000)[n]; return np.array(Image.fromarray((m*255).astype('u1')).filter(ImageFilter.MaxFilter(3)))>0
out=np.zeros((S,S,3),'u1')
for n,m in (('gloves',clean(GL)),('hair',clean(M)|(np.array(Image.fromarray((TU*255).astype('u1')).filter(ImageFilter.MaxFilter(3)))>0))): b=int(np.percentile(T[m].max(1),75)); out[m]=[255,b,0]; print(n,m.sum(),'pixels, brightness',b)
Image.fromarray(out).save('white.png')
