"""Narrow hollows of the terrain painted blue on the photo: creeks and ditches."""
import sys; from pathlib import Path; BASE = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(BASE))
import sys; from campo import utm; from holes import *; import numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw,ImageFont
m=np.load(COURSE / "relief.npz"); Z,b=m["cm"]/100.,m["box"]
o=np.array(utm(*ll((0,0)))); ax=(np.array(utm(*ll((1000,0))))-o)/1000; ay=(np.array(utm(*ll((0,1000))))-o)/1000
yy,xx=np.mgrid[0:2719,0:2489]; E=o[0]+xx*ax[0]+yy*ay[0]; N=o[1]+xx*ax[1]+yy*ay[1]
z=nd.map_coordinates(Z,[b[3]-N-.5,E-b[0]-.5],order=1,mode="nearest"); s=nd.gaussian_filter(z,1.2)
chan=nd.grey_closing(s,size=(17,17))-s   # depth of narrow hollows
ph=np.asarray(Image.open(str(COURSE / "photo.png")).convert("L")).astype(float)
a=np.clip((chan-.25)/1.2,0,1)[...,None]; g=np.repeat((ph*1.1+40).clip(0,255)[...,None],3,2); out=(g*(1-a)+np.array([0,60,255])*a).astype("uint8")
im=Image.fromarray(out); d=ImageDraw.Draw(im); f=ImageFont.truetype("arialbd.ttf",26)
for h in range(1,19): l=line(h,T[h][0]); d.line(l,fill="orange",width=2); d.text(l[0],str(h),fill="yellow",font=f,stroke_width=3,stroke_fill="black")
im.save("chan.png"); im.crop((600,1250,1650,2300)).save("ch1.png"); im.crop((150,2000,950,2650)).save("ch2.png"); im.crop((950,350,2400,1600)).save("ch3.png")
