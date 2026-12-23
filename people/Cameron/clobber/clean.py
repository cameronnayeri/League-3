# makes texture.png out of a painted picture with the same layout: python3 clean.py picture.png. Then run white.py and anim.py
# A repaint never keeps every edge in place, so a piece of the picture catches some of its neighbour: red coat on his hair. This
# 1. gives each piece its own color back along its edge, and paints the empty space around it, so nothing leaks in from far away either
# 2. blends the step in the middle of his body, where the left and the right half are painted apart
import sys; from glb import *; from PIL import Image; from scipy.ndimage import distance_transform_edt as far; from scipy.spatial import cKDTree
S=2048; g=G('source.glb'); p=g.j['meshes'][0]['primitives'][0]; at=p['attributes']; I=g.get(p['indices']).ravel(); P=g.get(at['POSITION'])[I]; uv=np.load('uv.npy')
THIN,k=(169,306,307,308,954,1014),1015*3  # triangles of his hair that are hairlines or badly stretched on the picture, and the one beside them
T=np.array(Image.open(sys.argv[1]).convert('RGB').resize((S,S),Image.LANCZOS)).astype('f4')
# which piece of the picture each spot belongs to, and where it sits on his body
_,w=np.unique((uv*S).round(1),axis=0,return_inverse=True); w=w.ravel().reshape(-1,3); top=np.arange(w.max()+1)
while True:
    was=top.copy(); low=top[w].min(1)
    for c in range(3): np.minimum.at(top,w[:,c],low)
    if (top==was).all(): break
