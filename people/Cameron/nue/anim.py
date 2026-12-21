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
def stand(P,c,hands=None,feet=None,head=Matrix(),tailA=None,tailB=None,tailS=None):
  base_body(P,c)
  P.aim_world('Head',head)
  H={'L':((0.21,-0.26,0.05),Rx(-75)),'R':((-0.21,-0.26,0.05),Rx(-75))}
  F={'L':((0.10,-0.02,0.055),Matrix()),'R':((-0.10,-0.02,0.055),Matrix())}
  H.update(hands or {}); F.update(feet or {})
  limbs(P,c,H,F)
  set_tail(P,tailA or TAIL_IDLE_A,tailB or TAIL_IDLE_B,tailS)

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

def screech(P,t):
  up=env(t,0,.25,.6,.9)
  c=dict(BASE); c['hipz']=-0.05+0.05*up; c['hipp']=32-40*up; c['w']=5-6*up; c['s1']=5-6*up; c['s2']=6-8*up
  shake=math.sin(t*60)*up*ss(.2,.3,t)*(1-ss(.5,.6,t))
  H={s:((lerp(0.21,0.36,up)*sg, lerp(-0.26,-0.12,up), lerp(0.05,0.5,up)),Rx(-75+90*up)@Ry(-50*sg*up)) for s,sg in (('L',1),('R',-1))}
  stand(P,c,hands=H,head=Rx(-15-30*up)@Rz(6*shake),tailA=[a+8*up+6*shake for a in TAIL_IDLE_A],tailB=[b+10*shake for b in TAIL_IDLE_B])

def sting_for(m):
  """E, like a scorpion. The tail curls up over his back and cocks, shaking (0 to .29). It swings up into a high arch over his head and grows
  along that arch (.29 to .37), then slams down onto the spot (.4) with the body lurching after it. It stays planted (to .95), then snaps back (to 1.25).
  m: how much the tail stretches, worked out from how far the spot is"""
  def f(P,t):
    cock=ss(0,.24,t)*(1-ss(.29,.34,t)); arch=ss(.29,.34,t)*(1-ss(.36,.4,t)); slam=ss(.36,.4,t); back=ss(.95,1.2,t)
    grow=ss(.3,.37,t)*(1-back); over=math.sin(PI*ss(.38,.5,t))*(1-back)     # a little past the spot, then settles
    shake=math.sin(t*60)*ss(.08,.25,t)*(1-ss(.27,.3,t)); hold=math.sin(t*40)*ss(.42,.5,t)*(1-ss(.6,.8,t))*.5
    lurch=math.sin(PI*ss(.37,.6,t))
    c=dict(BASE); c['hipz']=-0.05-0.03*cock-0.04*lurch; c['hipy']=0.04*cock-0.05*lurch; c['hipp']=32+3*cock-4*arch+16*lurch; c['pelv']=12*cock-14*lurch; c['s2']=6+8*lurch; c['w']=5+4*lurch
    COCK=[82,102,122,142,162,182,202,222,240,255]          # curled up over his back, the tip hanging over itself
    ARCH=[72,88,103,117,130,142,154,166,178,190]           # a high arch reaching forward over his head, the tip level, well above his face
    STING=[60,80,105,135,165,190,212,230,248,262]          # over the top and down onto the spot
    stt=[(1-slam)*(1-cock)*(1-arch) for _ in range(1)][0]  # how much the tail is simply at rest
    A=[]
    for i in range(10):
      a=TAIL_IDLE_A[i]*(1-cock-arch-slam)+COCK[i]*cock+ARCH[i]*arch+STING[i]*slam
      a+=12*over*(i/9)+3*shake+2*hold
      A.append(a*(1-back)+TAIL_IDLE_A[i]*back)
    S=[1+m*(1+.8*(i/9))*grow for i in range(10)]           # each piece longer the further out
    stand(P,c,hands={s:((0.23*sg,-0.24-0.04*lurch,0.05),Rx(-75)) for s,sg in (('L',1),('R',-1))},head=Rx(-15+8*cock+14*lurch)@Rz(3*shake),tailA=A,tailB=[b*(1-max(cock,arch,slam)) for b in TAIL_IDLE_B],tailS=S)
  return f
STINGS={'sting1':200,'sting2':300,'sting3':400}   # how far ahead the tip lands, in game units (250 a metre)
def sting_tip(arm,m):
  P=Pose(arm); sting_for(m)(P,.7); b=arm.data.bones['Tail10']; return -(P.fk('Tail10')@Vector((0,b.length,0))).y
def sting_solve(arm,reach):
  lo,hi=0.0,8.0
  for _ in range(30):
    mid=(lo+hi)/2
    if sting_tip(arm,mid)<reach/250: lo=mid
    else: hi=mid
  return (lo+hi)/2

