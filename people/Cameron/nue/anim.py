"""Nue's clips: idle, run (a fast gallop in place) and the ability moves. Every pose is made from numbers here, then build.py bakes them."""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, math
from engine import *
PI=math.pi
def ss(a,b,x):
  t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t
TAIL_IDLE_A=[-10,30,68,84,90,96,115,150,190,225]
TAIL_IDLE_B=[0,0,0,0,3,6,10,14,16,16]
BASE=dict(hipz=-0.05, hipp=32, w=5, s1=5, s2=6)

def hand_traj(p,ph,duty,yc,L,h,x):
  q=(p-ph)%1
  if q<duty:
    u=q/duty; y=yc-L/2+L*u; roll=ss(0.55,1,u)
    return (x,y,0.05+0.035*roll), Rx(-75+40*roll)
  u=(q-duty)/(1-duty)
  y=yc+L/2-L*ss(0,1,u); z=0.05+0.035*(1-ss(0,0.25,u))+h*math.sin(PI*u)**0.8
  pit=lerp(-35,-115,ss(0,0.55,u)) if u<0.55 else lerp(-115,-75,ss(0.55,1,u))
  return (x,y,z), Rx(pit)
def foot_traj(p,ph,duty,yc,L,h,x):
  q=(p-ph)%1
  if q<duty:
    u=q/duty; y=yc-L/2+L*u; lift=ss(0.55,1,u)
    return (x,y,0.055+0.05*lift), Rx(45*lift)
  u=(q-duty)/(1-duty)
  y=yc+L/2-L*ss(0,1,u); z=0.055+0.05*(1-ss(0,0.3,u))+h*math.sin(PI*u)**0.7
  pit=lerp(45,60,ss(0,0.3,u)) if u<0.3 else lerp(60,-12,ss(0.3,1,u))
  return (x,y,z), Rx(pit)

def run_pose(P,p):
  flex=math.cos(2*PI*(p-0.97))
  c=dict(BASE)
  c['hipz']=-0.075+0.03*math.cos(2*PI*(p-0.93))
  c['hipp']=40+8*math.sin(2*PI*(p-0.2))
  c['hipy']=-0.02*math.sin(2*PI*(p-0.4))
  c['hiproll']=3*math.sin(2*PI*p)
  c['pelv']=-14*flex
  c['w']=5+6*flex; c['s1']=5+5*flex; c['s2']=6+2*flex
  base_body(P,c)
  P.aim_world('Head',Rx(-15-5*math.sin(2*PI*(p-0.3)))@Rz(2*math.sin(2*PI*p)))
  sh=P.fk('L_Upperarm').translation
  ycf=-0.265; ych=0.0
  hands={'L':hand_traj(p,0.45,0.36,ycf,0.28,0.12,0.20),'R':hand_traj(p,0.53,0.36,ycf,0.28,0.12,-0.20)}
  feet={'L':foot_traj(p,0.0,0.40,ych,0.32,0.10,0.10),'R':foot_traj(p,0.07,0.40,ych,0.32,0.10,-0.10)}
  limbs(P,c,hands,feet)
  A=[a-14*(1-k/9)+12*math.sin(2*PI*(p-0.15-k*0.08)) for k,a in enumerate(TAIL_IDLE_A)]
  B=[b*0.6+6*math.sin(2*PI*(p-k*0.08)) for k,b in enumerate(TAIL_IDLE_B)]
  set_tail(P,A,B)

def bump(t,a,b):
  if t<a or t>b: return 0
  return math.sin(PI*(t-a)/(b-a))**2
def idle_pose(P,t):
  br=math.sin(2*PI*2*t)
  c=dict(BASE)
  c['hipz']=-0.05+0.006*br; c['hipx']=0.012*math.sin(2*PI*t); c['hiproll']=1.5*math.sin(2*PI*t)
  c['s2']=6-1.8*br; c['w']=5-0.8*br
  base_body(P,c)
  yaw=20*math.sin(2*PI*t)+7*math.sin(6*PI*t+0.5)
  pit=-15-3*math.sin(4*PI*t+1)+6*bump(t,0.3,0.42)
  P.aim_world('Head',Rz(yaw)@Rx(pit))
  sh=P.fk('L_Upperarm').translation
  fb=bump(t,0.58,0.72)
  hands={'L':((0.21,-0.26,0.05),Rx(-75)),'R':((-0.21,-0.26-0.03*fb,0.05+0.06*fb),Rx(-75-25*fb))}
  feet={'L':((0.10,-0.02,0.055),Matrix()),'R':((-0.10,-0.02,0.055),Matrix())}
  limbs(P,c,hands,feet)
  A=[a+5*math.sin(2*PI*2*t-k*0.35) for k,a in enumerate(TAIL_IDLE_A)]
  B=[b+10*math.sin(2*PI*t-k*0.25) for k,b in enumerate(TAIL_IDLE_B)]
  set_tail(P,A,B)

