"""Eon's run, starts, stops, basic attacks and Q, written into public/assets/eon.glb. Needs numpy and scipy, no Blender.
Run: python3 tools/motion/eon.py
The run, the start and the stop are recorded people (takes/, CMU motion capture, mocap.cs.cmu.edu, free for commercial use), pushed for the match camera:
more bounce, wider arms, head up. The attacks and Q are key poses in eon_shots.py. Only the clips named here are replaced: mesh, picture and other clips stay."""
import json,os
from mocap import *
HERE=os.path.dirname(os.path.abspath(__file__));TAKES=HERE+'/takes';OUT=HERE+'/../../public/assets/eon'
g=Glb(OUT+'.glb');B=Body(g)
def cycle(f,a,b,way=None):
  o=words(f'{TAKES}/{f}.bvh',B,way=way);n=b-a;x={k:v[a:b+1].copy() for k,v in o.items() if k!='dt'}
  v=(x['hips'][-1,:2]-x['hips'][0,:2]);w=np.linspace(0,1,n+1)[:,None]
  mid=x['hips'][:,:2].mean(0)-v*.5
  for k in('hips','ankleL','ankleR'): x[k][:,:2]-=mid+v*w
  for k in x: x[k]=x[k]-(x[k][-1]-x[k][0])*(w-.5)          # the last picture is the first one
  return x,np.hypot(*v),n*o['dt']
def at_of(x,long,extra={}):
  n=len(x['hips'])-1
  def at(t):
    u=(t/long%1)*n;i=int(u);f=u-i;q=dict(BASE,free=1,**extra);p={k:v[i]*(1-f)+v[min(n,i+1)]*f for k,v in x.items()}
    for k in('hips','turn','chest','head','handL','handR','elbowL','elbowR','kneeL','kneeR'): q[k]=p[k].tolist()
    for s,sg in(('L',1),('R',-1)): q['foot'+s]=foot(B,p['ankle'+s],p['sole'+s],sg)
    return q
  return at
def best(o):
  h=o['hips'][:,1:2];F=np.concatenate([o['ankleL']-o['hips'],o['ankleR']-o['hips'],o['handL']*50,o['handR']*50,o['hips'][:,2:]*2,o['turn'],o['chest']],1);F=F
  return min(((np.abs(F[a]-F[a+n]).mean()+np.abs(F[min(len(F)-1,a+3)]-F[min(len(F)-1,a+n+3)]).mean()*.5,a,a+n) for n in range(68,98) for a in range(0,len(F)-n)),key=lambda t:t[0])[1:]
RUN=.68;SPEED=330
def gain(x,k,mid=None): m=x.mean(0) if mid is None else mid;return m+(x-m)*k
def mirror(x):
  o={}
  for k,v in x.items():
    if k=='dt': o[k]=v;continue
    n=k[:-1]+{'L':'R','R':'L'}[k[-1]] if k[-1] in 'LR' else k;v=v.copy()
    if k in('turn','chest','head'): v[:,1:]*=-1
    elif k.startswith('sole'): pass
    else: v[:,0]*=-1
    o[n]=v
  return o
def run():
  o=words(TAKES+'/104_37.bvh',B);a,b=best(o);x,far,T=cycle('104_37',a,b);s=SPEED*RUN/far;print('run stride',round(far),'scaled',round(s,2))
  for k in('ankleL','ankleR'): x[k][:,1]=x[k][:,1]*s+2;x[k][:,2]=np.maximum(0,x[k][:,2])*1.12
  for k in('ankleL','ankleR'): x[k][:,0]*=1.15
  x['hips'][:,2]=gain(x['hips'][:,2],1.55)-3;x['hips'][:,:2]*=.8
  x['chest']=gain(x['chest'],np.array([1.2,1.3,1.3]))+[1,0,0];x['turn']=gain(x['turn'],np.array([1.2,1.5,1.5]))+[7,0,0]
  x['head']=gain(x['head'],.45)+[-12,0,0]
  for S,g in(('L',1),('R',-1)): h=x['hand'+S];h[:,1]=gain(h[:,1],1.3)-.02;h[:,0]+=g*.1;h[:,2]+=.04
  # the lowest left foot landing is the start of the clip
  land=int(np.argmax(x['ankleL'][:,1]-x['hips'][:,1]));n=len(x['hips'])-1;x={k:np.concatenate([v[land:n],v[:land+1]]) for k,v in x.items()};return x
def cutout(o,a,b): return {k:v[a:b+1].copy() for k,v in o.items() if k!='dt'}
def feel(x,i): # where the legs are, to find the matching moment in the run
  return np.concatenate([x['ankleL'][i]-x['hips'][i],x['ankleR'][i]-x['hips'][i]])
