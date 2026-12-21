"""Step 2 of 3: Nue's rig, saved as people/Cameron/art/nue/work/rig.blend.
Applies the Tripo scale, joins the arm and leg bones so IK lands hands and feet, moves the head bone behind the face and gives the
whole face to it (it was on the shoulder bones), shortens the tail to TAIL_LEN metres around its root and gives it 10 bones of its own."""
import bpy, mathutils, os, sys, heapq, collections
import numpy as np, json
HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','art','nue'); WORK=os.path.join(ART,'work'); os.makedirs(WORK,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(ART,'monkey.fbx'))
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; me=[o for o in bpy.data.objects if o.type=='MESH'][0]
SHIFT=0.266
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
arm.animation_data_clear()
for b in arm.pose.bones:
  b.location=(0,0,0); b.rotation_quaternion=(1,0,0,0); b.rotation_euler=(0,0,0); b.scale=(1,1,1)
# apply transforms (armature then mesh), recentre so the hip sits on the origin
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True); me.select_set(True); bpy.context.view_layer.objects.active=arm
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
arm.location.y=SHIFT
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
print('mesh mw', me.matrix_world==mathutils.Matrix.Identity(4), 'arm', arm.matrix_world==mathutils.Matrix.Identity(4))
P=np.array([tuple(v.co) for v in me.data.vertices]); print('mesh range',P.min(0).round(3),P.max(0).round(3))

# where the tail is: walk the mesh from the tail tip (the snake head, in front at head height) until the tube widens into the body
names={g.index:g.name for g in me.vertex_groups}
dom=np.array([max(v.groups,key=lambda g:g.weight) and names[max(v.groups,key=lambda g:g.weight).group] if v.groups else '' for v in me.data.vertices])
adj=[[] for _ in P]
for e in me.data.edges:
  a,b=e.vertices; w=float(np.linalg.norm(P[a]-P[b])); adj[a].append((b,w)); adj[b].append((a,w))
cand=np.where((dom=='Pelvis')&(P[:,2]>0.6))[0]; tip=int(cand[np.argmin(P[cand,1])])
D=np.full(len(P),np.inf); D[tip]=0; h=[(0.0,tip)]
while h:
  dd,u=heapq.heappop(h)
  if dd>D[u]: continue
  for v,w in adj[u]:
    if dd+w<D[v]: D[v]=dd+w; heapq.heappush(h,(D[v],v))
TAILCUT=1.83
tail=D<TAILCUT
# tail centreline from tip (s=0) to root
ss=np.arange(0,TAILCUT+1e-6,0.02)
C=[]
for s in ss:
  w=np.exp(-((D[tail]-s)/0.05)**2); C.append((P[tail]*w[:,None]).sum(0)/w.sum())
C=np.array(C)[::-1]       # root -> tip
for _ in range(3): C[1:-1]=(C[:-2]+C[1:-1]*2+C[2:])/4
# extend root into the body a little so the first bone starts inside the butt
seg=np.linalg.norm(np.diff(C,axis=0),axis=1); L=np.concatenate([[0],np.cumsum(seg)])
def at(t): return np.array([np.interp(t,L,C[:,k]) for k in range(3)])
# shorten the tail: the same curve scaled down around its root, the tube a bit thinner. TAIL_LEN in metres
TAIL_LEN=float(os.environ.get('TAIL_LEN','0.85')); sc=TAIL_LEN/L[-1]; root=C[0].copy()
fine=np.array([at(t) for t in np.linspace(0,L[-1],400)]); ft=np.linspace(0,L[-1],400)
for i in np.where(tail)[0]:
  d=np.linalg.norm(fine-P[i],axis=1); j=int(np.argmin(d)); c=fine[j]; t=ft[j]
  thin=1-0.15*min(1,t/0.3)
  P[i]=root+sc*(c-root)+thin*(P[i]-c)
  me.data.vertices[int(i)].co=mathutils.Vector(P[i])
C=root+sc*(C-root); L=L*sc
N=10
J=[at(L[-1]*i/N) for i in range(N+1)]
print('tail length',round(L[-1],3),'root',J[0].round(3),'tip',J[-1].round(3))

