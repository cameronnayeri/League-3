"""Solves a body from a pose, for the skeleton in a .glb. Same pose words as tools/blender/moves.py. Axes: x his left, y up, z forward (as in the .glb)."""
import json,struct,numpy as np
from scipy.spatial.transform import Rotation as R
I=R.identity()
unit=lambda v:v/max(1e-9,np.linalg.norm(v))
V=lambda p:np.array([p[0],p[2],p[1]],float)                       # [left, forward, up]
turned=lambda a:R.from_euler('y',a[2],degrees=True)*R.from_euler('z',-a[1],degrees=True)*R.from_euler('x',a[0],degrees=True)
def frame(x,n): x=unit(x);z=unit(n-x*n.dot(x));return R.from_matrix(np.stack([x,np.cross(z,x),z],1))
def slerp(a,b,k): return a*R.from_rotvec((a.inv()*b).as_rotvec()*k)
class Glb:
  def __init__(s,p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);o=20+n;m=struct.unpack('<I',b[o:o+4])[0];s.b=b[o+8:o+8+m]
    N=s.j['nodes'];s.par=[-1]*len(N)
    for i,x in enumerate(N):
      for c in x.get('children',[]): s.par[c]=i
    s.N=N;s.names=[x.get('name') for x in N];s.id={n:i for i,n in enumerate(s.names)}
  def acc(s,i):
    a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];assert a['componentType']==5126
    return np.frombuffer(s.b,'<f4',a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k).astype(float)
  def clip(s,name):
    a=next(x for x in s.j['animations'] if x['name']==name);out={}
    for c in a['channels']: q=a['samplers'][c['sampler']];out[(s.names[c['target']['node']],c['target']['path'])]=(s.acc(q['input'])[:,0],s.acc(q['output']))
    return out
  def put(s,clips,order=None):
    """clips: {name: {(bone, path): (times, values)}}. Replaces clips of the same name, adds new ones, leaves mesh, picture and every other clip as they are"""
    j=s.j;keep=[a for a in j['animations'] if a['name'] not in clips];views=[];out=bytearray();used={};
    def view(data,src=None):
      while len(out)%4: out.append(0)
      v=dict(src or {});v.update(buffer=0,byteOffset=len(out),byteLength=len(data));out.extend(data);views.append(v);return len(views)-1
    acc=[];amap={}
    def old(i):
      if i in amap: return amap[i]
      a=dict(j['accessors'][i]);vi=a['bufferView']
      if vi not in used: v=j['bufferViews'][vi];o=v.get('byteOffset',0);used[vi]=view(s.b[o:o+v['byteLength']],v)
      a['bufferView']=used[vi];acc.append(a);amap[i]=len(acc)-1;return amap[i]
    for m in j['meshes']:
      for p in m['primitives']:
        p['attributes']={k:old(v) for k,v in p['attributes'].items()}
        if 'indices' in p: p['indices']=old(p['indices'])
        if 'targets' in p: p['targets']=[{k:old(v) for k,v in t.items()} for t in p['targets']]
    for k in j.get('skins',[]): k['inverseBindMatrices']=old(k['inverseBindMatrices'])
    for im in j.get('images',[]):
      if 'bufferView' in im: v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);im['bufferView']=view(s.b[o:o+v['byteLength']])
    for a in keep:
      for q in a['samplers']: q['input']=old(q['input']);q['output']=old(q['output'])
    def new(d,t,mm=False):
      d=np.asarray(d,'<f4');acc.append({'bufferView':view(d.tobytes()),'componentType':5126,'count':len(d),'type':t,**({'min':[float(d.min())],'max':[float(d.max())]} if mm else {})});return len(acc)-1
    for n,c in clips.items():
      A={'name':n,'channels':[],'samplers':[]};T={}
      for (b,p),(t,v) in c.items():
        key=tuple(np.round(t,5))
        if key not in T: T[key]=new(t,'SCALAR',True)
        A['samplers'].append({'input':T[key],'interpolation':'LINEAR','output':new(v,'VEC4' if p=='rotation' else 'VEC3')});A['channels'].append({'sampler':len(A['samplers'])-1,'target':{'node':s.id[b],'path':p}})
      keep.append(A)
    j['animations']=sorted(keep,key=lambda a:a['name']);j['accessors']=acc;j['bufferViews']=views;j['buffers']=[{'byteLength':len(out)}];s.b=bytes(out)
  def save(s,p):
    a=json.dumps(s.j,separators=(',',':')).encode();a+=b' '*(-len(a)%4);b=s.b+b'\0'*(-len(s.b)%4)
    open(p,'wb').write(b'glTF'+struct.pack('<II',2,28+len(a)+len(b))+struct.pack('<I',len(a))+b'JSON'+a+struct.pack('<I',len(b))+b'BIN\0'+b)
