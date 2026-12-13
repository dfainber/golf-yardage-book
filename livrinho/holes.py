"""The course being drawn: COURSE=<folder in courses/>, and distances between pixels of its photo."""
import json, math, os, re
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
SHADES=json.loads((Path(__file__).resolve().parents[1]/"shared/colors.json").read_text("utf-8")); COLORS=CLUB["colors"]
def skin(text):
    """The screens are written in the colours of shared/colors.json; each is changed for the club's own. web/vite.config.ts does the same."""
    new={s:COLORS[n] for n,all_ in SHADES.items() if COLORS[n]!=all_[0] for s in all_}
    return re.sub("|".join(new),lambda m:new[m[0]],text) if new else text
def rgb(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
def mix(a,b,t): return "#"+"".join(f"{round(x+(y-x)*t):02x}" for x,y in zip(rgb(a),rgb(b)))
def line(h,tee=None): return [tee or T[h][min(1,len(T[h])-1)]]+V.get(h,[])+[G[ORDER[h-1]]]
def length(h,tee): l=line(h,tee); return sum(yd(a,b) for a,b in zip(l,l[1:]))
