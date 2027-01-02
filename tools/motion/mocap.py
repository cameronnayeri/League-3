"""Recorded human movement (BVH, CMU names) -> the same pose words, so it can be pushed like a hand made move."""
import numpy as np
from bvh import read
from body import *
G=lambda v:np.stack([v[...,0],v[...,2],v[...,1]],-1)              # x left, y up, z forward -> [left, forward, up]
def angles(r): a=r.as_euler('YZX',degrees=True);return np.stack([a[:,2],-a[:,1],np.degrees(np.unwrap(np.radians(a[:,0])))],1)
def smooth(x,w):
  k=np.hanning(w+2)[1:-1];k/=k.sum();p=np.pad(x,((w//2,w//2),)+((0,0),)*(x.ndim-1),'edge');return np.apply_along_axis(lambda c:np.convolve(c,k,'valid'),0,p)
def words(path,body,a=0,b=None,way=None,mirror=False):
  """every frame as pose words, lengths already in his size, places as seen in the world (not yet on his spot). way: degrees, or None for where he travels"""
  n,P,Q,rest,dt=read(path);i=n.index;P=P[1:][a:b];Q=[q[1:][a:b] for q in Q]
  hip=(P[:,i('LeftUpLeg')]+P[:,i('RightUpLeg')])/2
  if way is None: d=hip[-1]-hip[0];way=np.degrees(np.arctan2(d[0],d[2]))
  U=R.from_euler('y',-way,degrees=True);ground=min(np.percentile(P[:,i(s+'ToeBase'),1],3) for s in('Left','Right'))
  P=np.stack([U.apply(P[:,j]-[0,ground,0]) for j in range(len(n))],1);Q=[U*q for q in Q];hip=(P[:,i('LeftUpLeg')]+P[:,i('RightUpLeg')])/2
  leg=np.linalg.norm(rest[i('LeftLeg')]-rest[i('LeftUpLeg')])+np.linalg.norm(rest[i('LeftFoot')]-rest[i('LeftLeg')]);k=body.lleg/leg
  stand=leg+np.median([np.percentile(P[:,i(s+'Foot'),1],5) for s in('Left','Right')]);o={'dt':dt}
  o['hips']=G((hip-[0,stand,0])*k);o['turn']=angles(Q[i('Hips')]);o['chest']=angles(Q[i('Hips')].inv()*Q[i('Spine1')]);o['head']=angles(Q[i('Head')])
  for s,S in(('L','Left'),('R','Right')):
    A,E,W=(P[:,i(S+x)] for x in('Arm','ForeArm','Hand'));al=np.linalg.norm(E-A,axis=1)+np.linalg.norm(W-E,axis=1);o['hand'+s]=G((W-A)/al[:,None])
    d=(W-A)/np.linalg.norm(W-A,axis=1)[:,None];e=E-A;e=e-d*(e*d).sum(1)[:,None];o['elbow'+s]=G(e/np.linalg.norm(e,axis=1)[:,None]+[0,-.05,0])
    f=P[:,i(S+'Foot')];t=P[:,i(S+'ToeBase')]-f;r=rest[i(S+'ToeBase')]-rest[i(S+'Foot')];pitch=lambda v:np.degrees(np.arctan2(-v[...,1],np.hypot(v[...,0],v[...,2])))
    kn=P[:,i(S+'Leg')]-(hip+f)/2;o['knee'+s]=G(kn/np.linalg.norm(kn,axis=1)[:,None])
    o['ankle'+s]=G(f*k-[0,np.percentile(f[:,1],4)*k,0]);o['sole'+s]=np.stack([np.clip(np.degrees(np.arctan2((1 if s=='L' else -1)*t[:,0],np.abs(t[:,2]))),-20,35),pitch(t)-np.percentile(pitch(t),35)],1)
  return o
def foot(body,ank,yawlift,sg):
  """ankle place above standing -> the foot word"""
  y,l=yawlift;yaw=R.from_euler('y',sg*y,degrees=True);r=np.radians(l);c=yaw.apply([0,np.sin(abs(r))*body.ankle*1.1,np.sin(r)*body.ankle*.6]);return [ank[0]-c[0],ank[1]-c[2],ank[2]-c[1],y,l]