bpy.ops.object.mode_set(mode='EDIT')
eb=arm.data.edit_bones
def V(*a): return mathutils.Vector(a)
# connect arm and leg chains so IK lands the hands and feet where they should be
for s in 'LR':
  eb[s+'_Upperarm'].tail=eb[s+'_Forearm'].head.copy()
  eb[s+'_Forearm'].tail=eb[s+'_Hand'].head.copy()
  eb[s+'_Thigh'].tail=eb[s+'_Calf'].head.copy()
  eb[s+'_Calf'].tail=eb[s+'_Foot'].head.copy()
# neck and head: the head sits low in the mane, so its pivot goes behind the face
eb['Spine02'].tail=V(0,-0.335+SHIFT,0.560)
eb['NeckTwist01'].head=V(0,-0.335+SHIFT,0.560); eb['NeckTwist01'].tail=V(0,-0.350+SHIFT,0.572)
eb['NeckTwist02'].head=V(0,-0.350+SHIFT,0.572); eb['NeckTwist02'].tail=V(0,-0.365+SHIFT,0.585)
eb['Head'].head=V(0,-0.365+SHIFT,0.585); eb['Head'].tail=V(0,-0.385+SHIFT,0.76)
eb['Head'].roll=0
for n in ['FacialBone','L_Eye','R_Eye']:
  b=eb[n]; d=b.tail-b.head; b.head=b.head+V(0,0,-0.12); b.tail=b.head+d  # down to eye level
# tail chain
prev=eb['Pelvis']
for i in range(N):
  b=eb.new('Tail%02d'%(i+1)); b.head=V(*J[i]); b.tail=V(*J[i+1]); b.parent=prev
  b.use_connect=False; b.use_deform=True   # loose, so a move can stretch the tail by sliding each bone out along the one before
  # roll so local X stays roughly sideways (world X)
  b.align_roll(V(0,0,1) if abs((b.tail-b.head).normalized().z)<0.9 else V(0,-1,0))
  prev=b
bpy.ops.object.mode_set(mode='OBJECT')

# weights
vg={g.name:g for g in me.vertex_groups}
def setw(i,d):
  i=int(i)
  for g in me.vertex_groups:
    try: g.remove([i])
    except: pass
  for n,w in d.items():
    if w>1e-4:
      if n not in vg: vg[n]=me.vertex_groups.new(name=n)
      vg[n].add([i],float(w),'REPLACE')
for i in range(N): vg['Tail%02d'%(i+1)]=me.vertex_groups.new(name='Tail%02d'%(i+1))
# tail: project each tail vertex on the centreline
Jn=np.array(J)
for i in np.where(tail)[0]:
  p=P[i]; best=(1e9,0)
  for k in range(N):
    a,b=Jn[k],Jn[k+1]; ab=b-a; t=np.clip(np.dot(p-a,ab)/np.dot(ab,ab),0,1)
    dd=np.linalg.norm(a+ab*t-p)
    if dd<best[0]: best=(dd,k+t)
  u=best[1]-0.5; k=int(np.floor(u)); f=u-k
  d={}
  if k<0: d['Tail01']=1.0
  elif k>=N-1: d['Tail%02d'%N]=1.0
  else: d['Tail%02d'%(k+1)]=1-f; d['Tail%02d'%(k+2)]=f
  if best[1]<0.6:   # blend the very root into the pelvis
    w=best[1]/0.6; d={n:x*w for n,x in d.items()}; d['Pelvis']=d.get('Pelvis',0)+(1-w)
  setw(i,d)
# head region
c=np.array([0,-0.42+SHIFT,0.64])
for i in np.where(~tail)[0]:
  p=P[i]; R=np.array([0.12,0.11,0.2 if p[2]>c[2] else 0.13])
  r=np.linalg.norm((p-c)/R)
  t=np.clip((1.3-r)/(1.3-0.85),0,1); w=t*t*(3-2*t)
  if w<=0: continue
  old={me.vertex_groups[g.group].name:g.weight for g in me.data.vertices[i].groups}
  tot=sum(old.values()) or 1
  d={n:x/tot*(1-w) for n,x in old.items() if n not in ('Head',)}
  d['Head']=w*0.85; d['NeckTwist02']=d.get('NeckTwist02',0)+w*0.15
  setw(i,d)