class Body:
  def __init__(s,g,still='idle'):
    s.g=g;N=g.N;n=len(N);s.Gr=[None]*n;s.Gp=[None]*n;s.Gs=[None]*n
    def go(i):
      if s.Gr[i] is not None: return
      x=N[i];t=np.array(x.get('translation',[0,0,0]),float);r=R.from_quat(x.get('rotation',[0,0,0,1]));k=np.array(x.get('scale',[1,1,1]),float).mean();p=g.par[i]
      if p<0: s.Gr[i],s.Gp[i],s.Gs[i]=r,t,k
      else: go(p);s.Gr[i]=s.Gr[p]*r;s.Gp[i]=s.Gp[p]+s.Gr[p].apply(t*s.Gs[p]);s.Gs[i]=s.Gs[p]*k
    for i in range(n): go(i)
    s.H={g.names[i]:s.Gp[i] for i in range(n)};s.nm=[]
    def walk(i):
      s.nm.append(g.names[i])
      for c in sorted(N[i].get('children',[]),key=lambda c:g.names[c] in('bow','bolt','bowstring')): walk(c)
    walk(g.id['hips']);L=[b for b in('bow','bolt','bowstring') if b in s.nm];s.nm=[b for b in s.nm if b not in L]+[b for b in('bow','bowstring','bolt') if b in L]
    s.pa={b:(g.names[g.par[g.id[b]]] if b!='hips' else None) for b in s.nm};s.ankle=(s.H['footL'][1]+s.H['footR'][1])/2
    s.rest=g.clip(still);s.lleg=sum(np.linalg.norm(s.H[a]-s.H[b]) for a,b in(('legL','shinL'),('shinL','footL')));s.larm=sum(np.linalg.norm(s.H[a]-s.H[b]) for a,b in(('armL','foreL'),('foreL','handL')))
  def limb(s,a,t,up,mid,end,fold,pole):
    H=s.H;r1,r2=H[mid]-H[up],H[end]-H[mid];l1,l2=np.linalg.norm(r1),np.linalg.norm(r2);d=t-a;n=max(abs(l1-l2)+.5,min(np.linalg.norm(d),(l1+l2)*.998));d=unit(d)
    p=pole-d*pole.dot(d);p=unit(p) if np.linalg.norm(p)>1e-4 else unit(np.cross(d,[1,0,0]));c=np.clip((l1*l1+n*n-l2*l2)/(2*l1*n),-1,1);m=a+d*l1*c+p*l1*np.sqrt(1-c*c);e=a+d*n
    rest=np.cross(r1,fold);now=-np.cross(d,p);return frame(m-a,now)*frame(r1,rest).inv(),frame(e-m,now)*frame(r2,rest).inv()
  def solve(s,q):
    H,D,P,low=s.H,{},{},{}
    def put(n,t): p=s.pa[n];D[n]=t;P[n]=P[p]+D[p].apply(H[n]-H[p])
    third=turned(np.array(q['chest'])/3);f,b=np.array([0,0,1.]),np.array([0,0,-1.])
    for n in s.nm:
      p=s.pa[n];sd=n[-1]
      if n=='hips': D[n]=turned(q['turn']);P[n]=H[n]+V(q['hips'])
      elif n in('spine','spine1','chest'): put(n,D[p]*third)
      elif n=='neck': put(n,slerp(D[p],turned(q['head']),.5))
      elif n=='head': put(n,turned(q['head']))
      elif n in('shoulderL','shoulderR') and q.get('shrug'+sd): a=q['shrug'+sd];g=1 if sd=='L' else -1;put(n,D[p]*R.from_euler('y',-g*a[0],degrees=True)*R.from_euler('z',g*a[1],degrees=True))
      elif n in('armL','armR'):
        put(n,I);h=q['hand'+sd];t=V(h)
        if q.get('free'): t=P[n]+t*s.larm                       # mocap: seen from the shoulder, in arm lengths
        D[n],low['fore'+sd]=s.limb(P[n],t,n,'fore'+sd,'hand'+sd,f,V(q['elbow'+sd]))
      elif n in('legL','legR'):
        a=q['foot'+sd];g=1 if sd=='L' else -1;yaw=R.from_euler('y',g*a[3],degrees=True);put(n,I);l=np.radians(a[4])
        t=V(a[:3])+np.array([0,s.ankle,H['hips'][2]-2])+yaw.apply([0,np.sin(abs(l))*s.ankle*1.1,np.sin(l)*s.ankle*.6]);pole=V(q['knee'+sd]) if q.get('knee'+sd) is not None else yaw.apply(f)
        D[n],low['shin'+sd]=s.limb(P[n],t,n,'shin'+sd,'foot'+sd,b,pole);low['foot'+sd]=yaw*R.from_euler('x',a[4],degrees=True)
      elif n in low: put(n,low[n])
      elif n[:-1]=='toe': put(n,D[p]*R.from_euler('x',-max(0,q['foot'+sd][4])*.8,degrees=True))
      elif n=='bow': put(n,turned([-q['aim'],q['roll'],0]))
      elif n in('bowstring','bolt'): put(n,D[p]);P[n]=P[n]+(P['handR']+D['bow'].apply([0,0,3])-P[n])*q['draw']
      elif 'Hand' in n and any(x in n for x in('Index','Middle','Ring','Pinky')):
        sd='L' if n.startswith('Left') else 'R';d=unit(H['hand'+sd]-H['fore'+sd]);palm=np.array([-1 if sd=='L' else 1,-.6,0]);put(n,D[p]*R.from_rotvec(unit(np.cross(d,palm))*np.radians(62*q['grip'+sd])))
      else: put(n,D[p])
    return D,P
  def bake(s,at,long,fps=40):
    """at(t) gives the pose. Gives back a clip for Glb.put"""
    n=round(long*fps);ts=np.arange(n+1)/n*long;rot={b:[] for b in s.nm};tr={b:[] for b in('hips','bowstring','bolt')};sc={b:[] for b in('hips','bow','bolt')};g=s.g
    for t in ts:
      q=at(t);D,P=s.solve(q)
      for b in s.nm:
        i=g.id[b];p=s.pa[b];par=D[p]*s.Gr[g.id[p]] if p else s.Gr[g.par[i]];x=(par.inv()*D[b]*s.Gr[i]).as_quat()
        if rot[b] and x.dot(rot[b][-1])<0: x=-x
        rot[b].append(x)
        if b in tr: pi=g.par[i];pp=P[p] if p else s.Gp[pi];tr[b].append(par.inv().apply(P[b]-pp)/s.Gs[pi])
        if b in sc: sc[b].append([max(.001,q['size'] if b=='hips' else q[b])]*3)
    c={};z=np.array([0.])
    for b in s.nm:
      soft=b.startswith('scarf')
      c[(b,'rotation')]=(ts,np.array(rot[b])) if not soft else (z,s.rest[(b,'rotation')][1][:1])
      if b in tr: c[(b,'translation')]=(ts,np.array(tr[b]))
      if b in sc: c[(b,'scale')]=(ts,np.array(sc[b]))
      for p in('translation','scale'):
        if (b,p) not in c: c[(b,p)]=(z,s.rest[(b,p)][1][:1])
    for k,(t,v) in list(c.items()):                          # what never moves needs one key
      if len(t)>1 and np.abs(v-v[:1]).max()<2e-5: c[k]=(z,v[:1])
    return c
