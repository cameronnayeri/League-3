"""Finds the best seamless loop in each raw/*.mp3 and writes board/<name>.mp3 and wav/<name>.wav.
The loop runs from a to b, where the music around b sounds like the music around a. The last
moments before b fade into the moments before a, so the jump back lands exactly on x[a]."""
import numpy as np,subprocess,sys,os,json,glob
SR=48000;HOP=480;N=4096;W=250   # 10 ms frames, compares 2.5 s to each side
here=os.path.dirname(os.path.abspath(__file__))
def load(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,'<f4').reshape(-1,2).astype(float)
def bands():
    fr=np.fft.rfftfreq(N,1/SR);b=np.zeros((len(fr),84+12))
    for i in range(1,len(fr)):          # one band a semitone, C2 up, plus 12 wide ones for drums
        m=69+12*np.log2(fr[i]/440)-36
        if 0<=round(m)<84:b[i,int(round(m))]=1
        if fr[i]>4000:b[i,84+min(11,int((fr[i]-4000)/1000))]=1
    return b
B=bands()
def feats(x):
    m=x.mean(1);n=(len(m)-N)//HOP;w=np.hanning(N);o=[]
    for s in range(0,n,1000):
        i=np.arange(s,min(n,s+1000))[:,None]*HOP+np.arange(N)
        o.append(np.log1p(300*(abs(np.fft.rfft(m[i]*w))**2@B)))
    f=np.concatenate(o);f-=f.mean(0);return f
def tempo(f):
    o=np.maximum(np.diff(f,axis=0),0).sum(1);o-=o.mean();c=np.correlate(o,o,'full')[len(o)-1:]
    bpm=np.arange(60,130,.25);s=[sum(np.interp(k*6000/b,np.arange(len(c)),c) for k in(1,2,4,8,16)) for b in bpm];return bpm[int(np.argmax(s))]
def best(x,f,lo,hi,least):
    n=len(f);res=[]
    for L in range(int(least*100),n-2*W):
        d=(f[:n-L]*f[L:]).sum(1);p=(f[:n-L]**2).sum(1);q=(f[L:]**2).sum(1)
        c=[np.concatenate([[0],np.cumsum(v)]) for v in(d,p,q)]
        a0=np.arange(max(W,int(lo*100)),n-L-W)
        a0=a0[a0+L<min(n-W,int(hi*100))]
        if not len(a0):continue
        s=[v[a0+W]-v[a0-W] for v in c];r=s[0]/np.sqrt(s[1]*s[2]+1e-9);k=int(np.argmax(r));res.append((r[k]+.0004*L/100,r[k],a0[k],L))
    return sorted(res,reverse=True)
def cut(x,a,L,fade):
    # line the two spots up to the sample
    m=x.mean(1);a=a*HOP+N//2;b=a+L*HOP;k=int(.6*SR);r=960;p=m[a-k:a+k];sc=[]
    for d in range(-r,r+1,4):
        q=m[b+d-k:b+d+k];sc.append(((p*q).sum()/np.sqrt((p*p).sum()*(q*q).sum()),d))
    c,d=max(sc);sc=[]
    for e in range(d-4,d+5):
        q=m[b+e-k:b+e+k];sc.append(((p*q).sum()/np.sqrt((p*p).sum()*(q*q).sum()),e))
    c,d=max(sc);b+=d;n=int(fade*SR);t=np.linspace(0,1,n)[:,None];c0=max(0,min(1,c))
    u,v=np.cos(t*np.pi/2),np.sin(t*np.pi/2);g=1/np.sqrt(u*u+v*v+2*c0*u*v)
    y=x[a:b].copy();y[-n:]=(x[b-n:b]*u+x[a-n:a]*v)*g
    return y,c,a/SR,b/SR
