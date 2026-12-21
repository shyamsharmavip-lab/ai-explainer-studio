"""Offline software rasterizer for the same texture triangle and mouth draw commands.
Pillow is optional authoring/demo dependency, not required in production (Canvas 2D).
"""
import base64,io,json,math,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops
def quad(p,c,q,n=12):
 return [((1-t)**2*p[0]+2*t*(1-t)*c[0]+t*t*q[0],(1-t)**2*p[1]+2*t*(1-t)*c[1]+t*t*q[1]) for t in [i/n for i in range(n+1)]]
def render(texture,draw,mouths):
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
 m=draw["mouth"]
 if m["alpha"]>0:
  patch=mouths[m["name"]].resize((round(m["w"]),round(m["h"])),Image.Resampling.LANCZOS).rotate(-math.degrees(m["angle"]),resample=Image.Resampling.BICUBIC,expand=True)
  patch.putalpha(patch.getchannel("A").point(lambda a:round(a*m["alpha"])))
  out.alpha_composite(patch,(round(m["x"]+30-patch.width/2),round(m["y"]+18-patch.height/2)))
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
