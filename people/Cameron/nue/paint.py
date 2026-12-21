"""Step 1 of 3: paints the face off the tail tip in the Tripo texture. Writes people/Cameron/art/nue/work/monkey_color.png."""
import os, glob, numpy as np, cv2, scipy.ndimage as nd
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','art','nue'); WORK=os.path.join(ART,'work'); os.makedirs(WORK,exist_ok=True)
src=glob.glob(os.path.join(ART,'*.fbm','*base_color.png'))[0]
T=np.asarray(Image.open(src).convert('RGB')).copy()
x0,y0,x1,y1=800,125,920,265     # the face piece of the texture
C=T[y0:y1,x0:x1].astype(int); lum=C.mean(2)
box=np.zeros(lum.shape,bool); box[130-y0:252-y0,812-x0:906-x0]=True
face=(lum>140)&box
lab,n=nd.label(face); isl=lab==lab[185-y0,850-x0]
isl=nd.binary_closing(isl,iterations=2); isl=nd.binary_fill_holes(isl)
mark=isl&((lum>200)|(lum<130))      # white eyes and swirls, dark lines
mark=nd.binary_dilation(mark,iterations=2)&isl
med=np.array([220,210,164]); work=C.copy().astype(np.uint8); work[~isl]=med
out=cv2.inpaint(work,(mark*255).astype(np.uint8),5,cv2.INPAINT_TELEA)
R=C.copy(); R[mark]=out[mark]; T[y0:y1,x0:x1]=R
# two flat patches in empty corners of the texture, for the new tail and spikes: cream fur, and light pink for the glowing spike tips
import json
PATCH={'cream':[66,5,98,37],'pink':[188,5,220,37],'heat':[590,3,606,39]}   # x0, y0, x1, y1 in pixels
x0,y0,x1,y1=PATCH['cream']
for y in range(y0,y1):
  for x in range(x0,x1): k=(y-y0)/(y1-y0); T[y,x]=np.array([228,218,172])*(1-k)+np.array([206,194,148])*k   # lighter at the top
x0,y0,x1,y1=PATCH['pink']
for y in range(y0,y1):
  for x in range(x0,x1): k=(y-y0)/(y1-y0); T[y,x]=np.array([255,236,242])*(1-k)+np.array([255,176,200])*k   # near white at the very tip, pink lower down
# the spikes' heat: from the fur color at the bottom, through dark red and light pink, to white at the very top
x0,y0,x1,y1=PATCH['heat']; STOPS=[(0,(220,210,165)),(.42,(220,210,165)),(.6,(150,32,44)),(.78,(255,165,188)),(.93,(255,246,248)),(1,(255,255,255))]
for y in range(y0,y1):
  t=1-(y-y0+.5)/(y1-y0)
  for (a,ca),(b,cb) in zip(STOPS,STOPS[1:]):
    if a<=t<=b: k=(t-a)/(b-a); T[y,x0:x1]=np.array(ca)*(1-k)+np.array(cb)*k; break
json.dump(PATCH,open(os.path.join(WORK,'patches.json'),'w'))
Image.fromarray(T).save(os.path.join(WORK,'monkey_color.png')); print('painted')
