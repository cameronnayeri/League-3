# makes the missing moves from the recorded ones, and writes the finished file
from glb import *; import copy,os,sys
from scipy.spatial.transform import Rotation as Ro, Slerp
g=G('source.glb'); j=g.j; nodes=j['nodes']; idx={n['name']:i for i,n in enumerate(nodes)}; parent={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
sk=j['skins'][0]; bones=[nodes[i]['name'] for i in sk['joints']]; order=[]
def walk(i):
    if nodes[i]['name'] in bones: order.append(nodes[i]['name'])
    for c in nodes[i].get('children',[]): walk(c)
walk(idx['Armature'] if 'Armature' in idx else 0)
par={b:(nodes[parent[idx[b]]]['name'] if nodes[parent[idx[b]]]['name'] in bones else None) for b in order}
rest={b:(np.array(nodes[idx[b]].get('translation',[0,0,0]),float),Ro.from_quat(nodes[idx[b]].get('rotation',[0,0,0,1])),np.array(nodes[idx[b]].get('scale',[1,1,1]),float)) for b in order}
print('root',order[0],par[order[0]],nodes[parent[idx[order[0]]]])
def clip(n):
    a=next(a for a in j['animations'] if a['name']==n); ch={}
    for c in a['channels']: s=a['samplers'][c['sampler']]; ch[(nodes[c['target']['node']]['name'],c['target']['path'])]=(g.get(s['input']),g.get(s['output']))
    return ch
def sample(ch,t):
    P={}
    for b in order:
        T,R,S=rest[b]
        k=ch.get((b,'translation'));
        if k: T=np.array([np.interp(t,k[0],k[1][:,i]) for i in range(3)])
        k=ch.get((b,'rotation'))
        if k:
            if len(k[0])>1: tt=np.clip(t,k[0][0],k[0][-1]); R=Slerp(k[0],Ro.from_quat(k[1]))(tt)
            else: R=Ro.from_quat(k[1][0])
        P[b]=(T,R)
    return P
def fk(P):
    W={}
    for b in order:
        T,R=P[b]; p=par[b]
        if p: w=W[p]; W[b]=(w[0]+w[1].apply(T),w[1]*R)
        else: W[b]=(T.copy(),R)
    return W
def unfk(W,P):
    out={}
    for b in order:
        p=par[b]; out[b]=(P[b][0] if p else W[b][0], W[p][1].inv()*W[b][1] if p else W[b][1])
    return out
REST=fk({b:(rest[b][0],rest[b][1]) for b in order})
twin=lambda b: b[:-1]+{'L':'R','R':'L'}[b[-1]] if b[-1] in 'LR' else (b[:-2]+{'L':'R','R':'L'}[b[-2]]+b[-1] if b[-1].isdigit() and b[-2] in 'LR' else b)
M=np.diag([-1.,1,1])
def mirror(P):
    W=fk(P); out={}
    for b in order:
        a=twin(b) if twin(b) in W else b; D=W[a][1]*REST[a][1].inv(); D2=Ro.from_matrix(M@D.as_matrix()@M); out[b]=(W[b][0],D2*REST[b][1])
    h=order[0]; x0=REST[h][0][0]; d=W[h][0]-REST[h][0]; out[h]=(REST[h][0]+d*[-1,1,1],out[h][1]); return unfk(out,P)
def turn(W,b,axis,deg):  # turn a bone and all under it, around a direction of the model: x his left, y up, z forward
    q=Ro.from_rotvec(np.radians(deg)*np.array(axis,float)); o=W[b][0]; kids={b}
    for c in order:
        if par[c] in kids: kids.add(c)
    for c in kids: W[c]=(o+q.apply(W[c][0]-o),q*W[c][1])
def feet(W,F):  # keep the feet where they were
    for s in 'LR':
        a,b,c='leg'+s,'shin'+s,'foot'+s; A,B,C=W[a][0],W[b][0],W[c][0]; tg=F[c][0]; l1=np.linalg.norm(B-A); l2=np.linalg.norm(C-B); d=tg-A; L=min(np.linalg.norm(d),l1+l2-.01); u=d/np.linalg.norm(d)
        k=(l1*l1+L*L-l2*l2)/(2*L); h=np.sqrt(max(0,l1*l1-k*k)); f=(B-A)+np.array([0,0,4.]); f=f-u*(f@u); f/=np.linalg.norm(f); B2=A+u*k+f*h
        def aim(v,w): 
            v=v/np.linalg.norm(v); w=w/np.linalg.norm(w); x=np.cross(v,w); s=np.linalg.norm(x); return Ro.from_rotvec(x/(s+1e-12)*np.arctan2(s,v@w))
        q=aim(B-A,B2-A); W[a]=(A,q*W[a][1]); q2=aim(C-B,tg-B2); W[b]=(B2,q2*W[b][1]); W[c]=(tg,F[c][1]); t='toe'+s; W[t]=F[t]
def curve(t,ks):  # smooth between keys
    ks=list(ks)
    if t<=ks[0][0]: return ks[0][1]
    for (a,x),(b,y) in zip(ks,ks[1:]):
        if t<=b: k=(t-a)/(b-a); k=k*k*(3-2*k); return x+(y-x)*k
    return ks[-1][1]
atk,idle,ult=clip('attack'),clip('idle'),clip('ult'); X,Y,Z=(1,0,0),(0,1,0),(0,0,1); h=order[0]; scale=nodes[idx['Armature']].get('scale',[1])[0]
def hook(t):
    P=mirror(sample(atk,t*1.06)); W=fk(P); F=copy.copy(W); y=curve(t,[(0,0),(.2,-26),(.42,34),(.6,22),(1,0)]); turn(W,'spine',Y,y); turn(W,'head',Y,-y*.8); turn(W,'armR',Y,curve(t,[(0,0),(.2,-35),(.42,12),(.7,0)])); return unfk(W,P)
def haymaker(t):
    base=curve(t,[(0,0),(.5,.2),(.62,.42),(1.3,1.4)]); P=mirror(sample(atk,base)); W=fk(P); F=copy.copy(W); d=curve(t,[(0,0),(.45,-13),(.62,-6),(1.2,0)]); 
    for b in order: W[b]=(W[b][0]+np.array([0,d/1,curve(t,[(0,0),(.45,-7),(.62,12),(1.2,0)])])/1,W[b][1])
    y=curve(t,[(0,0),(.42,-62),(.5,-66),(.62,58),(.78,66),(1.25,0)]); turn(W,'spine',Y,y); turn(W,'spine',X,curve(t,[(0,0),(.45,-6),(.62,24),(.85,20),(1.25,0)])); turn(W,'head',Y,-y*.75)
    turn(W,'armR',Y,curve(t,[(0,0),(.45,-50),(.62,10),(.9,0)])); turn(W,'armR',X,curve(t,[(0,0),(.45,18),(.62,-8),(.9,0)])); feet(W,F); return unfk(W,P)
def weave(t):
    P=sample(idle,t); W=fk(P); F=copy.copy(W); d=curve(t,[(0,0),(.16,-19),(.34,-21),(.55,-6),(.7,0)]); s=curve(t,[(0,0),(.16,-1),(.4,1),(.7,0)])
    for b in order: W[b]=(W[b][0]+np.array([s*9,d,3*abs(s)]),W[b][1])
    turn(W,'spine',X,curve(t,[(0,0),(.16,34),(.4,30),(.7,0)])); turn(W,'spine',Z,-s*30); turn(W,'head',X,curve(t,[(0,0),(.16,-22),(.4,-20),(.7,0)])); turn(W,'head',Z,s*12); feet(W,F); return unfk(W,P)
A0=sample(atk,.4); B0=mirror(A0)
def barrage(t):  # left, right, left, right, ten a second. Feet stay put
    k=(1-np.cos(2*np.pi*t/.2))/2; k=k*k*(3-2*k); P={b:(A0[b][0]+(B0[b][0]-A0[b][0])*k,Slerp([0,1],Ro.concatenate([A0[b][1],B0[b][1]]))(k)) for b in order}; W=fk(P); F=fk(A0)
    for s in 'LR':
        o=W['leg'+s][0]-F['leg'+s][0]
        for b in ('leg'+s,'shin'+s,'foot'+s,'toe'+s): W[b]=(F[b][0]+o,F[b][1])
    y=(k-.5)*-34; turn(W,'spine',Y,y); turn(W,'spine',X,-7); turn(W,'head',Y,-y); feet(W,F); return unfk(W,P)
def slam(t):  # both arms up, then everything comes down
    P=mirror(sample(atk,curve(t,[(0,.3),(.3,.4),(.9,1.3)]))); W=fk(P); F=copy.copy(W); d=curve(t,[(0,0),(.16,5),(.3,-20),(.5,-18),(.9,0)]); z=curve(t,[(0,0),(.16,-5),(.3,12),(.9,0)])
    for b in order: W[b]=(W[b][0]+np.array([0,d,z]),W[b][1])
    x=curve(t,[(0,0),(.17,-30),(.3,46),(.5,42),(.9,0)]); turn(W,'spine',X,x); turn(W,'head',X,-x*.5); a=curve(t,[(0,0),(.17,-95),(.3,18),(.5,14),(.9,0)])
    for s in 'LR': turn(W,'arm'+s,X,a)
    feet(W,F); return unfk(W,P)
def swing(left):  # basic attack, a big swing like Nue's: winds back twisting away (to .12), whips across (hit at .2), follows through (to .3), settles (to .6)
    def f(t):
        base=curve(t,[(0,0),(.12,.14),(.2,.4),(.3,.46),(.6,.9)]); P=sample(atk,base) if left else mirror(sample(atk,base)); W=fk(P); F=copy.copy(W); sg=-1 if left else 1
        d=curve(t,[(0,0),(.12,-6),(.2,12),(.3,12),(.6,0)])
        for b in order: W[b]=(W[b][0]+np.array([0,0,d]),W[b][1])
        y=curve(t,[(0,0),(.12,-38),(.2,30),(.3,40),(.6,0)])*sg; turn(W,'spine',Y,y); turn(W,'spine',X,curve(t,[(0,0),(.12,-6),(.2,14),(.3,14),(.6,0)])); turn(W,'head',Y,-y*.7)
        arm='armL' if left else 'armR'; turn(W,arm,Y,curve(t,[(0,0),(.12,-45),(.2,18),(.3,26),(.6,0)])*sg); turn(W,arm,X,curve(t,[(0,0),(.12,20),(.2,-6),(.6,0)]))
        feet(W,F); return unfk(W,P)
    return f
new={'swing1':(swing(True),.6),'swing2':(swing(False),.6),'hook':(hook,1.3),'haymaker':(haymaker,1.25),'weave':(weave,.7),'barrage':(barrage,.2),'slam':(slam,.9)}
# ---- write it again: the mesh with its picture (uv.npy has a spot on texture.png for every corner of every triangle), old clips, new clips
p0=j['meshes'][0]['primitives'][0]; at0=p0['attributes']; I0=g.get(p0['indices']).ravel(); pos=g.get(at0['POSITION'])[I0]; n=np.cross(pos[1::3]-pos[0::3],pos[2::3]-pos[0::3]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
D={'pos':pos,'nor':np.repeat(n,3,0),'wt':g.get(at0['WEIGHTS_0'])[I0],'uv':np.load('uv.npy'),'jn':g.get(at0['JOINTS_0'])[I0]}; buf=bytearray(); views=[]; acc=[]
def put(a,typ,target=None,mm=False,norm=False):
    a=np.ascontiguousarray(a)
    while len(buf)%4: buf.append(0)
    views.append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes,**({'target':target} if target else {})}); buf.extend(a.tobytes()); ct={'uint8':5121,'int16':5122,'uint16':5123,'uint32':5125,'float32':5126}[a.dtype.name]
    q={'bufferView':len(views)-1,'componentType':ct,'count':len(a),'type':typ}
    if norm: q['normalized']=True
    if mm: q['min']=[float(v) for v in np.atleast_1d(a.min(0))]; q['max']=[float(v) for v in np.atleast_1d(a.max(0))]
    acc.append(q); return len(acc)-1
