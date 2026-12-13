"""Trace an emblem from a small picture into the course's emblem.txt: python logo.py logo.png [left top right bottom]"""
import sys; from pathlib import Path; BASE = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(BASE))
import sys, numpy as np, contourpy
from PIL import Image
from scipy import ndimage as nd
a=Image.open(sys.argv[1]).convert("RGB"); a=np.asarray(a.crop([int(v) for v in sys.argv[2:6]]) if len(sys.argv)>5 else a).astype(float)
g=255-a.mean(axis=2); g-=np.median(g); g/=g.max()
g=nd.zoom(g,6,order=3); g=nd.gaussian_filter(g,1.6)
L=contourpy.contour_generator(z=g).lines(.45); L=[l for l in L if len(l)>30]
p=np.vstack(L); (x0,y0),(x1,y1)=p.min(0),p.max(0); h=y1-y0
from shapely.geometry import LineString
d="".join("M"+"L".join(f"{(x-x0)/h:.3f} {(y-y0)/h:.3f}" for x,y in np.array(LineString(l).simplify(.12).coords)[:-1])+"Z" for l in L)
print(len(L),len(d),"w/h",(x1-x0)/h)
from holes import COURSE
open(COURSE / "emblem.txt","w",newline="\n").write(f"{(x1-x0)/h:.3f}\n{d}\n")
open("emb.html","w").write(f'<body style="margin:0;background:#fdf9ea"><svg width=600 height=600 viewBox="-.05 -.05 1.15 1.15"><path d="{d}" fill="#0f3d2e" fill-rule="evenodd"/></svg><svg width=60 height=60 viewBox="-.05 -.05 1.15 1.15"><path d="{d}" fill="#0f3d2e" fill-rule="evenodd"/></svg>')
from playwright.sync_api import sync_playwright
with sync_playwright() as q:
    b=q.chromium.launch(channel="chrome"); g=b.new_page(viewport=dict(width=700,height=600)); g.goto("file:///"+__import__("os").path.abspath("emb.html")); g.screenshot(path="emb.png"); b.close()