EASE={'line':lambda t:t,'in':lambda t:t**3,'out':lambda t:1-(1-t)**3,'snap':lambda t:1-(1-t)**5,'soft':lambda t:t*t*(3-2*t),'over':lambda t:1+2.4*(t-1)**3+1.4*(t-1)**2}
LAG={'head':.022}
BASE={'hips':[0,0,0],'turn':[0,0,0],'chest':[0,0,0],'head':[0,0,0],'size':1,'bow':0,'draw':0,'bolt':0,'aim':0,'roll':0,'gripL':.2,'gripR':.2,'handL':[24,4,92],'handR':[-24,4,92],'elbowL':[1,-1,-.3],'elbowR':[-1,-1,-.3],'footL':[11,0,0,8,0],'footR':[-11,0,0,8,0]}
def poses(keys):
  full,cur=[],dict(BASE)
  for k in keys: cur={**cur,**k};full.append(dict(cur,ease=k.get('ease','soft')))
  def at(t):
    o={}
    for n in BASE:
      u=max(keys[0]['t'],t-LAG.get(n,0)) if t<keys[-1]['t']-.05 else t
      i=next((i for i in range(1,len(full)) if u<=full[i]['t']),len(full)-1);a,b=full[i-1],full[i];e=EASE[b['ease']](min(1,max(0,(u-a['t'])/max(1e-6,b['t']-a['t']))));x,y=a[n],b[n]
      o[n]=[p+(q-p)*e for p,q in zip(x,y)] if isinstance(x,(list,tuple)) else x+(y-x)*e
    return o
  return at
