"""Suggests PLAN lines for loop.py: python3 plan.py <name> [bpm]. With a bpm it only jumps by 2 bar steps, without it any length goes.
Prints how alike both sides of each jump are (1 is the same), and the total length"""
import sys;from loop import *
n=sys.argv[1];bpm=float(sys.argv[2]) if len(sys.argv)>2 else 0
x=load(here+'/raw/'+n+'.mp3');f=feats(x);lv=np.array([db(x[i*SR//2:(i+1)*SR//2]) for i in range(int(len(x)/SR*2))]);md=np.median(lv)
ok=np.where(lv>md-(6 if bpm else 5))[0]/2;lo=max(1.3 if bpm else 3.2,ok[0]);hi=min(len(x)/SR-.8,ok[-1]+.5);W2=250 if bpm else 200
print(n,'length %.1f'%(len(x)/SR),'levels',*[round(float(v)) for v in lv[::4]],'| tempo %.2f'%tempo(f),'| using %.1f to %.1f'%(lo,hi))
S=[];Ls=[round(b*24000/bpm) for b in range(4,48,2)] if bpm else range(800,5800,20)
for l in Ls:
    if l>(hi-lo)*100-100:continue
    d=(f[:-l]*f[l:]).sum(1);p=(f[:-l]**2).sum(1);q=(f[l:]**2).sum(1);c=[np.r_[0,np.cumsum(v)] for v in(d,p,q)]
    a=np.arange(max(W2,int(lo*100)),min(len(f)-l-W2//2,int(hi*100)-l))
    if not len(a):continue
    g=lambda i:np.minimum(i,len(c[0])-1);s=[v[g(a+W2)]-v[a-W2] for v in c];r=s[0]/np.sqrt(s[1]*s[2]);st=int(48000/bpm) if bpm else 400
    for k in range(0,len(r),st):j=k+int(np.argmax(r[k:k+st]));S.append((float(r[j]),a[j]/100,(a[j]+l)/100))
P=[];G=.002
for s1 in S:
    P.append((s1[0]+G*(s1[2]-s1[1]),s1[2]-s1[1],s1,None))
    for s2 in S:
        if s1[1]<s2[1] and s2[1]+8<s1[2]<s2[2]-6:t=s1[2]-s1[1]+s2[2]-s2[1];P.append((min(s1[0],s2[0])+G*t,t,s1,s2))
P.sort(key=lambda p:-p[0]);seen=[]
for p in P:
    if any(abs(p[1]-t)<4 for t in seen):continue
    seen.append(p[1]);a,m=p[2],p[3];pl=[(a[1],m[2]),(m[1],a[2])] if m else [(a[1],a[2])]
    print('  %.1f s, match %.2f %s'%(p[1],a[0],'%.2f'%m[0] if m else ''),[(round(float(u),2),round(float(v),2)) for u,v in pl])
    if len(seen)==4:break
