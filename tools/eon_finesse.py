"""Eon's model with more finesse, on the same build: hair in locks, clean cloth edges with piping, a collar, a shoulder guard on his bow arm,
straps and soles on the boots, and limbs that narrow at knee and ankle. Needs numpy, scipy and Pillow, no Blender: python3 tools/eon_finesse.py
It starts from people/Omie/designs/eon/base.glb (the model as it came from prep and recolor_eon.py, without clips) every time, so it can be run
again after any change here. The bones and all clips in public/assets/eon.glb stay as they are."""
import io,os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE+'/motion')
from body import *
from PIL import Image
from scipy import ndimage as nd
BASEF=HERE+'/../people/Omie/designs/eon/base.glb';OUT=HERE+'/../public/assets/eon.glb'
T=512
C=dict(jacket=(66,88,156),deep=(38,50,98),pipe=(236,222,186),vest=(226,224,214),trouser=(72,80,112),leather=(140,88,56),dark=(74,44,32),cuff=(176,194,222),skin=(244,206,178),
 sleeve=(236,238,240),flap=(196,172,136),hair=(238,228,198),hair2=(222,207,170),hair3=(194,172,130),gold=(232,186,84),star=(150,226,255),sole=(48,32,28),scarf=(190,212,222))
KIND={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};WIDE={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(g,i):
  a=g.j['accessors'][i];v=g.j['bufferViews'][a['bufferView']];k=WIDE[a['type']];return np.frombuffer(g.b,KIND[a['componentType']],a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
g=Glb(BASEF);now=Glb(OUT);B=Body(now);H=B.H;j=g.j;pr=j['meshes'][0]['primitives'][0];A=pr['attributes']
P,N,U,J,W=(acc(g,A[k]).copy() for k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0'));F=acc(g,pr['indices'])[:,0].reshape(-1,3).astype(int)
P=P.astype(float);jn=[g.names[i] for i in j['skins'][0]['joints']];bid={n:i for i,n in enumerate(jn)};top=np.array(jn)[J[np.arange(len(P)),W.argmax(1)]]
along=lambda p,a,b:(p-H[a])@(H[b]-H[a])/((H[b]-H[a])@(H[b]-H[a]))

# ---- the picture: every spot knows where on the body it is, so edges are lines on the body instead of jagged pixels
iv=j['bufferViews'][j['images'][0]['bufferView']];old=Image.open(io.BytesIO(g.b[iv.get('byteOffset',0):iv.get('byteOffset',0)+iv['byteLength']])).convert('RGB')
src=np.array(old).astype(float);where=np.full((T,T,3),np.nan);bone=np.full((T,T),-1)
for t in F:
  q=U[t]*T;x0,y0=np.floor(q.min(0)-1).astype(int);x1,y1=np.ceil(q.max(0)+1).astype(int);gx,gy=np.meshgrid(np.arange(max(0,x0),min(T,x1)),np.arange(max(0,y0),min(T,y1)))
  a,b,c=q;d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  if abs(d)<1e-9 or not gx.size: continue
  X,Y=gx+.5,gy+.5;w1=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/d;w2=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/d;w0=1-w1-w2;e=.9/np.sqrt(abs(d))
  ok=(w0>-e)&(w1>-e)&(w2>-e);inside=(w0>=0)&(w1>=0)&(w2>=0);ok&=inside|np.isnan(where[gy,gx,0]);n=[bid[x] for x in top[t]];n=max(set(n),key=n.count)
  p=w0[...,None]*P[t[0]]+w1[...,None]*P[t[1]]+w2[...,None]*P[t[2]];where[gy[ok],gx[ok]]=p[ok];bone[gy[ok],gx[ok]]=n
cov=bone>=0;at=np.where(cov[...,None],where,0);big=np.array(old.resize((T,T),Image.NEAREST)).astype(float);soft=np.array(old.resize((T,T),Image.BILINEAR)).astype(float)
lum=soft@[.3,.55,.15];r,gr,bl=big[...,0],big[...,1],big[...,2];blue=(bl>r*1.35);brown=(r>bl*1.5)&(r>gr*1.25)
nm=np.array(jn+['']);bn=nm[bone];has=lambda *s:np.isin(bn,[x for x in jn if any(x.startswith(q) for q in s)])
x,y,z=at[...,0],at[...,1],at[...,2];cls=np.full((T,T),'',dtype='<U8');shade=np.ones((T,T))
def put(m,name): cls[m&cov]=name
torso=has('spine','chest','shoulder','neck')|(has('hips')&(y>112));hip=has('hips')&(y<=112);arm=has('arm','fore');hand=has('hand','Left','Right');head=has('head');leg=has('leg','shin');foot=has('foot','toe')
tone=lambda m:nd.median_filter(m.astype(np.uint8),5)>0
upper=torso|(has('arm')&(np.abs(x)<15));scarf=tone(~blue&~brown&(lum>100)&(y>126.5+.3*np.abs(x-.6))&(y<150)&(upper|head))&(upper|head)&(z>-14)
put(torso,'jacket');put(torso&(y<112.5),'vest');mid=torso&(z>1)&(np.abs(x-.6)<7.4+.12*(y-112))&(y<136);put(mid,'vest');edge=torso&(z>1)&(y>=112.5)&(np.abs(np.abs(x-.6)-(8.3+.12*(y-112)))<.95);put(edge&(y<136),'pipe');put(torso&(y>=112.5)&(y<114.4)&~mid,'pipe')
put(scarf,'scarf');put(hip,'trouser');put(hip&(y>103.5),'vest')
for S,sg in(('L',1),('R',-1)):
  m=(arm|hand|torso)&(x*sg>11);f=along(at,'fore'+S,'hand'+S);d=at-H['fore'+S];ax=unit(H['hand'+S]-H['fore'+S]);rad=np.linalg.norm(d-(d@ax)[...,None]*ax,axis=-1);a=m&arm
  gray=tone(~blue&~brown&(lum<205)&(lum>90))
  put(a,'jacket');put(a&(f>.08)&~blue,'sleeve');put(a&gray&(f<.34),'cuff');put(a&blue&(f>.0)&(rad>8.5),'cuff');put(a&blue&(f>.0)&(rad<=8.5),'deep')
  put(a&tone(brown)&(f>.3),'leather');h=hand&(x*sg>11);put(h,'leather');put(h&tone(~brown&(lum>120)),'skin')
  put((a|h)&(cls=='leather')&(f>.38)&(f<.5),'dark')
put(leg,'trouser');put((hip|leg|torso)&tone(brown)&(y>80)&(y<116),'leather');put(leg&(y<55),'leather');flap=leg&tone((np.abs(r-bl)<46)&~blue&~brown&(lum>70))&(y<53)&(y>34);put(flap,'flap');put(leg&(y>=46.5)&(y<57)&tone(blue|(bl>r*1.1)),'trouser')
put(foot,'leather');put((foot|leg)&(y<3.2),'sole')
skin=head&tone((r>150)&(r>bl*1.1)&(r-bl<70)&(r-gr>18));keep=head&(lum<1e9)&(z>4)&(np.abs(x)<17)&(y<174)
put(head,'hair');put(head&(lum<42)&(y<153)&(z<8),'collar')
C['collar']=C['jacket']
put(cls=='','jacket')
rgb=np.zeros((T,T,3))
for n in set(cls[cov]):
  m=cls==n;k=lum[m]/max(1,np.median(lum[m]));k=np.clip(k,.55,1.35)**(.5 if n in('pipe','collar','vest','cuff') else .7)
  if n in('pipe','collar','dark'): k=np.ones_like(k)
  rgb[m]=np.array(C[n])*k[:,None]
face=keep;rgb[face]=np.clip(soft[face]*1.1,0,255)
hr=(cls=='hair')&~face;rgb[hr]=np.clip(soft[hr]*1.1,0,255)
# painted lines: seams, stitches, laces
def line(m,name,k=1.): rgb[m&cov]=np.array(C[name])*k
for S,sg in(('L',1),('R',-1)):
  s=leg&(x*sg>0);line(s&(cls=='trouser')&(np.abs(z-(H['shin'+S][2]+2))<.55)&(x*sg>12)&(y>58),'trouser',.72)
  kx=H['shin'+S][0];ky=63.5;pad=s&(cls=='trouser')&(z>2)&(np.abs(x-kx)+np.abs(y-ky)*.8<8);line(pad,'trouser',1.32);line(pad&(np.abs(np.abs(x-kx)+np.abs(y-ky)*.8-7.4)<.6),'trouser',.72)
  line(s&(cls=='flap')&(y<38.2),'pipe');b=(leg|foot)&(cls=='leather')&(x*sg>0);line(b&(np.abs(y-13)<.8),'dark')
put_strap=torso&(z>1)&(np.abs((x-10)*.62+(y-112)*.78)<1.9)&(cls!='scarf')|torso&(z<=1)&(np.abs((x-10)*.62+(y-112)*.78)<1.9)
line(put_strap,'leather');line(torso&(np.abs(np.abs((x-10)*.62+(y-112)*.78)-1.9)<.35)&(cls!='scarf'),'dark')
star=torso&(z<-2)&(y>120);sx,sy=np.abs(x-.5),np.abs(y-129)
fill=cov.copy()

# ---- limbs narrow where joints are, the build stays
def narrow(a,b,lo,hi,k,mask):
  ax=H[b]-H[a];t=(P-H[a])@ax/(ax@ax);c=H[a]+t[:,None]*ax;w=np.clip(1-np.abs(t-(lo+hi)/2)/((hi-lo)/2),0,1);w=w*w*(3-2*w);s=(1-k*w)[:,None];P[mask]=(c+(P-c)*s)[mask]
isin=lambda *s:np.array([any(t.startswith(q) for q in s) for t in top])
for S in 'LR':
  low=isin('shin'+S,'foot'+S);narrow('shin'+S,'foot'+S,.45,1.1,.2,low&(P[:,1]<34));narrow('leg'+S,'shin'+S,.55,1.15,.13,isin('leg'+S,'shin'+S)&(P[:,1]>56))
  narrow('fore'+S,'hand'+S,.55,1.15,.14,isin('fore'+S,'hand'+S))
t=isin('spine','hips')&(P[:,1]>103)&(P[:,1]<120);P[t,0]=.6+(P[t,0]-.6)*.93

# ---- new pieces, each in one flat color from the picture
V,UV,NN,JJ,WW,I=[],[],[],[],[],[];sw={}
def face_(pts,color,b,away=None):
  """a flat polygon, seen from both sides. b: bone, or [(bone, share)] """
  p=np.array(pts,float);n=np.cross(p[1]-p[0],p[2]-p[0]);l=np.linalg.norm(n)
  if l<1e-6 and len(p)>3: n=np.cross(p[2]-p[0],p[3]-p[0]);l=np.linalg.norm(n)
  if l<1e-6: return
  if away is not None and n@(p.mean(0)-away)<0: p=p[::-1];n=-n
  o=len(P)+len(V);b=[(b,1)] if isinstance(b,str) else b
  for q in p: V.append(q);NN.append(n/l);UV.append(color);JJ.append([bid[x] for x,_ in b]+[0]*(4-len(b)));WW.append([w for _,w in b]+[0]*(4-len(b)))
  for k in range(1,len(p)-1): I.append([o,o+k,o+k+1])
def tube(rings,colors,b,cap=True,closed=True,away=None):
  """rings of points from one end to the other; colors one for each gap, or a function (gap, side)"""
  n=len(rings[0])
  for r in range(len(rings)-1):
    for k in range(n if closed else n-1):
      a,b_,c,d=rings[r][k],rings[r][(k+1)%n],rings[r+1][(k+1)%n],rings[r+1][k];col=colors(r,k) if callable(colors) else colors[r] if isinstance(colors,list) else colors
      face_([a,b_,c,d],col,b,away if away is not None else (np.mean(rings[r],0)+np.mean(rings[r+1],0))/2 if closed else None)
  if cap: face_(rings[-1],colors(len(rings)-2,0) if callable(colors) else colors[-1] if isinstance(colors,list) else colors,b)
def lock(root,way,long,wide,drop=0,out=None,tones=('hair','hair2','hair3'),thick=.45):
  """a lock of hair: a flat diamond that runs to a point, bending down by drop"""
  root=np.array(root,float);d=unit(np.array(way,float));c=np.array([0,168,-2.]);o=unit((root-c) if out is None else np.array(out,float));o=unit(o-d*(o@d));s=np.cross(d,o);rings=[]
  for u,w in((0,.75),(.35,1),(.7,.62),(1,.02)):
    m=root+d*long*u+np.array([0,-drop*u*u,0]);h=wide*w;rings.append([m+s*h,m+o*h*thick*1.3,m-s*h,m-o*h*thick])
  tube(rings,lambda r,k:tones[[0,1,2,2][k]],'head',cap=False)
def ring(c,ax,r0,r1,h,color,b,n=8,squash=1.,twist=0):
  """a band round a limb"""
  ax=unit(np.array(ax,float));u=unit(np.cross(ax,[0,0,1.]));v=np.cross(u,ax);c=np.array(c,float)
  R_=lambda r,q:[c+ax*q+(u*np.cos(a)+v*np.sin(a)*squash)*r for a in np.linspace(0,2*np.pi,n,endpoint=False)+twist]
  tube([R_(r0*.9,-h/2),R_(r0,-h/2),R_(r1,h/2),R_(r1*.9,h/2)],color,b,cap=False)
def block(c,x_,y_,z_,color,b,side=None):
  c=np.array(c,float);x_,y_,z_=(np.array(q,float) for q in(x_,y_,z_));K=lambda a,b_,k:c+x_*a+y_*b_+z_*k
  face_([K(-1,-1,1),K(1,-1,1),K(1,1,1),K(-1,1,1)],color,b);s=side or color
  for q in([(-1,-1),(1,-1)],[(1,-1),(1,1)],[(1,1),(-1,1)],[(-1,1),(-1,-1)]): (a,b1),(c1,d1)=q;face_([K(a,b1,-1),K(c1,d1,-1),K(c1,d1,1),K(a,b1,1)],s,b)
exec(open(os.path.join(HERE,'eon_pieces.py')).read())

# ---- swatches for the new pieces go where the picture is free, then every edge bleeds outwards so nothing shows from far away
S_=20;free=nd.distance_transform_cdt(~np.pad(cov,1,constant_values=True),'chessboard')[1:-1,1:-1].astype(int);used=free.copy()
names=sorted(set(UV))
for n in names:
  yy,xx=np.unravel_index(np.argmax(used),used.shape);s=min(S_//2,used[yy,xx]-1);assert s>=3,('no room left in the picture',n,s)
  rgb[yy-s:yy+s+1,xx-s:xx+s+1]=C[n];fill[yy-s:yy+s+1,xx-s:xx+s+1]=True;sw[n]=((xx+.5)/T,(yy+.5)/T);used=nd.distance_transform_cdt(~np.pad(fill,1,constant_values=True),'chessboard')[1:-1,1:-1].astype(int)
ix=nd.distance_transform_edt(~fill,return_distances=False,return_indices=True);rgb=rgb[ix[0],ix[1]]
png=io.BytesIO();Image.fromarray(np.clip(rgb,0,255).astype('uint8')).save(png,'PNG',optimize=True)

# ---- put it together: new views for what changed, everything else as it was
P=np.concatenate([P,V]) if V else P;N=np.concatenate([N,NN]);U=np.concatenate([U,[sw[n] for n in UV]]);J=np.concatenate([J,JJ]);W=np.concatenate([W,WW]);F=np.concatenate([F,I])
g=now;j=g.j;pr=j['meshes'][0]['primitives'][0];A=pr['attributes']
blob=bytearray(g.b)
def add(d,**k):
  while len(blob)%4: blob.append(0)
  j['bufferViews'].append({'buffer':0,'byteOffset':len(blob),'byteLength':len(d),**k});blob.extend(d);return len(j['bufferViews'])-1
def attr(k,d,dt,ty):
  d=np.asarray(d,dt);j['accessors'].append({'bufferView':add(d.tobytes(),target=34963 if ty=='SCALAR' else 34962),'componentType':{'<f4':5126,'u1':5121,'<u2':5123}[dt],'count':len(d),'type':ty,**({'min':d.min(0).tolist(),'max':d.max(0).tolist()} if k=='POSITION' else {})});return len(j['accessors'])-1
for k,d,dt,ty in(('POSITION',P,'<f4','VEC3'),('NORMAL',N,'<f4','VEC3'),('TEXCOORD_0',U,'<f4','VEC2'),('JOINTS_0',J,'u1','VEC4'),('WEIGHTS_0',W,'<f4','VEC4')): A[k]=attr(k,d,dt,ty)
pr['indices']=attr('i',F.reshape(-1),'<u2','SCALAR');j['images'][0]['bufferView']=add(png.getvalue());g.b=bytes(blob)
g.put({});g.save(sys.argv[1] if len(sys.argv)>1 else OUT)
print('triangles',sum(j['accessors'][p['indices']]['count']//3 for p in j['meshes'][0]['primitives']),'picture',len(png.getvalue()))
