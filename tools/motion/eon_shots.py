"""Eon's basic attacks and Q. Upright and quick for attacks, the whole body for Q. Shots leave where the rules say: .30, .30, .25"""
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
# Q: winds up away from it, a long step into the shot, the whole body goes after the bolt and the back leg comes off the street
q=[{"t":0,"bow":0,"roll":12,**ST},
 K(.08,'out',hips=[-6,-20,-20],turn=[4,-8,-64],chest=[4,8,-40],head=[4,0,4],handL=[-8,14,112],handR=[-20,4,112],elbowL=[1,0,.3],elbowR=[-1,-.3,.5],footL=[10,10,30,2,-24],footR=[-15,-28,0,40,0],gripL=1,gripR=.9,bow=.7,draw=.5),
 K(.165,'out',hips=[0,4,-24],turn=[3,0,-66],chest=[-6,0,-28],head=[2,0,0],handL=[4,70,122],handR=[-20,-10,122],elbowR=[-1,-.8,.6],footL=[10,48,0,0,0],footR=[-17,-40,0,60,30],bow=1.15,bolt=1.1,draw=1),
 K(.24,'soft',hips=[0,2,-29],turn=[2,0,-72],chest=[-11,0,-34],handL=[4,72,123],handR=[-26,-24,123],bolt=1.25),
 K(.252,'line',draw=0,bolt=0),
 K(.305,'snap',hips=[3,30,-12],turn=[18,0,-100],chest=[-8,0,-56],head=[-6,0,0],handL=[7,92,138],handR=[-50,-58,158],elbowR=[-.5,-1,.2],gripR=0,footR=[-20,-52,34,76,80],aim=18),
 K(.42,'out',hips=[2,27,-19],turn=[14,0,-88],chest=[2,0,-46],handL=[10,82,116],handR=[-58,-44,104],footR=[-18,-40,14,60,56],bow=.95,aim=0),
 K(.6,'soft',hips=[-1,12,-10],turn=[6,-1,-44],chest=[4,2,-18],head=[0,0,0],handL=[20,44,92],handR=[-38,0,88],footL=[12,32,0,8,0],footR=[-13,-10,5,24,18],bow=.4,gripL=.5),
 K(.86,'soft',bow=0,**ST)]
ALL={'attack':attack,'attack2':attack2,'q':q}
