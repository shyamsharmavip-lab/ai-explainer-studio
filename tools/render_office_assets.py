"""Original Blender/Cycles office sets and a six-legged animated bug sprite.
Run from repository root: blender -b -t 8 -P tools/render_office_assets.py
No downloads; Blender only needed to regenerate baked assets, not to render videos.
"""
import math, os, random, sys, subprocess, shutil
from pathlib import Path
import bpy
from mathutils import Vector
from math import pi, sin, cos
ROOT=Path.cwd()/'worker/video-engine/public/universe'
ROOM=ROOT/'office3d'; BUG=ROOT/'bug3d'
ROOM.mkdir(parents=True,exist_ok=True);BUG.mkdir(parents=True,exist_ok=True)
def reset():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.materials):
        if m.users==0:bpy.data.materials.remove(m)
def color(h):
    h=h.lstrip('#');values=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in values)
def mat(name,h,rough=.45,metal=0,em=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');c=color(h);bs.inputs['Base Color'].default_value=(*c,1)
    bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    if em:bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=em
    m.diffuse_color=(*c,1);return m
def assign(o,m):
    o.data.materials.append(m);return o
def box(name,loc,size,m,bevel=.035):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc);o=bpy.context.object;o.name=name;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);assign(o,m)
    if bevel:
        b=o.modifiers.new('Soft manufactured edge','BEVEL');b.width=min(bevel,min(size)/3);b.segments=3
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def sphere(name,loc,scale,m,segments=24,rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1,location=loc)
    o=bpy.context.object;o.name=name;o.scale=scale;assign(o,m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def cyl(name,a,b,r,m,r2=None,vertices=20):
    a,b=Vector(a),Vector(b);d=b-a
    if r2 is None:bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=d.length,location=(a+b)/2)
    else:bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=r,radius2=r2,depth=d.length,location=(a+b)/2)
    o=bpy.context.object;o.name=name;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();assign(o,m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def area(name,loc,target,power,h,size):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power*.64;o.data.color=color(h);o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def camera(loc,target,lens):
    bpy.ops.object.camera_add(location=loc);o=bpy.context.object;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.lens=lens;o.data.clip_end=100;bpy.context.scene.camera=o;return o
def settings(w,h,samples,transparent=False):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=samples;s.cycles.use_denoising=False;s.cycles.max_bounces=5;s.cycles.diffuse_bounces=3;s.cycles.glossy_bounces=3;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.06
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=transparent
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'
    s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.22,.27,.36,1);s.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.19
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.45;s.render.threads_mode='FIXED';s.render.threads=8
    return s
def save(s,p):
    s.render.filepath=str(p.resolve());bpy.ops.render.render(write_still=True)
    # Cycles builds without OIDN can still reduce Monte Carlo pixel grain.
    # This only processes our newly rendered RGB room plates; alpha sprite frames stay unchanged.
    if p.parent==ROOM and shutil.which('ffmpeg'):
        tmp=p.with_name(p.stem+'-clean.png')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(p),'-vf','nlmeans=s=4.5:p=7:r=11','-frames:v','1',str(tmp)],check=True)
        tmp.replace(p)

PALETTES={
 'detective-office':dict(wall='352967',panel='283956',floor='9B6A46',desk='BF7D4D',accent='6B36F4',second='05CBD7',warm='FF9C45',sky='3546A0',day=False),
 'startup-studio':dict(wall='DDE9ED',panel='208F91',floor='D29A63',desk='F0BD80',accent='0BADAE',second='F0CB46',warm='FFAD57',sky='91CFFD',day=True),
 'command-office':dict(wall='193351',panel='102238',floor='374757',desk='334A63',accent='00BCEB',second='F249BC',warm='FFB450',sky='283F67',day=False),
}
def plant(x,y,scale,mats):
    pot,green,green2=mats
    cyl('Ceramic planter',(x,y,0),(x,y,.43*scale),.20*scale,pot,.26*scale,32)
    for i in range(8):
        a=i*2.399;z=.55*scale+i*.055*scale;length=(.35+(i%3)*.13)*scale
        top=(x+cos(a)*length,y+sin(a)*length,z+.6*scale)
        cyl('Plant stem',(x,y,.37*scale),top,.012*scale,green,vertices=8)
        leaf=sphere('Glossy leaf',top,(.11*scale,.065*scale,.29*scale),green2 if i%2 else green)
        leaf.rotation_euler=(.35*cos(a),.8*sin(a),a)
