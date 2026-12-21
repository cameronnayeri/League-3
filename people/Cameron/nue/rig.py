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