def match(R,x,i):
  c=feel(x,i);d=[np.linalg.norm(feel(R,j)-c) for j in range(len(R['hips'])-1)];j=int(np.argmin(d));return j,d[j]
def warp(x,T,W,still=None,tail=0):
  """W: [(second in the clip, place 0..1 in the recording)], and at the end over into the standing pose"""
  n=len(x['hips'])-1;ts,us=zip(*W)
  def at(t):
    u=np.interp(t,ts,us)*n;i=min(n-1,int(u));f=u-i;q=dict(BASE,free=1);p={k:v[i]*(1-f)+v[i+1]*f for k,v in x.items()}
    for k in('hips','turn','chest','head','handL','handR','elbowL','elbowR','kneeL','kneeR'): q[k]=p[k].tolist()
    for s,sg in(('L',1),('R',-1)): q['foot'+s]=foot(B,p['ankle'+s],p['sole'+s],sg)
    return q
  return at
def starts(R):
  o=words(TAKES+'/104_54.bvh',B);x=cutout(o,88,196);n=len(x['hips']);u=np.linspace(0,1,n)[:,None]
  h=x['hips'][:,:2].copy()
  for k in('ankleL','ankleR'): x[k][:,:2]-=h
  x['hips'][:,:2]=np.array([0,-9])*np.sin(np.pi*np.minimum(1,u*1.1))**1
  for k in('ankleL','ankleR'): x[k][:,:2]+=x['hips'][:,:2];x[k][:,1]*=.86;x[k][:,2]=np.maximum(0,x[k][:,2]);x[k][:,0]*=1.15
  low=np.sin(np.pi*np.clip(u[:,0]*1.12,0,1));x['hips'][:,2]+=-7*low-1*u[:,0];x['turn'][:,0]+=17*low-4*u[:,0];x['head'][:,0]+=-14*low-10;x['head'][:,1:]*=.4
  for S,g in(('L',1),('R',-1)): h=x['hand'+S];h[:,1]*=1+.35*low;h[:,0]+=g*.1
  return x
def stops():
  o=words(TAKES+'/127_05.bvh',B);x=cutout(o,58,190);n=len(x['hips']);u=np.linspace(0,1,n)[:,None]
  h=x['hips'][:,:2].copy()
  for k in('ankleL','ankleR'): x[k][:,:2]-=h
  slide=np.sin(np.pi*np.clip(u[:,0]*1.15,0,1));x['hips'][:,:2]=np.stack([0*u[:,0],6*(1-u[:,0])-8*slide],1)
  for k in('ankleL','ankleR'): x[k][:,:2]+=x['hips'][:,:2];x[k][:,2]=np.maximum(0,x[k][:,2])
  x['hips'][:,2]-=8*slide-6;x['turn'][:,0]-=12*slide+4;x['head'][:,0]-=6;x['head'][:,1:]*=.5
  for S,g in(('L',1),('R',-1)): h=x['hand'+S];h[:]=gain(h,.6);h[:,0]+=g*(.06+.1*slide);h[:,2]-=.12*slide
  return x
def go():
  R_=run();C={'run':B.bake(at_of(R_,RUN),RUN)};info={}
  x=starts(R_);T=.46;j,d=match(R_,x,-1);C['runstart']=B.bake(warp(x,T,[(0,0),(.1,.34),(T,1)]),T);N=len(R_['hips'])-1;info['start']={'to':round(j/N*RUN,3)};print('start->run',j/N,'gap',round(d))
  y=stops();T=.5;W=[(0,0),(.16,.34),(.34,.72),(T,1)]
  j,_=match(R_,y,0);info['runstop']=round(j/N*RUN,3);info['runstop2']=round((j/N*RUN+RUN/2)%RUN,3)   # the second is the first with left and right swapped, so it fits half a round later
  for name,z in(('runstop',y),('runstop2',mirror(y))): C[name]=B.bake(warp(z,T,W),T)
  import eon_shots as shots
  for n,k in shots.ALL.items(): C[n]=B.bake(poses(k),k[-1]['t'])
  return C,info
if __name__=='__main__':
  C,i=go();g.put(C);g.save(OUT+'.glb');d=json.load(open(OUT+'.json'))
  d['clips']=sorted(set(d['clips'])|set(C));d['gait']={'start':i['start']['to'],'stop':[[k,i[k]] for k in('runstop','runstop2')]};open(OUT+'.json','w').write(json.dumps(d,indent=1));print(d['gait'])