def db(v):return 20*np.log10(np.sqrt((v**2).mean())+1e-9)
# What each loop plays, in seconds of the raw take: from, to, then on from the next one, and at the end back to the first.
# Each jump sits where the music matches best (found with best() and bar lengths at the take's own tempo)
PLAN={'citypop':([(18.26,108.31),(51.17,86.83)],.35),'rain':([(21.31,117.31)],1.2),'platform':([(12.50,109.71),(23.31,89.30)],.35),
 'bossa':([(7.25,56.81),(8.81,43.25)],.35),'drive':([(5.49,58.53),(16.79,47.23)],.35),'lofi':([(11.11,49.01),(11.12,36.37)],.35),'dub':([(5.16,52.02),(12.02,45.16)],.35),'house':([(6.33,58.56),(14.12,50.77)],.35),
 # the quiet ones have no beat, so long fades. air swells back in out of its own quiet end, piano starts again out of a silence
 'pads':([(5,53)],3),'air':([(5,57)],4.5),'piano':([(2.6,58.3)],1.5),'drone':([(17,56),(24,50)],5),'koto':([(10.78,46.81),(22.81,34.78)],2)}
QUIET={'pads','air','piano','drone','koto'};FRONT=6     # seconds of silence put before each take, so a fade can reach past its start
LUFS=-20;PAD=.25
def line(x,a,b):
    "Nudges b so that x around b sits exactly on x around a"
    m=x.mean(1);k=int(.6*SR);p=m[a-k:a+k];g=lambda d:(lambda q:(p*q).sum()/np.sqrt((p*p).sum()*(q*q).sum()))(m[b+d-k:b+d+k])
    c,d=max((g(d),d) for d in range(-960,961,4));c,d=max((g(e),e) for e in range(d-4,d+5));return b+d,c
def flux(y):
    m=y.mean(1);w=np.hanning(2048);n=(len(m)-2048)//480;s=abs(np.fft.rfft(m[np.arange(n)[:,None]*480+np.arange(2048)]*w));s=np.log1p(30*s);return np.maximum(np.diff(s,axis=0),0).sum(1)
def make(n):
    parts,fade=PLAN[n];x=np.concatenate([np.zeros((FRONT*SR,2)),load(here+'/raw/'+n+'.mp3')]);at=[int((a+FRONT)*SR)+N//2 for a,_ in parts];out=[];joins=[];t=0
    for i,(a,b) in enumerate(parts):
        to=at[(i+1)%len(parts)];e,c=line(x,to,int((b+FRONT)*SR)+N//2);y=x[at[i]:e].copy();k=int(fade*SR);r=np.linspace(0,np.pi/2,k)[:,None];u,v=np.cos(r),np.sin(r);h=max(0,min(1,c))
        y[-k:]=(x[e-k:e]*u+x[to-k:to]*v)/np.sqrt(1+2*h*u*v);out.append(y);t+=len(y)/SR;joins.append((round(t,3),round(float(c),2)))
    y=np.concatenate(out);return y,joins,fade
def ff(a,raw):return subprocess.run(['ffmpeg','-hide_banner','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-']+a,input=raw.astype('<f4').tobytes(),capture_output=True,check=True).stderr.decode()
if __name__=='__main__':
    os.makedirs(here+'/wav',exist_ok=True)
    for n in sys.argv[1:] or PLAN:
        y,joins,fade=make(n);L=float(ff(['-af','ebur128','-f','null','-'],y).split('I:')[-1].split('LUFS')[0])
        y*=10**((LUFS-4*(n in QUIET)-L)/20);pk=abs(y).max();ff(['-c:a','pcm_s16le',here+'/wav/'+n+'.wav'],y)
        k=int(PAD*SR);p=np.concatenate([y[-k:],y,y[:k]])      # extra music on both ends, so an mp3 player's own silence never lands in the loop
        ff(['-c:a','libmp3lame','-b:a','128k',here+'/board/'+n+'.mp3'],p)
        z=np.concatenate([y,y[:SR*4]]);f=flux(z);J=[]
        for t,c in joins:
            i=int(t*100);w=f[int(i-fade*100)-5:i+8].max();J.append('at %.2f s wave match %.2f, jolt in the top %.0f%% of moments'%(t,c,100*(f>w).mean()))
            q=int(t*SR);J.append('level before/after %.1f / %.1f dB'%(db(z[q-SR*2:q]),db(z[q:q+SR*2])))
        print(n,'%.4f s, was %.1f LUFS, peak %.2f'%(len(y)/SR,L,pk),*J,sep='\n   ')
