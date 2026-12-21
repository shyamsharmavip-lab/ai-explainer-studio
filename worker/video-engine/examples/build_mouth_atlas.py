"""Register generated expression reference cells onto the original mentor mouth.
This is asset authoring for the renderer; no user photo or image processing service.
"""
from pathlib import Path
from PIL import Image
import numpy as np
base=Path(__file__).resolve().parents[1];root=base/"public/avatar/rigged"
sheet=Image.open(root/"mouth/reference.png").convert("RGB");original=Image.open(root/"texture.png").convert("RGB")
# Fixed coordinates in the approved 512x633 portrait; 76x48 destination region.
# Authoring crop is intentionally larger than the lips so the old corners are covered.
w,h=156,96;ys,xs=np.mgrid[0:h,0:w]
rx=(xs-(w-1)/2)/(w/2);ry=(ys-(h-1)/2)/(h/2)
r=np.sqrt(rx**2+ry**2)
alpha=np.clip((1-r)/.26,0,1)**1.4
# source cells aligned to upper lip. Local widths vary by pose but crop registration is fixed.
# Canvas anchor is x=256,y=167, patch width=78,h=48.
coords=[("neutral",0,222,150),("small",1,221,155),("open",2,221,159),("round",3,222,165),("wide",4,222,149),("purse",5,221,158),("press",6,221,151),("bite",7,221,149)]
target=np.asarray(original.crop((217,143,295,191)).resize((w,h),Image.Resampling.BICUBIC),dtype=float)
# Match skin near the top and bottom of the feathered patch, not the lips.
ring=(r>.77)&(r<.97)&(np.abs(ry)>.45)
for name,i,cx,cy in coords:
 col=i%4;row=i//4;ox=round(col*sheet.width/4);oy=round(row*sheet.height/2)
 # 302x186 region yields natural ~50 px mouth width at output size.
 patch=sheet.crop((ox+cx-151,oy+cy-93,ox+cx+151,oy+cy+93)).resize((w,h),Image.Resampling.LANCZOS)
 arr=np.asarray(patch,dtype=float)
 shift=np.clip(np.median(target[ring]-arr[ring],axis=0),-35,35)
 arr=np.clip(arr+shift,0,255).astype(np.uint8)
 rgba=np.dstack([arr,(alpha*255).astype(np.uint8)])
 Image.fromarray(rgba,"RGBA").save(root/"mouth"/f"{name}.png")
print("8 registered mouth textures")
