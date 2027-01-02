"""Eon's basic attacks and Q. Upright and quick for attacks, the whole body for Q. Shots leave where the rules say: .30, .30, .25"""
import numpy as np
ST={"hips":[-3,0,-1],"turn":[0,-3,-8],"chest":[-3,4,-2],"head":[2,-4,6],"handL":[25,3,84],"handR":[-23,8,86],"elbowL":[1,-1,0],"elbowR":[-1,-1,0],"footL":[13,7,0,14,0],"footR":[-10,-5,0,12,0],"gripL":.2,"gripR":.2}
K=lambda t,e='soft',**k:{"t":t,"ease":e,**k}
attack=[{"t":0,"bow":0,"roll":20,**ST},
 K(.07,'out',hips=[-5,-9,-9],turn=[6,-4,-26],chest=[14,3,-22],head=[4,0,2],handL=[8,22,98],handR=[-8,18,98],elbowL=[1,-.3,.2],elbowR=[-1,-.4,.5],footL=[11,10,12,8,-14],footR=[-12,-14,0,26,0],gripL=1,gripR=.9,bow=.5,draw=.5),
 K(.17,'out',hips=[0,2,-11],turn=[-2,0,-48],chest=[-5,0,-24],head=[0,0,0],handL=[5,58,130],handR=[-12,2,128],elbowR=[-1,-.6,.5],footL=[10,28,0,4,0],footR=[-15,-19,0,42,14],bow=.85,bolt=.75,draw=1),
 K(.29,'soft',hips=[0,-2,-14],turn=[-4,0,-54],chest=[-10,0,-32],handL=[5,60,132],handR=[-20,-19,131],bolt=.9),
 K(.302,'line',draw=0,bolt=0),
 K(.345,'snap',hips=[1,-9,-3],turn=[-9,0,-66],chest=[-17,0,-46],head=[-9,0,0],handL=[9,52,150],handR=[-44,-46,150],elbowR=[-.6,-1,0],gripR=0,footL=[10,26,3,4,-20],footR=[-15,-21,0,48,10],aim=26,bow=.95),
 K(.45,'out',hips=[0,-5,-10],turn=[0,0,-56],chest=[-4,0,-30],head=[0,0,0],handL=[9,54,124],handR=[-48,-26,112],footL=[11,22,0,8,0],bow=.75,aim=2),
 K(.62,'soft',hips=[-2,-2,-6],turn=[2,-2,-28],chest=[2,2,-12],handL=[22,26,92],handR=[-32,2,88],footL=[12,14,0,12,0],footR=[-12,-12,0,22,6],bow=.3,gripL=.5),
 K(.8,'soft',bow=0,**ST)]
# the second one sweeps up from his hip with the bow lying flat, so two in a row never look the same
attack2=[{"t":0,"bow":0,"roll":80,**ST},
 K(.07,'out',hips=[2,-6,-12],turn=[8,4,10],chest=[16,-4,16],head=[2,0,-4],handL=[26,-4,80],handR=[8,14,84],elbowL=[1,-.2,-.5],elbowR=[-1,-.5,.3],footL=[13,2,0,18,0],footR=[-13,4,12,8,-12],gripL=1,gripR=.9,bow=.5,draw=.4),
 K(.17,'out',hips=[0,4,-10],turn=[0,0,-34],chest=[-3,-3,-26],head=[0,0,0],handL=[2,60,120],handR=[-14,4,118],elbowR=[-1,.1,.2],footL=[13,2,0,16,0],footR=[-12,24,0,10,0],bow=.85,bolt=.75,draw=1),
 K(.29,'soft',hips=[0,0,-13],turn=[-2,0,-42],chest=[-7,-3,-34],handL=[2,62,121],handR=[-22,-17,120],bolt=.9),
 K(.302,'line',draw=0,bolt=0),
 K(.345,'snap',hips=[0,-8,-2],turn=[-8,0,-52],chest=[-16,-4,-48],head=[-8,0,0],handL=[12,54,136],handR=[-52,-34,134],elbowR=[-1,-.3,0],gripR=0,footR=[-12,22,4,10,-22],footL=[13,-2,0,24,16],aim=16,bow=.95),
 K(.45,'out',hips=[0,-4,-9],turn=[0,0,-40],chest=[-3,0,-28],head=[0,0,0],handL=[14,52,112],handR=[-50,-12,104],footR=[-12,20,0,10,0],bow=.75,aim=0),
 K(.62,'soft',hips=[-2,-1,-5],turn=[1,-2,-20],chest=[1,2,-10],handL=[24,24,90],handR=[-30,8,86],footL=[13,4,0,14,0],footR=[-11,7,2,12,0],bow=.3,gripL=.5),
 K(.8,'soft',bow=0,**ST)]
