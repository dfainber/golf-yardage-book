"""Sand found by colour, numbered on the photo. Writes all.png and sand.json; copy the `rep` points of the real bunkers into trace.json."""
import sys; from pathlib import Path; BASE = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(BASE))
import sys,json,numpy as np,contourpy
from holes import *
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
im=Image.open(str(COURSE / "photo.png")).convert("RGB"); A=np.asarray(im).astype(float)
r,g,b=(nd.gaussian_filter(A[...,i],.55) for i in range(3)); X,Y=np.meshgrid(np.arange(A.shape[1])+.5,np.arange(A.shape[0])+.5)
c=contourpy.contour_generator(X,Y,np.minimum(np.minimum(r-1.02*g,12)*2+150,r),fill_type="OuterOffset").filled(158,1e4)
play=unary_union([LineString(line(h)) for h in range(1,19)]); out=[]
for p,o in zip(*c):
    q=[p[i:j] for i,j in zip(o,o[1:])]; P=Polygon(q[0],[k for k in q[1:] if Polygon(k).area>18]).buffer(0)
    if P.area<45 or P.geom_type!="Polygon" or P.distance(play)>110: continue
    w=2*P.area/P.length; out.append((P,w))
print(len(out))
im2=im.point(lambda v:min(255,int(v*1.3))); d=ImageDraw.Draw(im2); f=ImageFont.truetype("arialbd.ttf",24)
keep=[]
for i,(P,w) in enumerate(out):
    ok=w>4.2; d.line(list(P.exterior.coords),fill="red" if ok else "cyan",width=2); cx,cy=P.centroid.coords[0]; d.text((cx+9,cy-12),str(i),fill="yellow" if ok else "cyan",font=f,stroke_width=2,stroke_fill="black"); keep.append(dict(i=i,at=[round(cx,1),round(cy,1)],area=round(P.area),w=round(w,1),rep=[round(v,1) for v in P.representative_point().coords[0]]))
for h in range(1,19):
    l=line(h); d.line(l,fill="#4af",width=2); d.text(l[0],f"T{h}",fill="white",font=f,stroke_width=3,stroke_fill="blue"); d.text(l[-1],f"G{h}",fill="white",font=f,stroke_width=3,stroke_fill="green")
json.dump(keep,open("sand.json","w")); im2.save("all.png")
w,h=im2.width//2,im2.height//2
for n,(x,y) in enumerate([(0,0),(1,0),(0,1),(1,1)]): im2.crop((max(0,x*w-60),max(0,y*h-60),min(im2.width,x*w+w+60),min(im2.height,y*h+h+60))).save(f"q{n}.png")   # quarters, with some overlap