def monitor(x,y,z,metal,dark,screen,line1,line2,s=1):
    box('Display frame',(x,y,z),(1.24*s,.10*s,.78*s),metal,.06)
    box('Display glass',(x,y-.055*s,z),(1.13*s,.024*s,.68*s),dark,.035)
    box('Display lit panel',(x,y-.071*s,z),(1.03*s,.015*s,.59*s),screen,.022)
    for i in range(6):
        length=(.30+(.07*(i%4)))*s
        box('Code-like light trace',(x-.43*s+length/2,y-.084*s,z+.21*s-i*.072*s),(length,.012*s,.016*s),line2 if i%3==1 else line1,.003)
    cyl('Monitor support',(x,y,z-.42*s),(x,y,z-.66*s),.044*s,metal)
    box('Monitor stand',(x,y,z-.67*s),(.45*s,.26*s,.04*s),metal)
def room(theme):
    reset();p=PALETTES[theme]
    wall=mat('Paint',p['wall'],.7);panel=mat('Acoustic panels',p['panel'],.67)
    wood=mat('Oak veneer',p['desk'],.33);metal=mat('Powder coated metal','172536',.39,.45)
    chrome=mat('Brushed hardware','899AA8',.3,.85);floorcols=[mat('Floor plank '+str(i),c,.38) for i,c in enumerate([p['floor'],'B27A55' if p['day'] else '68504D','B9825C' if p['day'] else p['floor']])]
    neon=mat('Accent emissive',p['accent'],.3,0,3);teal=mat('Secondary emissive',p['second'],.35,0,2.6);gold=mat('Warm emissive',p['warm'],.35,0,2.4)
    dark=mat('Display black','071D32',.35);screen=mat('LCD navy','102643',.35,0,.25);white=mat('Warm white','EEE7DA',.6);cloth=mat('Chair textile',p['panel'],.8);potted=mat('Pot','F2DBCA' if p['day'] else '9AAACD',.35);green=mat('Plant dark leaf','23734A',.47);green2=mat('Plant light leaf','45A96D',.5)
    # Open front of set, deep room, individual floorboards with narrow joins.
    box('Back structural wall',(0,3.25,2.15),(10.2,.25,4.3),wall)
    box('Left structural wall',(-5.02,-1.9,2.15),(.24,10.6,4.3),wall)
    box('Right structural wall',(5.02,-1.9,2.15),(.24,10.6,4.3),wall)
    for i in range(25):
        xx=-4.8+i*.40
        for j in range(5):
            box('Floor plank',(xx,-6.8+j*2.1,-.055),(.394,2.09,.11),floorcols[(i+j)%3],.008)
    box('Ceiling',(0,-1.8,4.34),(10,10.4,.12),wall)
    # architectural side slats, LED edge lights, glowing ceiling fixtures
    for side in [-1,1]:
        for j in range(11):
            box('Acoustic rib',(side*4.84,-2.75+j*.48,2.15),(.10,.12,3.75),panel,.02)
        box('LED ceiling strip',(side*3.85,-.15,4.23),(.075,6.35,.045),teal if side<0 else neon,.015)
        box('LED baseboard',(side*4.80,-.1,.12),(.06,6.2,.035),gold,.012)
    for y in [-2,0,2]:
        box('Linear overhead light',(0,y,4.22),(2.6,.075,.045),white,.02)
    # Window city scene: modeled building silhouettes with little windows behind glass-like frame.
    sky=mat('Window skyline sky',p['sky'],.7,0,.8);building=mat('City buildings','4A6687' if p['day'] else '21304C',.7);win=mat('Lit city windows','B9DDF3' if p['day'] else 'F5AC68',.5,0,.55)
    box('Panoramic window recess',(0,3.08,2.73),(6.9,.045,2.05),sky,.08)
    rng=random.Random(21)
    for i in range(15):
        x=-3.15+i*.45;h=rng.uniform(.45,1.35)
        box('Skyline structure',(x,3.043,1.73+h/2),(.33,.04,h),building,.012)
        for j in range(int(h/.20)):
            for dx in [-.08,.08]:
                if rng.random()>.35:box('Skyline window',(x+dx,3.015,1.83+j*.2),(.045,.012,.055),win,.002)
    for x in [-3.5,0,3.5]:box('Window mullion',(x,2.98,2.73),(.075,.16,2.16),metal,.02)
    for z in [1.66,3.78]:box('Window rail',(0,2.98,z),(7.12,.16,.08),metal,.02)
    # Workstations to sides, central runway stays open for presenter action.
    for side in [-1,1]:
        x=side*2.95;y=1.58
        box('Solid desk',(x,y,.90),(2.36,.92,.13),wood,.06)
        for dx in [-.98,.98]:box('Desk support',(x+dx,y,.42),(.08,.74,.82),metal,.018)
        box('Drawer cabinet',(x+side*.73,y,.45),(.65,.70,.80),panel,.045)
        for z in [.30,.53,.76]:box('Drawer handle',(x+side*.73,y-.36,z),(.24,.055,.035),chrome,.009)
        monitor(x-.46,y+.22,1.66,metal,dark,screen,teal,gold,.78)
        monitor(x+.53,y+.24,1.65,metal,dark,screen,neon,teal,.78)
        box('Keyboard',(x,y-.27,.985),(.65,.23,.035),metal,.014)
        for r in range(3):
            for j in range(12):box('Keyboard key',(x-.29+j*.052,y-.35+r*.055,1.01),(.038,.041,.012),white if p['day'] else panel,.003)
        box('Mouse',(x+.55,y-.26,1.01),(.12,.22,.05),white,.035)
        # compact chair tucked behind rather than blocking walkway
        cx=x;cy=.60
        cyl('Chair pedestal',(cx,cy,.12),(cx,cy,.55),.056,chrome)
        for j in range(5):
            a=j*2*pi/5;end=(cx+.36*cos(a),cy+.36*sin(a),.10);cyl('Chair castor arm',(cx,cy,.13),end,.035,metal);sphere('Wheel',end,(.075,.075,.07),metal)
        box('Chair cushion',(cx,cy,.55),(.53,.47,.12),cloth,.08)
        back=box('Chair curved back',(cx,cy-.23,.91),(.55,.12,.67),cloth,.09);back.rotation_euler[0]=-.09
        for dx in [-.3,.3]:
            box('Armrest',(cx+dx,cy,.79),(.09,.32,.06),metal,.025)
        plant(x+side*1.10, y+.20,.90,(potted,green,green2))
    # Center evidence display and credenza; vibrant material accents.
    box('Credenza',(0,2.65,.48),(2.65,.65,.84),panel,.09)
    box('Credenza surface',(0,2.65,.95),(2.77,.73,.10),wood,.045)
    box('Evidence display frame',(0,2.88,1.31),(2.0,.15,.73),metal,.06)
    box('Evidence display',(0,2.79,1.31),(1.85,.02,.59),screen,.025)
    for i in range(5):
        x=-.74+i*.35;z=1.11+.06*(i%3)
        box('Chart display segment',(x,2.77,z+.11),( .22,.02,.22+.06*(i%3)),teal if i%2 else neon,.018)
    plant(-4,-.7,1.25,(potted,green,green2));plant(4,-.6,1.15,(potted,green,green2))
    # Rear shelf with book spines and artwork
    for side in [-1,1]:
        x=side*4.18
        for z in [1.4,2.0,2.6,3.2]:
            box('Floating shelf',(x,2.87,z),(.80,.38,.07),wood,.025)
            for j in range(4):
                height=.23+(j%3)*.06
                box('Technical book',(x-.24+j*.13,2.84,z+.04+height/2),(.10,.21,height),[panel,white,neon,gold][j],.009)
    # Room light rig, bright but naturally shaded furniture.
    if p['day']:
        area('Daylight from window',(0,2.75,3.3),(0,-1,1),1050,'E8F8FF',4.0)
        area('Soft front daylight',(0,-3.5,3.7),(0,.8,1),900,'FFE8C8',4.5)
    else:
        area('Cinematic key',(0,-3.4,3.4),(0,.6,1.1),780,'E4E7FF',4.5)
        area('Cool window bounce',(-2.8,2.8,3.4),(0,-1,1),720,p['second'],3.0)
        area('Warm rim',(3.0,2.1,3.4),(0,-.8,1),630,p['warm'],2.5)
    area('Soft ceiling',(0,.1,4.12),(0,0,0),700,'FFEEDC',3.6)
    area('Colored wall wash',(-4,-.8,2.8),(-4,2.6,2.5),220,p['accent'],2.0)
    area('Opposite wall wash',(4,-.5,2.7),(4,2.6,2.4),210,p['second'],2.0)
    # Each room has its own functional design, not just a color swap.
    if theme=='startup-studio':
        orange=mat('Saffron lounge upholstery','D99528',.78)
        box('Lounge seat',(-3.85,-1.8,.48),(1.42,.78,.28),orange,.12)
        box('Lounge back',(-3.85,-1.46,.82),(1.42,.18,.58),orange,.12)
        box('Lounge arm',(-4.49,-1.8,.72),(.18,.78,.48),orange,.10)
        box('Lounge arm',(-3.21,-1.8,.72),(.18,.78,.48),orange,.10)
        box('Rug',(-3.7,-2.0,.012),(2.2,1.8,.025),panel,.005)
    elif theme=='command-office':
        for x in [-2.15,0,2.15]:
            monitor(x,2.66,2.48,metal,dark,screen,teal,gold,1.55)
        for x in [-2.2,0,2.2]:
            box('Status strip',(x,2.55,3.25),(1.9,.05,.06),gold,.01)
    else:
        # A framed case board and node-string evidence diagram behind the aisle.
        case=mat('Case board purple','171F40',.62)
        box('Case board frame',(0,2.92,2.43),(3.0,.14,1.55),metal,.06)
        box('Case board',(0,2.84,2.43),(2.85,.035,1.40),case,.025)
        pts=[(-1.05,2.74,2.78),(-.3,2.74,2.24),(.45,2.74,2.7),(1.05,2.74,2.12)]
        for i,pt in enumerate(pts):
            sphere('Evidence pin',pt,(.07,.04,.07),gold if i%2==0 else teal)
            if i: cyl('Evidence connection',pts[i-1],pt,.012,neon,vertices=8)
            box('Evidence note',(pt[0],pt[1]+.03,pt[2]-.14),(.26,.04,.17),[teal,gold,white,teal][i],.009)
    s=settings(720,1280,16);camera((0,-6.4,2.20),(0,.9,1.62),22)
    save(s,ROOM/(theme+'-portrait.png'))
    s.render.resolution_x=1280;s.render.resolution_y=720
    camera((.40,-6.9,2.48),(0,1.25,1.7),25)
    save(s,ROOM/(theme+'-landscape.png'))