def lunge(P,t):
  """coils back low for .25 s, then explodes forward into a long reach and holds it"""
  coil=env(t,0,.2,.22,.27); k=ss(.22,.3,t)
  c=dict(BASE); c['hipz']=-0.05-0.07*coil+0.03*k; c['hipy']=0.05*coil-0.04*k; c['hipp']=32+12*coil+16*k; c['w']=5+6*coil-8*k; c['s1']=5+5*coil-8*k; c['s2']=6+4*coil-8*k; c['pelv']=-10*coil+14*k
  H={s:((lerp(0.21,0.24,coil)*sg*(1-.2*k), -0.26+0.06*coil-0.34*k, 0.05+0.14*k),Rx(-75-40*k)) for s,sg in (('L',1),('R',-1))}
  F={s:((0.10*sg, -0.02-0.04*coil+0.30*k, 0.055+0.10*k),Rx(60*k)) for s,sg in (('L',1),('R',-1))}
  A=[a+15*coil-50*k*(1-i/12) for i,a in enumerate(TAIL_IDLE_A)]
  stand(P,c,hands=H,feet=F,head=Rx(-15+12*coil-30*k),tailA=A,tailB=[b*(1-k) for b in TAIL_IDLE_B])

def bite(P,t):
  grab=env(t,0,.1,.4,.6); snap=env(t,.06,.12,.4,.55); shake=math.sin((t-.12)*55)*ss(.12,.16,t)*(1-ss(.38,.45,t))
  c=dict(BASE); c['hipp']=32+14*snap; c['hipy']=-0.05*snap; c['s2']=6+10*snap; c['hipyaw']=6*shake
  H={s:((lerp(0.21,0.12,grab)*sg, lerp(-0.26,-0.46,grab), lerp(0.05,0.30,grab)),Rx(lerp(-75,-150,grab))@Rz(-30*sg*grab)) for s,sg in (('L',1),('R',-1))}
  stand(P,c,hands=H,head=Rz(14*shake)@Rx(-15+22*snap),tailA=[a-10*snap for a in TAIL_IDLE_A],tailB=[b+8*shake for b in TAIL_IDLE_B])

def skyfall(P,t):
  """R. Crouch and coil (0 to .45), burst up (.45 to .6), curled up hanging in the air (to .95), arms swing over the head and down (to 1.3), the crash (1.3), back up (to 1.75).
  The game lifts him off the street itself, this is only the body"""
  crouch=env(t,0,.4,.44,.5); shake=math.sin(t*70)*ss(.15,.4,t)*(1-ss(.44,.46,t))
  burst=env(t,.45,.52,.56,.66); tuck=env(t,.56,.68,.9,1.0); dive=env(t,.92,1.15,1.3,1.32); crash=env(t,1.28,1.31,1.4,1.75)
  c=dict(BASE)
  c['hipz']=-0.05-0.09*crouch+0.06*burst+0.05*tuck-0.09*crash
  c['hipp']=32+10*crouch-45*burst+25*tuck+30*dive+18*crash
  c['w']=5+6*crouch-6*burst+10*tuck+4*dive; c['s1']=5+5*crouch-6*burst+10*tuck+4*dive; c['s2']=6+4*crouch-6*burst+6*tuck+6*dive+6*crash; c['pelv']=-8*crouch+6*burst-20*tuck
  c['hiproll']=2*shake
  def blend(pts):
    tot=sum(w for w,_ in pts) or 1; return tuple(sum(w*p[i] for w,p in pts)/tot for i in range(3))
  w0=max(0,1-crouch-burst-tuck-dive-crash)+1e-6; H={}; F={}
  for s_,sg in (('L',1),('R',-1)):
    H[s_]=(blend([(w0,(0.21*sg,-0.26,0.05)),(crouch,(0.26*sg,-0.2,0.05)),(burst,(0.14*sg,-0.18,0.85)),(tuck,(0.14*sg,-0.32,0.55)),(dive,(0.14*sg,-0.5,0.12)),(crash,(0.3*sg,-0.32,0.05))]),Rx(-75+150*burst+120*tuck-40*dive))
    F[s_]=(blend([(w0,(0.10*sg,-0.02,0.055)),(crouch,(0.12*sg,0.02,0.055)),(burst,(0.10*sg,0.02,0.0)),(tuck,(0.10*sg,-0.08,0.2)),(dive,(0.10*sg,0.16,0.1)),(crash,(0.13*sg,0.0,0.055))]),Rx(40*burst+30*dive))
  A=[a+12*crouch+5*shake-20*burst+30*tuck*(i/9)-30*dive+10*crash for i,a in enumerate(TAIL_IDLE_A)]
  stand(P,c,hands=H,feet=F,head=Rx(-15+15*crouch-35*burst-10*tuck+20*dive+10*crash)@Rz(4*shake),tailA=A,tailB=[b*(1-tuck) for b in TAIL_IDLE_B])

MOVES={'attack':(swipe('L'),0.6,0.27),'attack2':(swipe('R'),0.6,0.27),'screech':(screech,0.9,0.3),'sting1':(None,1.3,0.4),'sting2':(None,1.3,0.4),'sting3':(None,1.3,0.4),'lunge':(lunge,0.6,0.25),'bite':(bite,0.6,0.12),'skyfall':(skyfall,1.75,1.3)}
def make_move(arm,name):
  fn,dur,hit=MOVES[name]; N=round(dur*30)
  if name in STINGS: m=sting_solve(arm,STINGS[name]); fn=sting_for(m); print(name,'stretch',round(m,2),'tip',round(sting_tip(arm,m)*250))
  act=bpy.data.actions.new(name+'_src'); arm.animation_data_create(); arm.animation_data.action=act
  for f in range(N+1):
    for b in arm.pose.bones: b.matrix_basis=Matrix()
    P=Pose(arm); fn(P,f/30); P.apply(frame=f)
  return act,N
