import numpy as np
from scipy.spatial.transform import Rotation as R
def read(p):
  names,par,off,ch=[],[],[],[];st=[];cur=None;L=open(p).read().split('\n');i=0
  while True:
    w=L[i].split();i+=1
    if not w: continue
    if w[0] in('ROOT','JOINT'): names.append(w[1]);par.append(st[-1] if st else -1);ch.append([]);off.append(None);cur=len(names)-1
    elif w[0]=='End': cur=-2
    elif w[0]=='{': st.append(cur)
    elif w[0]=='}': st.pop()
    elif w[0]=='OFFSET' and cur>=0: off[cur]=[float(x) for x in w[1:]]
    elif w[0]=='CHANNELS': ch[cur]=w[2:]
    elif w[0]=='MOTION': break
  n=int(L[i].split()[1]);dt=float(L[i+1].split()[-1]);M=np.array([[float(x) for x in l.split()] for l in L[i+2:i+2+n]])
  T=len(M);P=np.zeros((T,len(names),3));Q=[None]*len(names);k=0
  for j in range(len(names)):
    c=ch[j];loc=np.array(off[j])[None].repeat(T,0)
    if len(c)==6: loc=loc*0+M[:,k:k+3];k+=3;c=c[3:]
    r=R.from_euler(''.join(x[0] for x in c).upper(),M[:,k:k+3],degrees=True);k+=3
    if par[j]<0: P[:,j]=loc;Q[j]=r
    else: P[:,j]=P[:,par[j]]+Q[par[j]].apply(loc);Q[j]=Q[par[j]]*r
  rest=np.zeros((len(names),3))
  for j in range(len(names)): rest[j]=(rest[par[j]] if par[j]>=0 else 0)+(np.array(off[j]) if par[j]>=0 else 0)
  return names,P,Q,rest,dt