# ---------- the face sits higher: everything that moves with the head goes up, and so do the head bones ----------
FACE_UP=float(os.environ.get('FACE_UP','0.045'))
for v in me.data.vertices:
  w=sum(g.weight for g in v.groups if me.vertex_groups[g.group].name in ('Head','NeckTwist02'))
  if w>0: v.co.z+=FACE_UP*min(1,w)
bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
for n in ['Head','FacialBone','L_Eye','R_Eye']:
  b=arm.data.edit_bones[n]; b.head.z+=FACE_UP; b.tail.z+=FACE_UP
arm.data.edit_bones['NeckTwist02'].tail.z+=FACE_UP
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- a new tail: the old one was lumpy, so it is cut off and a smooth tube of even thickness takes its place along the same line ----------
import bmesh
PATCH=json.load(open(os.path.join(WORK,'patches.json')))
def uvrect(name,u,v):   # u, v from 0 to 1 inside a patch of the texture
  x0,y0,x1,y1=PATCH[name]; return ((x0+.5+(x1-x0-1)*u)/1024, 1-(y0+.5+(y1-y0-1)*v)/1024)
bm=bmesh.new(); bm.from_mesh(me.data); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm,geom=[bm.verts[int(i)] for i in np.where(D<1.75)[0]],context='VERTS'); bm.to_mesh(me.data); bm.free()
TAIL_R=float(os.environ.get('TAIL_R','0.05'))
# a smooth line through the joints, started a little inside his rump
def catmull(pts,n):
  pts=[pts[0]+(pts[0]-pts[1])]+list(pts)+[pts[-1]+(pts[-1]-pts[-2])]; out=[]
  for i in range(1,len(pts)-2):
    p0,p1,p2,p3=pts[i-1],pts[i],pts[i+1],pts[i+2]
    for k in range(n): t=k/n; out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
  out.append(pts[-2]); return np.array(out)
Jn=np.array(J); root_in=Jn[0]-(Jn[1]-Jn[0])/np.linalg.norm(Jn[1]-Jn[0])*0.07
line=catmull([root_in]+list(Jn),3)
seg=np.linalg.norm(np.diff(line,axis=0),axis=1); along=np.concatenate([[0],np.cumsum(seg)])-np.linalg.norm(Jn[0]-root_in)   # 0 at the old root
SIDES=7; verts=[]; faces=[]; uvs=[]; wts=[]; prev_n=None
def tail_w(t):   # bones for a spot t along the tail (0 root, 1 tip), blended like the old tail, the root into the pelvis
  u=t*N-0.5; k=int(np.floor(u)); f=u-k; d={}
  if k<0: d['Tail01']=1.0
  elif k>=N-1: d['Tail%02d'%N]=1.0
  else: d['Tail%02d'%(k+1)]=1-f; d['Tail%02d'%(k+2)]=f
  if t*N<0.6: w=max(0,t*N/0.6); d={n:x*w for n,x in d.items()}; d['Pelvis']=d.get('Pelvis',0)+(1-w)
  return d
L=along[-1]; rings=[]
for i,(c,a) in enumerate(zip(line,along)):
  tg=(line[min(i+1,len(line)-1)]-line[max(i-1,0)]); tg/=np.linalg.norm(tg)
  ref=np.array([1.0,0,0]) if abs(tg[0])<.9 else np.array([0,0,1.0]); n1=np.cross(tg,ref); n1/=np.linalg.norm(n1); n2=np.cross(tg,n1)
  if prev_n is not None and np.dot(n1,prev_n)<0: n1=-n1; n2=-n2
  prev_n=n1; t=max(0,a)/L; r=TAIL_R*(1-0.12*t)       # a touch thinner toward the end
  rings.append((c,n1,n2,r,t))
