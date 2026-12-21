"""Offline rasterizer regression for the face texture mask."""
from pathlib import Path
import numpy as np
from PIL import Image
from rasterize_mentor import compose_texture
root=Path(__file__).resolve().parents[1]/'public/avatar/rigged'
base=Image.open(root/'texture.png').convert('RGBa')
mouths={p.stem:Image.open(p).convert('RGBA') for p in (root/'mouth').glob('*.png') if p.stem!='reference'}
uv=dict(x=217,y=145,w=78,h=48,protectedTop=153,opaqueFrom=158)
assert len(mouths)==8
for name in mouths:
    a=compose_texture(base,dict(name=name,alpha=1,uv=uv),mouths)
    delta=np.abs(np.asarray(base).astype(int)-np.asarray(a).astype(int))
    # Premultiplied-alpha roundtrip has at most one integer level of rounding.
    assert delta[:153].max()<=1, name
    assert delta[193:].max()<=1, name
    assert delta[153:193,217:295].max()>1, name
print('PASS: 8 mouth texture masks leave the nose and upper face unchanged (within one 8-bit rounding level).')