CLIPS={'idle':(idle_pose,120),'run':(run_pose,14)}

def make(arm,name):
  fn,N=CLIPS[name]
  act=bpy.data.actions.new(name+'_src'); arm.animation_data_create(); arm.animation_data.action=act
  for f in range(N+1):
    for b in arm.pose.bones: b.matrix_basis=Matrix()
    P=Pose(arm); fn(P,(f%N)/N); P.apply(frame=f)
  return act,N

# ---------- moves for abilities. Each: f(P, t seconds) ; length in seconds; hit = when it lands ----------
def env(t,a,b,c,d):
  """0 before a, up to 1 by b, holds, back to 0 from c to d"""
  return ss(a,b,t)*(1-ss(c,d,t))
def stand(P,c,hands=None,feet=None,head=Matrix(),tailA=None,tailB=None):
  base_body(P,c)
  P.aim_world('Head',head)
  H={'L':((0.21,-0.26,0.05),Rx(-75)),'R':((-0.21,-0.26,0.05),Rx(-75))}
  F={'L':((0.10,-0.02,0.055),Matrix()),'R':((-0.10,-0.02,0.055),Matrix())}
  H.update(hands or {}); F.update(feet or {})
  limbs(P,c,H,F)
  set_tail(P,tailA or TAIL_IDLE_A,tailB or TAIL_IDLE_B)

def swipe(side):
  sg=1 if side=='L' else -1
  def f(P,t):
    up=env(t,0,.2,.2,.3); hit=env(t,.2,.3,.36,.6)
    c=dict(BASE); c['hipp']=32+10*hit-4*up; c['hipy']=-0.06*hit; c['hiproll']=-6*sg*up+4*sg*hit; c['hipyaw']=-8*sg*up+14*sg*hit
    c['s2']=6+6*hit
    # hand rises up and back, then rakes down and forward across the body
    if t<0.2: k=ss(0,.2,t); p=(lerp(0.21,0.30,k)*sg, lerp(-0.26,-0.18,k), lerp(0.05,0.42,k)); M=Rx(lerp(-75,10,k))
    elif t<0.3: k=ss(.2,.3,t); p=(lerp(0.30,0.02,k)*sg, lerp(-0.18,-0.55,k), lerp(0.42,0.12,k)); M=Rx(lerp(10,-120,k))@Rz(-40*sg*k)
    else: k=ss(.36,.6,t); p=(lerp(0.02,0.21,k)*sg, lerp(-0.55,-0.26,k), lerp(0.12,0.05,k)+0.06*math.sin(PI*k)); M=Rx(lerp(-120,-75,k))@Rz(-40*sg*(1-k))
    stand(P,c,hands={side:(p,M)},head=Rz(10*sg*hit)@Rx(-15+8*hit))
  return f

def pounce(P,t):
  crouch=env(t,0,.18,.18,.3); fly=env(t,.18,.32,.4,.5); land=env(t,.42,.5,.55,.8)
  c=dict(BASE); c['hipz']=-0.05-0.07*crouch+0.06*fly-0.06*land; c['hipp']=32+12*crouch-12*fly+14*land
  c['w']=5+6*crouch-6*fly+4*land; c['s1']=5+5*crouch-5*fly; c['pelv']=-10*crouch+12*fly
  # arms reach out ahead in the air, slam down on landing
  hz=0.05+0.25*fly; hy=-0.26-0.25*fly-0.06*land
  H={s:((0.21*sg*(1+0.3*fly),hy,hz),Rx(-75-40*fly)) for s,sg in (('L',1),('R',-1))}
  F={s:((0.10*sg,-0.02+0.18*fly,0.055+0.12*fly),Rx(50*fly)) for s,sg in (('L',1),('R',-1))}
  A=[a-30*fly+10*land for a in TAIL_IDLE_A]
  stand(P,c,hands=H,feet=F,head=Rx(-20+10*crouch-10*fly),tailA=A)