for i,(c,n1,n2,r,t) in enumerate(rings):
  for j in range(SIDES):
    an=j/SIDES*2*np.pi; verts.append(c+(n1*np.cos(an)+n2*np.sin(an))*r); wts.append(tail_w(t))
# a round cap at the end
c,n1,n2,r,t=rings[-1]; tg=line[-1]-line[-2]; tg/=np.linalg.norm(tg)
for k,(f,rr) in enumerate([(.45,.8),(.8,.45)]):
  for j in range(SIDES):
    an=j/SIDES*2*np.pi; verts.append(c+tg*r*f+(n1*np.cos(an)+n2*np.sin(an))*r*rr); wts.append(tail_w(1))
verts.append(c+tg*r); wts.append(tail_w(1)); tipv=len(verts)-1
nr=len(rings)+2
for i in range(nr-1):
  for j in range(SIDES):
    a=i*SIDES+j; b=i*SIDES+(j+1)%SIDES; faces.append(([a,b,b+SIDES,a+SIDES],[(j/SIDES,i/nr),((j+1)/SIDES,i/nr),((j+1)/SIDES,(i+1)/nr),(j/SIDES,(i+1)/nr)],'cream'))
for j in range(SIDES): a=(nr-1)*SIDES+j; b=(nr-1)*SIDES+(j+1)%SIDES; faces.append(([a,b,tipv],[(j/SIDES,.97),((j+1)/SIDES,.97),(.5,1)],'cream'))

# ---------- anime spikes down his head and back, swept back, each with a light pink glowing tip ----------
# (root x, y, z standing up as in the model's rest pose, direction, length, width, bone). On all fours the body tips forward, so straight back here ends up back and up
H=FACE_UP
SINK=float(os.environ.get('SINK','0.055'))   # how deep each spike's root sits under his fur
# big, medium, small, swept back low. They start at his head and run down his back, rooted in the fur.
# Each: (root, direction, length, width, bone) and for the big one how much its tip bends to one side and how lopsided its base is
SPIKES=[
  ((0,.07,.63),(0,1,-.12),.27,.085,'Spine02',{'bend':.12,'lop':.2}),                                           # big, on his upper back right behind the head, a little lopsided
  ((.06,.07,.60),(.4,.9,-.2),.17,.06,'Spine02'),((-.06,.07,.60),(-.4,.9,-.2),.16,.058,'Spine02'),             # medium beside it
  ((0,.08,.55),(0,1,-.22),.19,.068,'Spine02',{'bend':-.1}),                                                   # medium behind it
  ((.07,.07,.51),(.55,.85,-.3),.11,.048,'Spine01'),((-.07,.07,.51),(-.55,.85,-.3),.11,.048,'Spine01'),((0,.07,.47),(0,1,-.32),.12,.052,'Spine01'),
  ((.06,.06,.44),(.5,.86,-.35),.08,.04,'Waist'),((-.06,.06,.44),(-.5,.86,-.35),.08,.04,'Waist'),((0,.06,.41),(0,1,-.4),.09,.044,'Waist')]   # small down the back
