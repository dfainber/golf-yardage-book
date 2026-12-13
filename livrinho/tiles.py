import json, math, sys, io, time, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw
Z=int(sys.argv[1]); out=sys.argv[2]
d=json.load(open(Path(out).parent/"way.json",encoding="utf-8"))
nodes={e["id"]:(e["lat"],e["lon"]) for e in d["elements"] if e["type"]=="node"}
way=next(e for e in d["elements"] if e["type"]=="way"); ring=[nodes[n] for n in way["nodes"]]
la=[p[0] for p in ring]; lo=[p[1] for p in ring]
if len(sys.argv)>3: s,w,n,e=map(float,sys.argv[3].split(","))
else: s,w,n,e=min(la)-.0008,min(lo)-.0008,max(la)+.0008,max(lo)+.0008
def px(lat,lon):
    k=256*2**Z; r=math.radians(lat)
    return (lon+180)/360*k,(1-math.asinh(math.tan(r))/math.pi)/2*k
x0,y0=px(n,w); x1,y1=px(s,e)
tx=range(int(x0//256),int(x1//256)+1); ty=range(int(y0//256),int(y1//256)+1)
print("bbox",s,w,n,e,"tiles",len(tx)*len(ty),"size",int(x1-x0),int(y1-y0))
assert len(tx)*len(ty)<=400
im=Image.new("RGB",(len(tx)*256,len(ty)*256)); c=Path("cache"); c.mkdir(exist_ok=True)
for x in tx:
    for y in ty:
        f=c/f"{Z}_{x}_{y}.jpg"
        if not f.exists():
            u=f"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{Z}/{y}/{x}"
            f.write_bytes(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"osm-course-check/1.0"}),timeout=30).read()); time.sleep(.05)
        im.paste(Image.open(f).convert("RGB"),((x-tx[0])*256,(y-ty[0])*256))
ox,oy=x0-tx[0]*256,y0-ty[0]*256
im=im.crop((int(ox),int(oy),int(ox+x1-x0),int(oy+y1-y0)))
im.save(out+".png")
dr=ImageDraw.Draw(im); pts=[(px(*p)[0]-x0,px(*p)[1]-y0) for p in ring]; dr.line(pts+[pts[0]],fill="red",width=3)
im.save(out+"-outline.png"); json.dump({"z":Z,"x0":x0,"y0":y0},open(out+".json","w"))