def screech(P,t):
  up=env(t,0,.25,.6,.9)
  c=dict(BASE); c['hipz']=-0.05+0.05*up; c['hipp']=32-40*up; c['w']=5-6*up; c['s1']=5-6*up; c['s2']=6-8*up
  shake=math.sin(t*60)*up*ss(.2,.3,t)*(1-ss(.5,.6,t))
  H={s:((lerp(0.21,0.36,up)*sg, lerp(-0.26,-0.12,up), lerp(0.05,0.5,up)),Rx(-75+90*up)@Ry(-50*sg*up)) for s,sg in (('L',1),('R',-1))}
  stand(P,c,hands=H,head=Rx(-15-30*up)@Rz(6*shake),tailA=[a+8*up+6*shake for a in TAIL_IDLE_A],tailB=[b+10*shake for b in TAIL_IDLE_B])

def whip(P,t):
  wind=env(t,0,.15,.15,.25); hit=env(t,.15,.25,.35,.6)
  c=dict(BASE); c['hipz']=-0.05-0.03*hit; c['hipp']=32+8*hit; c['pelv']=8*wind-14*hit
  A=[a-25*wind+ (ang-a)*hit for a,ang in zip(TAIL_IDLE_A,[55,95,128,150,165,175,180,183,186,190])]
  B=[b*(1-hit) for b in TAIL_IDLE_B]
  stand(P,c,head=Rx(-15+6*hit),tailA=A,tailB=B)

def lunge(P,t):
  k=ss(0,.12,t)
  c=dict(BASE); c['hipz']=-0.05+0.02*k; c['hipp']=32+26*k; c['w']=5-4*k; c['s1']=5-4*k; c['s2']=6-4*k; c['pelv']=12*k
  H={s:((0.17*sg, -0.26-0.32*k, 0.05+0.12*k),Rx(-75-35*k)) for s,sg in (('L',1),('R',-1))}
  F={s:((0.10*sg, -0.02+0.26*k, 0.055+0.10*k),Rx(55*k)) for s,sg in (('L',1),('R',-1))}
  A=[a-45*k*(1-i/12) for i,a in enumerate(TAIL_IDLE_A)]
  stand(P,c,hands=H,feet=F,head=Rx(-15-25*k),tailA=A,tailB=[b*(1-k) for b in TAIL_IDLE_B])

def bite(P,t):
  grab=env(t,0,.1,.4,.6); snap=env(t,.06,.12,.4,.55); shake=math.sin((t-.12)*55)*ss(.12,.16,t)*(1-ss(.38,.45,t))
  c=dict(BASE); c['hipp']=32+14*snap; c['hipy']=-0.05*snap; c['s2']=6+10*snap; c['hipyaw']=6*shake
  H={s:((lerp(0.21,0.12,grab)*sg, lerp(-0.26,-0.46,grab), lerp(0.05,0.30,grab)),Rx(lerp(-75,-150,grab))@Rz(-30*sg*grab)) for s,sg in (('L',1),('R',-1))}
  stand(P,c,hands=H,head=Rz(14*shake)@Rx(-15+22*snap),tailA=[a-10*snap for a in TAIL_IDLE_A],tailB=[b+8*shake for b in TAIL_IDLE_B])

def call(P,t):
  up=env(t,0,.25,.5,.75)
  c=dict(BASE); c['hipz']=-0.05+0.07*up; c['hipp']=32-48*up; c['w']=5-6*up; c['s1']=5-6*up; c['s2']=6-8*up
  H={s:((lerp(0.21,0.16,up)*sg, lerp(-0.26,-0.10,up), lerp(0.05,0.78,up)),Rx(-75+150*up)) for s,sg in (('L',1),('R',-1))}
  stand(P,c,hands=H,head=Rx(-15-40*up),tailA=[a+(80-a)*up*(1-i/14) if i<6 else a+25*up for i,a in enumerate(TAIL_IDLE_A)])

MOVES={'attack':(swipe('L'),0.6,0.27),'attack2':(swipe('R'),0.6,0.27),'pounce':(pounce,0.8,0.46),'screech':(screech,0.9,0.3),'whip':(whip,0.6,0.25),'lunge':(lunge,0.5,0.05),'bite':(bite,0.6,0.12),'call':(call,0.75,0.3)}
def make_move(arm,name):
  fn,dur,hit=MOVES[name]; N=round(dur*30)
  act=bpy.data.actions.new(name+'_src'); arm.animation_data_create(); arm.animation_data.action=act
  for f in range(N+1):
    for b in arm.pose.bones: b.matrix_basis=Matrix()
    P=Pose(arm); fn(P,f/30); P.apply(frame=f)
  return act,N