# Q: a small coil, then the shot throws him: in two pictures he goes from crouched to one long line leaning away from it, skids on his front heel,
# and holds that line before he stands up. The hold is what makes it read from above
q=[{"t":0,"bow":0,"roll":12,**ST},
 K(.07,'out',hips=[-4,-6,-20],turn=[10,0,-40],chest=[16,4,-30],head=[8,0,0],handL=[6,26,104],handR=[-8,18,102],elbowL=[1,-.2,.3],elbowR=[-1,-.3,.5],footL=[10,22,6,4,-18],footR=[-14,-20,0,30,10],gripL=1,gripR=.9,bow=.7,draw=.4),
 K(.17,'out',hips=[0,8,-27],turn=[8,6,-66],chest=[6,4,-28],head=[2,0,0],handL=[4,76,114],handR=[-16,4,114],elbowR=[-1,-.6,.7],footL=[10,38,0,0,0],footR=[-16,-26,0,50,24],bow=1.15,bolt=1.1,draw=1),
 K(.24,'soft',hips=[0,11,-31],turn=[8,9,-72],chest=[4,4,-32],handL=[4,78,112],handR=[-22,-10,112],bolt=1.25),
 K(.252,'line',draw=0,bolt=0),
 K(.3,'snap',hips=[0,-24,-25],turn=[0,-30,-92],chest=[-6,-16,-20],head=[-8,0,-10],handL=[10,48,150],handR=[-34,-88,140],elbowL=[1,-.3,.3],elbowR=[-.6,-.4,1],gripR=0,footL=[9,44,2,0,-26],footR=[-16,-48,0,70,6],aim=24,bow=1.05),
 K(.48,'out',hips=[0,-30,-28],turn=[0,-33,-96],chest=[-4,-18,-22],handL=[12,40,146],handR=[-38,-94,128],footL=[9,37,0,0,-20],footR=[-16,-54,0,72,4],bow=.95,aim=14),
 K(.66,'soft',hips=[-2,-12,-11],turn=[3,-8,-44],chest=[3,-4,-16],head=[0,0,0],handL=[22,20,96],handR=[-36,-20,94],footL=[12,20,0,8,0],footR=[-13,-24,0,36,8],bow=.4,gripL=.5,aim=0),
 K(.92,'soft',bow=0,**ST)]
# W: nothing else he does leaves the street. He drops, whips once round on the way up with the bow folded in, opens up at the top, shoots, and lands low
def spun(d,**k):
  """turns a whole pose on the spot by d degrees (to his left)"""
  c,s=np.cos(np.radians(d)),np.sin(np.radians(d));o=dict(k)
  for n,v in k.items():
    if n in('hips','handL','handR','elbowL','elbowR'): o[n]=[v[0]*c+v[1]*s,-v[0]*s+v[1]*c,v[2]]
    elif n in('footL','footR'): o[n]=[v[0]*c+v[1]*s,-v[0]*s+v[1]*c,v[2],v[3]+(d if n=='footL' else -d),v[4]]
    elif n in('turn','head'): o[n]=[v[0],v[1],v[2]+d]
  return o
TUCK=lambda up:dict(hips=[0,0,up],turn=[10,0,0],chest=[20,0,-16],head=[6,0,0],handL=[14,20,104+up],handR=[-8,20,100+up],elbowL=[1,-.4,-.2],elbowR=[-1,-.4,-.2],footL=[9,8,max(0,up+14),10,20],footR=[-9,-12,max(0,up+20),14,46])
w=[{"t":0,"bow":0,"roll":0,**ST},
 K(.055,'out',**spun(40,hips=[0,0,-26],turn=[18,0,0],chest=[16,0,20],head=[6,0,-10],handL=[26,-14,76],handR=[-4,22,80],elbowL=[1,-.5,-.5],elbowR=[-1,-.4,.2],footL=[13,8,0,10,0],footR=[-13,-10,0,16,20]),gripL=1,gripR=.9),
 *[K(.055+.125*i/4,'line',**spun(40-95*i,**TUCK(-26+[0,26,46,58,64][i]))) for i in(1,2,3)],
 K(.18,'out',**{**spun(-340,**TUCK(38))},bow=.6,draw=.5),
 K(.235,'out',hips=[0,2,42],turn=[6,0,-412],chest=[-4,0,-30],head=[14,0,-360],handL=[4,62,158],handR=[-18,-14,166],elbowL=[1,-.2,.4],elbowR=[-1,-.4,.8],footL=[13,26,50,0,-8],footR=[-15,-30,70,30,60],bow=1.15,bolt=1.2,draw=1,aim=-10,roll=0),
 K(.252,'line',draw=0,bolt=0),
 K(.3,'snap',hips=[0,-10,48],turn=[-16,-14,-440],chest=[-16,-6,-40],head=[6,0,-360],handL=[8,50,176],handR=[-50,-58,190],elbowR=[-.6,-.6,1],gripR=0,footL=[14,40,58,0,-20],footR=[-18,-22,74,40,66],aim=10),
 K(.43,'in',hips=[0,-16,6],turn=[6,-8,-424],chest=[0,-4,-30],head=[0,0,-360],handL=[22,40,124],handR=[-52,-42,128],footL=[13,18,0,4,0],footR=[-16,-32,2,40,30],bow=.8,aim=0),
 K(.5,'out',hips=[0,-14,-34],turn=[26,-6,-418],chest=[14,-2,-24],head=[-6,0,-360],handL=[34,30,78],handR=[-50,-34,86],footL=[14,20,0,6,0],footR=[-17,-34,0,48,34],bow=.5),
 K(.64,'soft',hips=[0,-12,-28],turn=[20,-4,-406],chest=[10,0,-18],handL=[32,24,76],handR=[-44,-26,82],bow=.2,gripL=.5),
 K(.92,'soft',**{**ST,'turn':[0,-3,-368],'head':[2,-4,-354]},bow=0)]
ALL={'attack':attack,'attack2':attack2,'q':q,'w':w}
