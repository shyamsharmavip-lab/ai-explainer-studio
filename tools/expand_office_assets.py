"""Generate offline office variants from the bundled original 3D plates.
These are composited variants, not newly rendered volumetric geometry.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageOps
import shutil
ROOT=Path(__file__).resolve().parents[1]
VARIANTS=[
('modern-it-office','Modern IT Office','startup-studio','#53C8F0','#F7C96A','#24445A','software engineering office|it office|developer desk','code'),
('technical-meeting-room','Technical Meeting Room','startup-studio','#8DDDD5','#F0B36B','#355A60','technical meeting|architecture review|whiteboard session','diagram'),
('bug-investigation-office','Bug Investigation Office','detective-office','#F7A05D','#D8A2FF','#432A52','bug investigation|debugging office|root cause analysis','evidence'),
('developer-command-center','Developer Command Center','command-office','#65F2C1','#77B9FF','#173F49','developer command center|deployment monitoring|devops dashboard','metrics'),
('corporate-executive-office','Corporate Executive Office','startup-studio','#E8C58C','#B3D3F5','#51463C','executive office|business strategy|sales leadership','metrics'),
('startup-workspace','Startup Workspace','startup-studio','#FFAD86','#8DE9B7','#5C4643','startup workspace|coworking space|product brainstorming','notes'),
('cloud-infrastructure-lab','Cloud Infrastructure Lab','command-office','#72C8FF','#AFA0FF','#25365B','cloud infrastructure lab|server racks|cloud architecture','servers'),
('developer-training-room','Developer Training Room','startup-studio','#A4E3A0','#FFCC77','#345449','developer training room|coding classroom|technical workshop','diagram'),
]
def generate():
    src=ROOT/'worker/video-engine/public/universe/office3d'; dst=ROOT/'apps/web/public/universe/office3d'
    for id,name,base,a,b,c,keywords,kind in VARIANTS:
        for orientation in ('portrait','landscape'):
            im=Image.open(src/f'{base}-{orientation}.png').convert('RGB'); w,h=im.size
            tint=ImageOps.colorize(ImageOps.grayscale(im), '#101923', a)
            im=Image.blend(im,tint,.16); im=ImageEnhance.Color(im).enhance(1.08)
            layer=Image.new('RGBA',im.size); d=ImageDraw.Draw(layer)
            # A themed inset display in the rear wall, leaving the teaching floor clear.
            x,y=int(w*.30),int(h*.25); bw,bh=int(w*.40),int(h*.15)
            d.rounded_rectangle((x-5,y-5,x+bw+5,y+bh+5),radius=9,fill=(12,22,34,230),outline=a,width=2)
            d.rounded_rectangle((x,y,x+bw,y+bh),radius=5,fill=(15,30,44,240))
            def pt(u,v):return (x+int(u*bw),y+int(v*bh))
            if kind in ('diagram','evidence'):
                nodes=[(.18,.30),(.50,.66),(.82,.30)]
                for p,q in zip(nodes,nodes[1:]):d.line([pt(*p),pt(*q)],fill=b,width=3)
                for u,v in nodes:
                    xx,yy=pt(u,v);r=int(bh*.10);d.rounded_rectangle((xx-r*2,yy-r,xx+r*2,yy+r),radius=4,fill=a,outline=b)
            elif kind=='metrics':
                for i,v in enumerate([.22,.42,.34,.62,.51,.74]):d.rectangle([pt(.10+i*.14,.86-v),pt(.18+i*.14,.86)],fill=a if i%2 else b)
            elif kind=='servers':
                for i in range(4):
                    for j in range(5):d.rounded_rectangle([pt(.06+i*.23,.10+j*.16),pt(.25+i*.23,.22+j*.16)],radius=2,outline=a,fill=(28,48,68,255));d.ellipse([pt(.08+i*.23,.13+j*.16),pt(.10+i*.23,.17+j*.16)],fill=b)
            elif kind=='notes':
                for i in range(5):d.rounded_rectangle([pt(.08+i*.18,.20+(i%2)*.18),pt(.22+i*.18,.56+(i%2)*.18)],radius=3,fill=a if i%2 else b)
            else:
                for i in range(7):d.line([pt(.08+(i%3)*.04,.12+i*.11),pt(.52+(i%4)*.10,.12+i*.11)],fill=a if i%2 else b,width=3)
            im=Image.alpha_composite(im.convert('RGBA'),layer).convert('RGB'); out=src/f'{id}-{orientation}.png';im.save(out,optimize=True);shutil.copyfile(out,dst/out.name)
if __name__=='__main__':generate()
