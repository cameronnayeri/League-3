"""Helpers for Nue's moves: control bones with IK for hands and feet, and bone turns written in plain world directions. Used by anim.py."""
# Animation engine for the monkey: controls, IK, manual FK for keyed bones.
import bpy, math, json
from mathutils import Vector, Quaternion, Matrix, Euler
R=math.radians
def Rx(a): return Matrix.Rotation(R(a),4,'X')
def Ry(a): return Matrix.Rotation(R(a),4,'Y')
def Rz(a): return Matrix.Rotation(R(a),4,'Z')
def T(v): return Matrix.Translation(Vector(v))

def signed_angle(u,v,n):
  a=u.angle(v)
  if u.cross(v).angle(n)<1: a=-a
  return a
def pole_angle(base,ik,pole):
  pn=(ik.tail-base.head).cross(pole-base.head)
  pa=pn.cross(base.tail-base.head)
  return signed_angle(base.x_axis,pa,base.tail-base.head)

POLES={}
def setup(arm):
  bpy.context.view_layer.objects.active=arm
  bpy.ops.object.mode_set(mode='EDIT')
  eb=arm.data.edit_bones
  for s in 'LR':
    sg=1 if s=='L' else -1
    for src,dst in [('_Hand','IK_hand.'),('_Foot','IK_foot.')]:
      b=eb.new(dst+s); o=eb[s+src]; b.head=o.head; b.tail=o.tail; b.roll=o.roll; b.use_deform=False
    up=eb[s+'_Upperarm']; fo=eb[s+'_Forearm']
    pa=eb.new('pole_arm.'+s); p=fo.head+Vector((0.12*sg,0.35,0.0)); pa.head=p; pa.tail=p+Vector((0,0,0.05)); pa.use_deform=False
    th=eb[s+'_Thigh']; ca=eb[s+'_Calf']
    pl=eb.new('pole_leg.'+s); p=ca.head+Vector((0.15*sg,-0.35,0.05)); pl.head=p; pl.tail=p+Vector((0,0,0.05)); pl.use_deform=False
    POLES['arm'+s]=pole_angle(up,fo,pa.head); POLES['leg'+s]=pole_angle(th,ca,pl.head)
  bpy.ops.object.mode_set(mode='POSE')
  pb=arm.pose.bones
  for s in 'LR':
    for chain,tgt,pole,key in [(s+'_Forearm','IK_hand.'+s,'pole_arm.'+s,'arm'+s),(s+'_Calf','IK_foot.'+s,'pole_leg.'+s,'leg'+s)]:
      c=pb[chain].constraints.new('IK'); c.target=arm; c.subtarget=tgt; c.pole_target=arm; c.pole_subtarget=pole
      c.pole_angle=POLES[key]; c.chain_count=2; c.use_stretch=False
    for b,tgt in [(s+'_Hand','IK_hand.'+s),(s+'_Foot','IK_foot.'+s)]:
      c=pb[b].constraints.new('COPY_ROTATION'); c.target=arm; c.subtarget=tgt
  for b in pb: b.rotation_mode='QUATERNION'
  bpy.ops.object.mode_set(mode='OBJECT')

class Pose:
  """basis matrices for keyed bones, built from world-axis deltas"""
  def __init__(s,arm):
    s.arm=arm; s.B={}; s.bones=arm.data.bones
  def rest(s,n): return s.bones[n].matrix_local
  def rot(s,n,M):   # delta rotation about world (rest) axes, applied to bone n
    Rr=s.rest(n).to_3x3().to_4x4()
    s.B[n]=s.B.get(n,Matrix())@ (Rr.inverted()@M@Rr)
  def move(s,n,d):  # world offset at rest orientation
    Rr=s.rest(n).to_3x3()
    b=s.B.get(n,Matrix()); loc=Rr.inverted()@Vector(d)
    s.B[n]=T(loc)@b
  def place(s,n,p,M=Matrix()):   # unparented control: world position p, world delta rotation M
    r=s.rest(n); Rr=r.to_3x3().to_4x4()
    loc=r.to_3x3().inverted()@(Vector(p)-r.translation)
    s.B[n]=T(loc)@(Rr.inverted()@M@Rr)
  def fk(s,n):
    b=s.bones[n]; basis=s.B.get(n,Matrix())
    if b.parent is None: return b.matrix_local@basis
    return s.fk(b.parent.name)@(b.parent.matrix_local.inverted()@b.matrix_local)@basis
  def aim_world(s,n,Rw):   # set bone n so its world rotation is Rw @ rest rotation (keeps chain position)
    b=s.bones[n]; par=s.fk(b.parent.name)
    rel=b.parent.matrix_local.inverted()@b.matrix_local
    target=(Rw@b.matrix_local.to_3x3().to_4x4())
    cur=(par@rel).to_3x3().to_4x4()
    s.B[n]=cur.inverted()@target
  def point(s,n,d,out=0):   # rotate bone n (from its posed-parent frame) so its Y axis points along world d. out: slide it that far further along its parent, to stretch a chain
    b=s.bones[n]; par=s.fk(b.parent.name); rel=b.parent.matrix_local.inverted()@b.matrix_local
    cur=(par@rel).to_3x3()
    y=cur.col[1].normalized()
    q=y.rotation_difference(Vector(d).normalized())
    target=q.to_matrix()@cur
    R=(cur.inverted()@target).to_4x4()
    if out: R=T(rel.to_3x3().inverted()@Vector((0,out,0)))@R
    s.B[n]=R
  def apply(s,frame=None):
    pb=s.arm.pose.bones
    for n,M in s.B.items():
      p=pb[n]; loc,rot,sc=M.decompose(); p.location=loc; p.rotation_quaternion=rot
      if frame is not None:
        p.keyframe_insert('location',frame=frame); p.keyframe_insert('rotation_quaternion',frame=frame)

def tail_dir(a,b):
  a=R(a); b=R(b)
  return Vector((math.cos(a)*math.sin(b), math.cos(a)*math.cos(b), math.sin(a)))
def set_tail(P,A,B,S=None):
  """A: how far each tail bone points up from straight back, B: how far to the side, in degrees. S: how many times its own length each bone is (stretch)"""
  for k in range(len(A)):
    n='Tail%02d'%(k+1); out=0
    if S and k: par=P.bones[n].parent; out=par.length*(S[k-1]-1)
    P.point(n, tail_dir(A[k],B[k]), out)
def base_body(P,c):
  P.move('Hip',(c.get('hipx',0),c.get('hipy',0),c['hipz'])); P.rot('Hip',Rz(c.get('hipyaw',0))@Ry(c.get('hiproll',0))@Rx(c['hipp']))
  P.rot('Pelvis',Rx(c.get('pelv',0)))
  P.rot('Waist',Rx(c['w'])); P.rot('Spine01',Rx(c['s1'])); P.rot('Spine02',Rx(c['s2'])@Ry(c.get('chestroll',0)))
def limbs(P,c,hands,feet):
  """hands/feet: dict side->(pos, deltaRot)"""
  for s,sg in (('L',1),('R',-1)):
    sh=P.fk(s+'_Upperarm').translation
    p,M=hands[s]; P.place('IK_hand.'+s,p,M)
    P.place('pole_arm.'+s,(sh.x+0.15*sg, sh.y+0.4, sh.z-0.05))
    hj=P.fk(s+'_Thigh').translation
    p,M=feet[s]; P.place('IK_foot.'+s,p,M)
    P.place('pole_leg.'+s,(hj.x+0.25*sg, hj.y-0.4, hj.z+0.05))
