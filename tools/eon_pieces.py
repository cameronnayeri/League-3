# the new pieces of eon_finesse.py (run from there). x his left, y up, z forward, standing with his arms out
v3=lambda *p:np.array(p,float)
# hair: three rows of locks swept back, sides over the ears, one stray strand
for a,l,w in((-50,22,10),(-8,28,11.5),(36,24,10.5)):
  s,c=np.sin(np.radians(a)),np.cos(np.radians(a));lock((s*11,185-3*abs(s),-4-c*8),(s*.7,-.2,-c),l,w,drop=9)
for a,l,w in((-74,23,9.5),(-30,27,11.5),(14,29,12),(56,25,10.5)):
  s,c=np.sin(np.radians(a)),np.cos(np.radians(a));lock((s*20,172,-3-c*16),(s*.42,-.85,-c*.5),l,w,drop=1)
for a,l,w in((-50,18,8),(-4,21,9),(42,18,8)):
  s,c=np.sin(np.radians(a)),np.cos(np.radians(a));lock((s*18,159,-3-c*15),(s*.3,-1,-c*.25),l,w,drop=-3)
for g_ in(1,-1):
  lock((g_*20,170,1),(g_*.3,-1,.02),21,6,drop=-2);lock((g_*20,169,-7),(g_*.35,-1,-.1),20,6.5,drop=-2)
lock((4,188,-2),(.35,1,-.75),15,3.4,drop=9,thick=.7)
# collar: stands up behind the neck, open at the front
def arc(c,r,a0,a1,n,y): return [v3(c[0]+r*np.sin(a),y(a) if callable(y) else y,c[2]-r*np.cos(a)*.95) for a in np.linspace(np.radians(a0),np.radians(a1),n)]
cc=(.4,0,-3);tip=lambda a:150.5+2.5*np.cos(a)
IN=v3(.4,147,-3);lo_,mi,hi=arc(cc,12.5,-118,118,9,139),arc(cc,15.2,-122,122,9,lambda a:tip(a)-1.6),arc(cc,15.8,-123,123,9,tip)
tube([lo_,mi,hi],['jacket','pipe'],'chest',cap=False,closed=False,away=IN);tube([arc(cc,11.9,-118,118,9,139),arc(cc,14.6,-122,122,9,tip),hi],['deep','pipe'],'chest',cap=False,closed=False)
# shoulder guard on the bow arm: two leather plates with a gold edge
ax=unit(H['foreL']-H['armL']);o_=unit(v3(.75,.62,0)-ax*(v3(.75,.62,0)@ax));s_=np.cross(ax,o_)
plate=lambda t,r,w:[H['armL']+ax*t+(o_*np.cos(a)+s_*np.sin(a))*r for a in np.linspace(-w,w,6)]
tube([plate(1,7.4,1.15),plate(5,10.2,1.3),plate(13,11,1.3),plate(14.6,11.1,1.3)],['dark','leather','gold'],'armL',cap=False,closed=False,away=H['armL']+ax*6)
tube([plate(-7,4.5,1.2),plate(-3.5,9.6,1.35),plate(4.6,11.6,1.35),plate(6.3,11.7,1.35)],['leather','leather','gold'],'armL',cap=False,closed=False,away=H['armL']+ax*6)
def gem(c,o,up,r,b,col='star',rim='gold'):
  o=unit(v3(*o));u=unit(v3(*up)-o*(v3(*up)@o));s=np.cross(o,u);c=v3(*c)
  q=[c+u*r*1.35,c+s*r*.5+u*r*.35,c+s*r,c+s*r*.5-u*r*.35,c-u*r*1.35,c-s*r*.5-u*r*.35,c-s*r,c-s*r*.5+u*r*.35]
  for i in range(8): face_([q[i],q[(i+1)%8],c+o*r*.5],col if i%2 else rim,b)
gem(H['armL']+ax*1+o_*11.4,o_,ax*-1,3.6,'armL')
# bracer: a gold band and a star on the back of the bow hand's glove
fx=unit(H['handL']-H['foreL']);ring(H['foreL']+fx*(.6*np.linalg.norm(H['handL']-H['foreL'])),fx,8.4,8.8,2.2,'gold','foreL')
bo=unit(v3(.8,.6,0)-fx*(v3(.8,.6,0)@fx));gem(H['foreL']+fx*26+bo*7,bo,fx,3.4,'foreL')
# boots: two straps with a buckle
for S,g_ in(('L',1),('R',-1)):
  d=H['foot'+S]-H['shin'+S];ax2=unit(d);b='shin'+S
  for t,r in((.62,9.2),(.8,8.4)):
    c=H['shin'+S]+d*t+v3(0,0,-.6);ring(c,ax2,r,r+.3,2.6,'dark',b,n=8);block(c+v3(g_*1,0,0)+unit(v3(g_*.45,0,1))*(r+.2),v3(1,0,-.45*g_)*1.9,v3(0,1.9,0),unit(v3(g_*.45,0,1))*.8,'gold',b)
# short split tails of the jacket, over the hips
for g_ in(1,-1):
  a=[v3(g_*1.2,115,-12.5),v3(g_*12,115,-9.5)];m=[v3(g_*1.6,104,-15.5),v3(g_*14.5,104,-12)];e=[v3(g_*5,91,-18.5),v3(g_*14,95,-15)];e2=[v3(g_*5,89,-18.9),v3(g_*14.3,93,-15.4)]
  mix=[('hips',.6),('spine1',.4)];face_([a[0],a[1],m[1],m[0]],'jacket',[('spine1',1)]) if 0 else face_([a[0],a[1],m[1],m[0]],'jacket',mix);face_([m[0],m[1],e[1],e[0]],'jacket',mix);face_([e[0],e[1],e2[1],e2[0]],'pipe',mix)
# the buckle of his belt
block((.6,99.6,14.6),(2.9,0,0),(0,2.4,0),(0,.15,.9),'gold','hips');block((.6,99.6,15.5),(1.3,0,0),(0,1,0),(0,0,.3),'dark','hips')
