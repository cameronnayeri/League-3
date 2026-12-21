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
Image.fromarray(T).save(os.path.join(WORK,'monkey_color.png')); print('painted')
