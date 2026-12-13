"""The course being drawn: COURSE=<folder in courses/>, and distances between pixels of its photo."""
import json, math, os
from pathlib import Path
COURSE=Path(__file__).resolve().parents[1]/"courses"/os.environ.get("COURSE","guariroba")
read=lambda name: json.loads((COURSE/name).read_text("utf-8"))
CLUB,t,_l=read("club.json"),read("photo.json"),read("lines.json"); Z=256*2**t["z"]
G,ORDER={k:tuple(p) for k,p in _l["greens"].items()},_l["order"]
T,V=({int(h):[tuple(p) for p in ps] for h,ps in _l[k].items()} for k in ("tees","turns"))
def ll(p): return math.degrees(math.atan(math.sinh(math.pi*(1-2*(t["y0"]+p[1])/Z)))),(t["x0"]+p[0])/Z*360-180
def yd(a,b):
    (p,q),(r,s)=ll(a),ll(b); h=math.sin(math.radians(r-p)/2)**2+math.cos(math.radians(p))*math.cos(math.radians(r))*math.sin(math.radians(s-q)/2)**2
    return 2*6371008.8*math.asin(math.sqrt(h))/.9144
def line(h,tee): return [tee]+V.get(h,[])+[G[ORDER[h-1]]]
def length(h,tee): l=line(h,tee); return sum(yd(a,b) for a,b in zip(l,l[1:]))