V=np.concatenate([D['pos'],D['nor'],D['wt'],D['uv'],D['jn'].astype('f4')],1).round(5); U,inv=np.unique(V,axis=0,return_inverse=True); inv=inv.ravel()
at={'POSITION':put(U[:,:3].astype('f4'),'VEC3',34962,True),'NORMAL':put(U[:,3:6].astype('f4'),'VEC3',34962),'WEIGHTS_0':put(U[:,6:10].astype('f4'),'VEC4',34962),'TEXCOORD_0':put(U[:,10:12].astype('f4'),'VEC2',34962),'JOINTS_0':put(U[:,12:16].astype('u1'),'VEC4',34962)}
ind=put(inv.astype('u2'),'SCALAR',34963); ibm=put(g.get(sk['inverseBindMatrices']).astype('f4'),'MAT4')
anims=[]
def write(name,tracks):
    S=[];C=[];times={}
    for (b,path),(t,v) in tracks.items():
        if np.abs(v-v[0]).max()<1e-4: t,v=t[:1],v[:1]
        kt=tuple(np.round(t,5)); 
        if kt not in times: times[kt]=put(np.array(t,'f4'),'SCALAR',None,True)
        o=put((np.round(np.clip(v,-1,1)*32767)).astype('i2'),'VEC4',None,False,True) if path=='rotation' else put(v.astype('f4'),'VEC3')
        S.append({'input':times[kt],'output':o,'interpolation':'LINEAR'}); C.append({'sampler':len(S)-1,'target':{'node':idx[b],'path':path}})
    anims.append({'name':name,'samplers':S,'channels':C})
