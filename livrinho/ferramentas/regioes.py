"""Enlarged regions with a pixel grid and the current tracing on top. Edit R for another course."""
import sys; from pathlib import Path; BASE = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(BASE))
import sys; from holes import *; import cv2, json, numpy as np
from types import SimpleNamespace
c=json.loads((COURSE/"trace.json").read_text("utf-8")); feat=SimpleNamespace(GR=c["greens"],FW=c["fairways"],WATER=c["water"],PATHS=c["paths"]+c["creeks"])
from PIL import Image,ImageDraw,ImageFont
im=cv2.imread(str(COURSE / "photo.png")); L=cv2.cvtColor(im,cv2.COLOR_BGR2LAB); L[...,0]=cv2.createCLAHE(2.2,(12,12)).apply(L[...,0]); im=Image.fromarray(cv2.cvtColor(cv2.cvtColor(L,cv2.COLOR_LAB2BGR),cv2.COLOR_BGR2RGB))
f=ImageFont.truetype("arial.ttf",17); fb=ImageFont.truetype("arialbd.ttf",24)
def reg(n,x0,y0,x1,y1,k=2):
    c=im.crop((x0,y0,x1,y1)).resize(((x1-x0)*k,(y1-y0)*k),Image.BICUBIC); d=ImageDraw.Draw(c); t=lambda p:((p[0]-x0)*k,(p[1]-y0)*k)
    for x in range(-(-x0//50)*50,x1,50): d.line([t((x,y0)),t((x,y1))],fill=(255,255,255) if x%100==0 else (200,200,200),width=1); d.text((t((x,0))[0]+2,0),str(x),fill="yellow",font=f,stroke_width=2,stroke_fill="black")
    for y in range(-(-y0//50)*50,y1,50): d.line([t((x0,y)),t((x1,y))],fill=(200,200,200),width=1); d.text((2,t((0,y))[1]),str(y),fill="yellow",font=f,stroke_width=2,stroke_fill="black")
    for h,g in feat.GR.items(): d.line([t(p) for p in g+g[:1]],fill="red",width=2)
    for h,g in getattr(feat,"FW",{}).items(): d.line([t(p) for p in g+g[:1]],fill="orange",width=2)
    for g in getattr(feat,"WATER",[]): d.line([t(p) for p in g+g[:1]],fill="cyan",width=2)
    for g in getattr(feat,"PATHS",[]): d.line([t(p) for p in g],fill="magenta",width=2)
    for h in range(1,19):
        d.line([t(p) for p in line(h,T[h][1])],fill="#39f",width=1)
        for i,p in enumerate(T[h]): a=t(p); d.ellipse((a[0]-4,a[1]-4,a[0]+4,a[1]+4),outline="red",width=2); d.text((a[0]+7,a[1]-10),f"{h}{'abcd'[i]}",fill="white",font=fb,stroke_width=2,stroke_fill="black")
    c.save(n+".png")
R=dict(r1=(0,2020,850,2600),r2=(650,1290,1300,2230),r3=(1000,1330,1650,2270),r4=(800,380,1330,1260),r5=(1380,760,2300,1440),r6=(1480,150,2330,740),r7=(1180,470,1900,920),r8=(1230,1160,2180,1600))
for n,v in R.items():
    if len(sys.argv)<2 or n in sys.argv[1:]: reg(n,*v)
