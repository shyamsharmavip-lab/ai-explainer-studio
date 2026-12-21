"""Offline software rasterizer for the same texture triangle and mouth draw commands.
Pillow is optional authoring/demo dependency, not required in production (Canvas 2D).
"""
import base64,io,json,math,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops
def compose_texture(texture,m,mouths):
 if m["alpha"]>0:
  uv=m["uv"];patch=mouths[m["name"]].resize((uv["w"],uv["h"]),Image.Resampling.LANCZOS)
  if m.get("layers"):
   import numpy as np
   accum=np.zeros((uv["h"],uv["w"],4),dtype=float)
   for layer in m["layers"]:
    a=np.asarray(mouths[layer["name"]].resize(patch.size,Image.Resampling.LANCZOS).convert("RGBa"),dtype=float)
    accum+=a*layer["weight"]
   patch=Image.fromarray(np.clip(np.rint(accum),0,255).astype("uint8"),"RGBa").convert("RGBA")
  # Same source-space mask as Canvas. No mouth pixels above protectedTop.
  mask=Image.new("L",patch.size);mask.putdata([round(255*max(0,min(1,(uv["y"]+y+.5-uv["protectedTop"])/(uv["opaqueFrom"]-uv["protectedTop"])))) for y in range(uv["h"]) for x in range(uv["w"])])
  alpha=ImageChops.multiply(patch.getchannel("A"),mask).point(lambda a:round(a*(1 if m.get("layers") else m["alpha"])))
  patch.putalpha(alpha);texture=texture.convert("RGBA");texture.alpha_composite(patch,(uv["x"],uv["y"]));texture=texture.convert("RGBa")
 return texture
def render(texture,draw,mouths):
 texture=compose_texture(texture,draw["mouth"],mouths)
 out=Image.new("RGBA",(572,675))
 for t in draw["triangles"]:
  p=[(x+30,y+18) for x,y in t["dst"]]
  x0=max(0,math.floor(min(x for x,y in p)));y0=max(0,math.floor(min(y for x,y in p)))
  x1=min(572,math.ceil(max(x for x,y in p))+1);y1=min(675,math.ceil(max(y for x,y in p))+1)
  if x1<=x0 or y1<=y0:continue
  a,c,b,d,e,f=t["matrix"];det=a*d-b*c
  if abs(det)<1e-8:continue
  e+=30;f+=18;ia=d/det;ib=-b/det;ic=-c/det;idd=a/det
  # Inverse affine per bounded output patch.
  patch=texture.transform((x1-x0,y1-y0),Image.Transform.AFFINE,(ia,ib,ia*(x0-e)+ib*(y0-f),ic,idd,ic*(x0-e)+idd*(y0-f)),resample=Image.Resampling.BILINEAR).convert("RGBA")
  mask=Image.new("L",patch.size);ImageDraw.Draw(mask).polygon([(x-x0,y-y0) for x,y in p],fill=255)
  patch.putalpha(ImageChops.multiply(patch.getchannel("A"),mask))
  out.alpha_composite(patch,(x0,y0))
 return out
def prepare_frames(frames,texture_path):
 texture=Image.open(texture_path).convert("RGBa")
 mouths={p.stem:Image.open(p).convert("RGBA") for p in (Path(texture_path).parent/"mouth").glob("*.png") if p.stem!="reference"}
 for p in sorted(Path(frames).glob("*.mentor.json")):
  image=render(texture,json.loads(p.read_text()),mouths)
  # Encode only once per frame; libRSVG sees a single image rather than hundreds of repeated textures.
  buf=io.BytesIO();image.save(buf,format="PNG",compress_level=1)
  svg=Path(str(p).replace(".mentor.json",".svg"))
  svg.write_text(svg.read_text().replace("__MENTOR_FRAME__","data:image/png;base64,"+base64.b64encode(buf.getvalue()).decode()))
  p.unlink()
if __name__=="__main__":prepare_frames(sys.argv[1],sys.argv[2])