for n in ['idle','idle2','run','attack','ult']:
    ch=clip(n); write(n,{k:v for k,v in ch.items() if k[1]=='rotation' or (k[1]=='translation' and k[0]==h)})
    moved=[k for k,v in ch.items() if k[1]!='rotation' and k[0]!=h and np.abs(v[1]-v[1][0]).max()>.01]; print(n,'other moving tracks',moved[:6])
for n,(fn,L) in new.items():
    ts=np.linspace(0,L,round(L*(60 if L<.5 else 30))+1); Ps=[fn(t) for t in ts]; tr={(h,'translation'):(ts,np.array([p[h][0] for p in Ps]))}
    for b in order:
        q=np.array([p[b][1].as_quat() for p in Ps])
        for i in range(1,len(q)):
            if q[i]@q[i-1]<0: q[i]*=-1
        tr[(b,'rotation')]=(ts,q)
    write(n,tr)
while len(buf)%4: buf.append(0)
from PIL import Image; import io; jp=io.BytesIO(); Image.open('texture.png').convert('RGB').save(jp,'JPEG',quality=90,subsampling=0); png=jp.getvalue(); views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(png)}); buf.extend(png); pic=len(views)-1
while len(buf)%4: buf.append(0)
mask=open('white.png','rb').read(); views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(mask)}); buf.extend(mask)  # what may turn white, from white.py
HEAD=.893; nodes[idx['head']]['scale']=[HEAD]*3  # how big his head is, hair and ears with it. It shrinks toward the neck, so the collar stays closed. No move has a size of its own, so it holds in all of them
out={'asset':{'version':'2.0','generator':'League 3'},'scene':0,'scenes':j['scenes'],'nodes':nodes,'meshes':[{'name':'clobber','primitives':[{'attributes':at,'indices':ind,'material':0}]}],'skins':[{**sk,'inverseBindMatrices':ibm}],'materials':[{'name':'paint','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':1},'emissiveTexture':{'index':1},'emissiveFactor':[0,0,0],'extras':{'dye':1}}],'images':[{'bufferView':pic,'mimeType':'image/jpeg'},{'bufferView':pic+1,'mimeType':'image/png'}],'samplers':[{'magFilter':9728,'minFilter':9987}],'textures':[{'sampler':0,'source':0},{'sampler':0,'source':1}],'animations':anims,'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(buf)+(-len(buf)%4)}]}
js=json.dumps(out,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); buf+=b'\0'*(-len(buf)%4)
A='../../../public/assets/'; open(A+'clobber.glb','wb').write(struct.pack('<III',0x46546c67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x4e4942)+buf)
json.dump({'name':'clobber','file':'clobber.glb','tris':len(inv)//3,'trisBefore':1074,'tex':2048,'height':190,'bones':len(sk['joints']),'clips':sorted(a['name'] for a in anims),'events':{'swing1':.2,'swing2':.2,'attack':.4,'hook':.42,'haymaker':.62,'ult':.4,'weave':.16,'slam':.3},'speed':436,'note':'Cameron\'s own picture. hook, haymaker, weave, barrage and slam are made from the recorded moves'},open(A+'clobber.json','w'),indent=1)
print(os.path.getsize(A+'clobber.glb'),len(U),'verts')