isle=top[w[:,0]]; own=np.full((S,S),-1); used=np.zeros((S,S),bool); pos=np.zeros((S,S,3),'f4')
for t in range(0,len(I),3):
    q=uv[t:t+3]*S; lo=np.maximum(np.floor(q.min(0)).astype(int)-1,0); hi=np.minimum(np.ceil(q.max(0)).astype(int)+2,S); gx,gy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5)
    d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(d)<1e-9: continue
    b=((gx-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(gy-q[0,1]))/d; c=((q[1,0]-q[0,0])*(gy-q[0,1])-(gx-q[0,0])*(q[1,1]-q[0,1]))/d; a=1-b-c; ok=(a>=-1e-6)&(b>=-1e-6)&(c>=-1e-6); r=np.s_[lo[1]:hi[1],lo[0]:hi[0]]
    own[r][ok]=isle[t//3]; used[r][ok]=t//3 not in THIN; pos[r][ok]=(a[...,None]*P[t]+b[...,None]*P[t+1]+c[...,None]*P[t+2])[ok]
# 1. the edges
EDGE=6; fixed=0; tint=lambda c:c/(c.sum(-1,keepdims=True)+24); old=T.copy()
for i in np.unique(own[own>=0]):
    m=own==i; ys,xs=np.where(m); r=np.s_[max(ys.min()-9,0):ys.max()+10,max(xs.min()-9,0):xs.max()+10]; m=m[r]; d=far(np.pad(m,1))[1:-1,1:-1]; deep=d>min(EDGE,d.max()*.6)
    _,(jy,jx)=far(~deep,return_indices=True); C=T[r]; inner=C[jy,jx]; away=far(~m); _,(oy,ox)=far(~(~m&(away>4)),return_indices=True); out=old[r][oy,ox]; gap=lambda a,b:np.abs(tint(a)-tint(b)).sum(2)
    bad=m&~deep&(gap(C,inner)>.13)&(gap(out,inner)>.2)&(gap(C,out)<gap(inner,out)*.85); fixed+=bad.sum(); C[bad]=inner[bad]
    core=d>min(3,d.max()*.4); _,(jy,jx)=far(~core,return_indices=True); rim=m&~core; C[rim]=C[jy,jx][rim]  # the last few pixels are always a mix of both sides
q=uv[k:k+3]*S; yy,xx=np.mgrid[:S,:S]+.5; side=[(q[(c+1)%3,0]-q[c,0])*(yy-q[c,1])-(q[(c+1)%3,1]-q[c,1])*(xx-q[c,0]) for c in range(3)]; hairy=np.all(np.array(side)>0,0)|np.all(np.array(side)<0,0); m=far(~hairy)<3
skin=T.max(2)-T.min(2)>16; off=far(~skin); _,(jy,jx)=far(off<4,return_indices=True); m&=(own==isle[k//3])&(off<4); T[m]=T[jy,jx][m]  # and no skin in that hair
print(fixed,'spots along the edges')
# 2. the middle: both halves meet in the color between them, fading out over WIDE units
WIDE=16; X=pos[...,0]; on=own>=0; half=np.zeros((S,S))  # 1 his left half, -1 his right, 0 a piece that goes across
for i in np.unique(own[on]): m=own==i; l=(X[m]>0).mean(); half[m]=1 if l>.95 else -1 if l<.05 else 0
mid=(half!=0)&(np.abs(X)<WIDE); E=mid&(np.abs(X)<1.2)
def cell(s):  # color right beside the middle, on one side
    m=E&(half==s); return pos[m][:,1:],T[m]
(pl,cl),(pr,cr)=cell(1),cell(-1); tl,tr=cKDTree(pl),cKDTree(pr)
R=2.2; ys=np.unique(np.r_[pl,pr].round(0),axis=0); dl,il=tl.query(ys,k=24,distance_upper_bound=R*2); dr,ir=tr.query(ys,k=24,distance_upper_bound=R*2)
pick=lambda c,i,n:np.array([np.median(c[a[a<n]],0) if (a<n).any() else [np.nan]*3 for a in i]); a,b=pick(cl,il,len(pl)),pick(cr,ir,len(pr)); step=b-a; good=~np.isnan(step).any(1)&(np.abs(step).max(1)<60); ys,step=ys[good],step[good]
tree=cKDTree(ys); d,i=tree.query(ys,k=min(40,len(ys))); wt=np.exp(-(d/5)**2)[...,None]; step=(step[i]*wt).sum(1)/wt.sum(1)
m=mid; q=pos[m]; d,i=tree.query(q[:,1:],k=6); wt=np.exp(-(d/3)**2)[...,None]+1e-9; s=(step[i]*wt).sum(1)/wt.sum(1); fade=np.clip(1-np.abs(q[:,0])/WIDE,0,1); fade=fade*fade*(3-2*fade)*np.clip(1-(d[:,0]-2)/5,0,1); T[m]+=s*(half[m]*.5*fade)[:,None]
print('middle: step up to',np.abs(step).max().round())
# the hairline triangles: a graphics card reads them from a tiny copy of the picture, where they are mixed with the coat beside them (the red mark). Each gets one calm spot of the hair near it
side=np.zeros((S,S),bool); side[1:]|=own[1:]!=own[:-1]; side[:,1:]|=own[:,1:]!=own[:,:-1]; calm=used&(far(~side)>20)&(T.max(2)-T.min(2)<16)&(T.max(2)<95)&(pos[...,1]>160)
for t in THIN:
    q=uv[t*3:t*3+3]
    if np.ptp(q,0).max()*S<3: continue
    ys,xs=np.where(calm); n=((pos[ys,xs]-P[t*3:t*3+3].mean(0))**2).sum(1).argmin(); uv[t*3:t*3+3]=(np.array([xs[n],ys[n]])+[[.2,.2],[.8,.2],[.2,.8]])/S; print('triangle',t,'now at',xs[n],ys[n])
np.save('uv.npy',uv)
# 1 again: the empty space takes the color of the nearest piece
_,(jy,jx)=far(~on,return_indices=True); T=T[jy,jx]
Image.fromarray(np.clip(T,0,255).round().astype('u1')).save('texture.png',optimize=True)
