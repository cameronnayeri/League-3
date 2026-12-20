"""Draws the five small ability pictures for Smokey into public/icons.js. Needs pillow."""
from PIL import Image,ImageDraw,ImageFilter
import math,io,os,base64,re
S=256
def new(bg): return Image.new('RGB',(S,S),bg)
def flame(d,x,y,s,cols=('#e8411c','#ff8a24','#ffe27a')):
    for k,c in zip((1,.68,.38),cols):
        w,h=s*.5*k,s*1.15*k
        pts=[(x-w*.75,y),(x-w,y-h*.32),(x-w*.55,y-h*.62),(x-w*.35,y-h*.48),(x+w*.1,y-h),(x+w*.5,y-h*.55),(x+w*.95,y-h*.36),(x+w*.7,y)];d.polygon(pts,fill=c)
out={}
i=new('#2a1c2e');d=ImageDraw.Draw(i);flame(d,128,232,190);out['passive']=i
i=new('#39406e');d=ImageDraw.Draw(i)
c=Image.new('RGBA',(S*2,S*2),(0,0,0,0));e=ImageDraw.Draw(c);e.rectangle((120,232,210,280),fill='#cd8a48');e.rectangle((210,232,218,280),fill='#d6aa4a');e.rectangle((218,232,352,280),fill='#f3f0e8');e.rectangle((352,232,366,280),fill='#ff7a1e');e.rectangle((366,232,392,280),fill='#96928e')
c=c.rotate(28,center=(S,S)).crop((128,128,384,384));
for k in range(5): d.line((20+k*8,200+k*12-20,96+k*16,160+k*12-20),fill='#7d86c4',width=5)
i.paste(c,(0,0),c);flame(ImageDraw.Draw(i),226,84,56);out['q']=i
i=new('#4a4560');d=ImageDraw.Draw(i);d.ellipse((24,186,236,250),fill='#120d1a');d.ellipse((60,204,130,226),fill='#5a4c7c');d.polygon([(70,70),(150,70),(196,104),(196,212),(70,212),(58,200),(58,84)],fill='#b82c22');d.line((84,104,170,196),fill='#8e201a',width=16);d.line((170,104,84,196),fill='#8e201a',width=16)
for k in (0,1): d.rectangle((84,40+k*14,140,48+k*14),fill='#8e201a')
d.rectangle((84,40,92,72),fill='#8e201a');d.rectangle((132,40,140,72),fill='#8e201a');d.polygon([(160,60),(200,84),(188,106),(148,80)],fill='#303230');out['w']=i
i=new('#59668c');d=ImageDraw.Draw(i)
for x,y,r,c in ((60,190,58,'#a98d6c'),(120,204,52,'#cdb491'),(40,130,40,'#cdb491'),(104,146,46,'#e0caa8'),(170,216,34,'#a98d6c')): d.regular_polygon((x,y,r),7,rotation=x,fill=c)
d.polygon([(150,120),(206,120),(206,88),(250,140),(206,192),(206,160),(150,160)],fill='#ffffff');out['e']=i
i=new('#18111f');d=ImageDraw.Draw(i);P=[]
for k in range(240):
    a=k/240*math.tau*2.1;r=10+k/240*112;P.append((128+math.cos(a)*r,128+math.sin(a)*r))
d.line(P,fill='#ff6a1f',width=30,joint='curve');d.line(P,fill='#ffc23a',width=12,joint='curve')
for k in (40,100,150,190,225): flame(d,P[k][0],P[k][1]+16,62)
out['r']=i
f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','public','icons.js');s=open(f).read()
row=[]
for k in ('passive','q','w','e','r'):
    im=out[k].resize((32,32),Image.BOX);b=io.BytesIO();im.save(b,'JPEG',quality=82);row.append('"smokey.%s": "data:image/jpeg;base64,%s"'%(k,base64.b64encode(b.getvalue()).decode()))
s=re.sub(r',?\n"smokey\.[a-z]+": "[^"]*"','',s);i0=s.rindex('\n};');s=s[:i0]+',\n'+',\n'.join(row)+s[i0:]
s=s.replace("MIT License. */","MIT License. Smokey's are drawn by people/Cameron/smokey/icons.py. */") if 'icons.py' not in s else s
open(f,'w').write(s)
