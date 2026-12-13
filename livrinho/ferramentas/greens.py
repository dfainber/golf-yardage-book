"""The 18 greens enlarged with a pixel grid, to read outlines from. Any argument overlays the greens already in trace.json."""
import sys; from pathlib import Path; BASE = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(BASE))
import sys,json
from holes import *
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
im=Image.open(str(COURSE / "photo.png")).convert("RGB"); K=9; R=36; f=ImageFont.truetype("arial.ttf",15); fb=ImageFont.truetype("arialbd.ttf",34)
done=json.loads((COURSE / "trace.json").read_text("utf-8"))["greens"] if len(sys.argv)>1 else {}
from collections import defaultdict
hs=[h for h in range(1,19)]
for s in range(3):
    W=Image.new("RGB",(3*(2*R*K+8),2*(2*R*K+8)))
    for j,h in enumerate(hs[s*6:s*6+6]):
        g=G[ORDER[h-1]]; x0,y0=g[0]-R,g[1]-R; c=im.crop((x0,y0,x0+2*R,y0+2*R)).resize((2*R*K,)*2,Image.BICUBIC); c=ImageEnhance.Contrast(ImageEnhance.Brightness(c).enhance(1.15)).enhance(1.5); d=ImageDraw.Draw(c)
        for v in range(0,2*R+10,10):
            X=((x0//10+1)*10+v-x0)*K; Y=((y0//10+1)*10+v-y0)*K
            d.line([(X,0),(X,9)],fill="yellow",width=2); d.text((X+3,0),str((x0//10+1)*10+v),fill="yellow",font=f); d.text((2,Y-8),str((y0//10+1)*10+v),fill="yellow",font=f)
            for w in range(0,2*R+10,10): Yy=((y0//10+1)*10+w-y0)*K; d.line([(X-4,Yy),(X+4,Yy)],fill="white"); d.line([(X,Yy-4),(X,Yy+4)],fill="white")
        if str(h) in done: p=[((a-x0)*K,(b-y0)*K) for a,b in done[str(h)]]; d.line(p+p[:1],fill="red",width=2)
        d.text((2*R*K-60,2*R*K-45),str(h),fill="cyan",font=fb); W.paste(c,((j%3)*(2*R*K+8),(j//3)*(2*R*K+8)))
    W.save(f"g{s}.png")