RINGS=[(-.12,1.15),(0,1),(.42,.62),(.6,.44),(.78,.27),(.9,.13)]   # (how far along, how wide) before the point. It starts below its root, inside him. The heat colors start about halfway up
from mathutils.bvhtree import BVHTree
from mathutils import Vector
BODY=BVHTree.FromPolygons([v.co.copy() for v in me.data.vertices],[list(p.vertices) for p in me.data.polygons])
for sp in SPIKES:
  root,dr,ln,wd,bone=sp[:5]; o=sp[5] if len(sp)>5 else {}
  dr=np.array(dr,float); dr/=np.linalg.norm(dr); side=np.array([1.0,0,0])-dr*dr[0]; side/=np.linalg.norm(side); up=np.cross(dr,side)
  if up[2]<0: up=-up
  # sit it in his fur: find the body's surface nearest the given spot and sink the root under it
  hit,nrm,_,_=BODY.find_nearest(Vector(root)); hit=np.array(hit); out=hit-np.array([0,-.08,hit[2]])
  nrm=np.array(nrm); nrm=nrm if np.dot(nrm,out)>0 else -nrm
  r0=hit-nrm*SINK; lop=o.get('lop',0); bend=o.get('bend',0)
  def ring(t,s):   # a diamond, a bit taller on top, so it reads as a spike from every side; lop makes one side wider, bend moves it sideways more the further out
    tt=max(t,0); c=r0+dr*ln*t+side*ln*bend*tt*tt+up*ln*.06*tt*tt
    return [c+side*wd*s*(1+lop),c+up*wd*s*.8,c-side*wd*s*(1-lop*.5),c-up*wd*s*.55]
  b0=len(verts)
  for t,s_ in RINGS: verts+=ring(t,s_)
  verts.append(r0+dr*ln+side*ln*bend+up*ln*.06); tip=len(verts)-1
  verts.append(r0+dr*ln*RINGS[0][0]-nrm*.03); bot=len(verts)-1          # closes the bottom, deep inside him
  wts+=[{bone:1.0}]*(len(RINGS)*4+2)
  for r in range(len(RINGS)-1):
    for j in range(4):
      k=(j+1)%4; a_=b0+r*4; t0,t1=max(0,RINGS[r][0]),max(0,RINGS[r+1][0])
      faces.append(([a_+j,a_+k,a_+4+k,a_+4+j],[(j/4,1-t0),((j+1)/4,1-t0),((j+1)/4,1-t1),(j/4,1-t1)],'heat'))
  a_=b0+(len(RINGS)-1)*4; t0=RINGS[-1][0]
  for j in range(4): k=(j+1)%4; faces.append(([a_+j,a_+k,tip],[(j/4,1-t0),((j+1)/4,1-t0),(.5,0)],'heat'))
  for j in range(4): k=(j+1)%4; faces.append(([b0+k,b0+j,bot],[(j/4,1),((j+1)/4,1),(.5,1)],'heat'))
# build it as its own object and join it to the body
nm=bpy.data.meshes.new('extra'); nm.from_pydata([tuple(v) for v in verts],[],[f[0] for f in faces]); nm.update()
uvl=nm.uv_layers.new(name=me.data.uv_layers[0].name)
for poly,(idx,uv,patch) in zip(nm.polygons,faces):
  for li,q in zip(poly.loop_indices,uv): uvl.data[li].uv=uvrect(patch,*q)
n_tail=sum(1 for f in faces if f[2]=='cream'); n_body=len(me.data.polygons)
ob=bpy.data.objects.new('extra',nm); bpy.context.scene.collection.objects.link(ob); nm.materials.append(me.data.materials[0])
for i,d in enumerate(wts):
  for n,x in d.items():
    if x>1e-4: (ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)).add([i],float(x),'REPLACE')
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); me.select_set(True); bpy.context.view_layer.objects.active=me; bpy.ops.object.join()
for poly in me.data.polygons[n_body+n_tail:]: poly.use_smooth=False   # the spikes are flat cut, the body and tail stay smooth
for poly in me.data.polygons[n_body:n_body+n_tail]: poly.use_smooth=True
print('new tail and spikes', len(verts), 'verts')
# eye/facial bones and the old head bone weights are folded in above; drop empty groups
# texture
img=bpy.data.images.load(os.path.join(WORK,'monkey_color.png')); img.name='monkey_color'
for m in me.data.materials:
  nt=m.node_tree
  for n in list(nt.nodes):
    if n.type=='TEX_IMAGE':
      if any(l.to_socket.name=='Alpha' for o in n.outputs for l in o.links): nt.nodes.remove(n)
      else: n.image=img
    elif n.type=='NORMAL_MAP': nt.nodes.remove(n)
# at most 4 bones per vertex, weights summing to 1
bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); bpy.context.view_layer.objects.active=me
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL',lock_active=False)
for g in list(me.vertex_groups):
  if g.name not in arm.data.bones: me.vertex_groups.remove(g)
arm.name='Monkey'; me.name='MonkeyBody'
json.dump({'tailN':N,'J':Jn.tolist()},open(os.path.join(WORK,'tail.json'),'w'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK,'rig.blend'))
print('saved')