def bug(frame):
    reset()
    shell=mat('Iridescent metallic coral','FF4B44',.27,.32);belly=mat('Indigo exoskeleton','382E72',.29,.48)
    spot=mat('Golden shell details','FFBA4C',.24,.4);black=mat('Dark carbon','202037',.35,.25);eyes=mat('Warm ivory iris','FFF3D1',.28);pupil=mat('Midnight blue pupil','082841',.19);glow=mat('Energy joints','65F5EC',.22,.1,1.7)
    sphere('Abdomen',(0,.12,.68),(.48,.56,.47),shell)
    sphere('Segmented thorax',(0,-.28,.68),(.36,.34,.34),belly)
    sphere('Friendly face',(0,-.50,.72),(.33,.25,.29),shell)
    for side in [-1,1]:
        sphere('Shiny eye',(side*.128,-.715,.78),(.119,.080,.135),eyes)
        sphere('Pupil',(side*.128,-.779,.786),(.062,.029,.074),pupil)
        sphere('Eye highlight',(side*.128-.018,-.802,.823),(.022,.011,.024),eyes)
        for i in range(3):
            theta=2*pi*frame/8+i*pi+side*pi/2
            a=(side*.30,-.30+i*.31,.58);b=(side*(.64+.035*sin(theta)),a[1]+.04,.37+.07*max(0,sin(theta)));c=(side*(.78+.05*cos(theta)),a[1]+.13*cos(theta),.07+.16*max(0,sin(theta)))
            cyl('Upper articulated leg',a,b,.074,belly,.057)
            sphere('Glowing knee',b,(.082,.082,.082),glow)
            cyl('Lower articulated leg',b,c,.057,black,.035)
            sphere('Foot',c,(.079,.052,.048),spot)
        a=(side*.15,-.56,.92);b=(side*.26,-.51,1.18);c=(side*.37,-.64,1.29)
        cyl('Antenna',a,b,.032,belly);cyl('Antenna tip',b,c,.026,black);sphere('Light tip',c,(.062,.062,.062),glow)
        for x,y,z in [(side*.27,.18,1.05),(side*.34,.39,.93),(side*.20,-.03,1.05)]:sphere('Gold armor spot',(x,y,z),(.077,.07,.035),spot)
    # Arc highlights on the abdomen expressed with dense, glossy materials.
    area('Key',(-3,-4,5),(0,0,.6),650,'FFE4B4',3)
    area('Rim',(3,2,4),(0,0,.6),760,'62DCFF',2)
    area('Fill',(3,-3,2),(0,0,.6),290,'DCA4FF',3)
    s=settings(320,320,40,True)
    cam=camera((3.3,-5.1,3.0),(0,0,.65),55);cam.data.type='ORTHO';cam.data.ortho_scale=2.17
    save(s,BUG/(f'bug-{frame:02d}.png'))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if not args or 'rooms' in args:
    for theme in PALETTES:room(theme)
if not args or 'bug' in args:
    for i in range(8):bug(i)
