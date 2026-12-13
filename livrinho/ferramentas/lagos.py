"""Is every pond really water? Water is flat in the 1 m relief; bushes and hollows are not. Prints the spread and writes Downloads/lagos.png."""
import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from campo import *; from PIL import ImageDraw,ImageFont
assert RELIEF, "sem relevo de 1 m nao da para testar"; H=Hole(1); ims=[]; f=ImageFont.truetype("arialbd.ttf",15)
for i,p in enumerate(WATER):
    q=H.turn(p); ins=q.buffer(-4)
    if ins.is_empty: ins=q.buffer(-2)
    a,b,c,d=ins.bounds; U,V=np.meshgrid(np.linspace(a,c,60),np.linspace(b,d,60)); m=shapely.contains_xy(ins,U,V); z=H.alt(U[m],V[m]); r=np.percentile(z,95)-np.percentile(z,5)
    x,y=p.centroid.coords[0]; near=sorted(ROUTE,key=lambda h:ROUTE[h].distance(p))[:3]; print(i,"centro",round(x),round(y),"area m2",round(p.area*PX**2),"variacao de cota 5-95%",round(float(r),2),"m  buracos",near,"<-- NAO PLANO" if r>.6 else "")
    x0,y0,x1,y1=p.bounds; s=max(x1-x0,y1-y0)/2+22; im=PHOTO.crop((int(x-s),int(y-s),int(x+s),int(y+s))).resize((300,300)).point(lambda v:min(255,int(v*1.35))); dr=ImageDraw.Draw(im); k=300/(2*s); dr.polygon([((u-x+s)*k,(v-y+s)*k) for u,v in p.exterior.coords],outline="#39f"); dr.text((5,5),f"{i}: {r:.1f} m",fill="white",font=f,stroke_width=3,stroke_fill="black"); ims.append(im)
n=6; W=Image.new("RGB",(n*304,((len(ims)-1)//n+1)*304)); [W.paste(x,((i%n)*304,(i//n)*304)) for i,x in enumerate(ims)]; W.save(Path.home() / "Downloads/lagos.png")
