"""Build the original approved character into a textured, closed 3D upper-body rig.
Authoring-only dependencies: scipy, numpy, Pillow, matplotlib. Runtime assets are included.
"""
import json, math, struct
from pathlib import Path
import numpy as np
from scipy.spatial import Delaunay
from matplotlib.path import Path as Polygon
from PIL import Image
root=Path(__file__).resolve().parents[1]
w,h=512,633
im=np.asarray(Image.open(root/'public/avatar/rigged/texture.png').convert('RGBA'))
# A front-facing alpha-derived silhouette. Every horizontal row follows the supplied artwork.
left=[];right=[]
for y in range(0,h,9):
 ids=np.where(im[y,:,3]>90)[0]
 if len(ids)>3:
  left.append((float(ids.min()),float(y)));right.append((float(ids.max()),float(y)))
ids=np.where(im[-1,:,3]>90)[0]
left.append((float(ids.min()),float(h)));right.append((float(ids.max()),float(h)))
outline=left+right[::-1]; poly=Polygon(outline)
pts=list(outline)
for y in range(12,h,30):
 for x in range(12,w,30):
  if poly.contains_point((x,y),radius=-2):pts.append((float(x),float(y)))
# Dense facial control vertices (mouth, eyes, brows).
for y in [88,99,109,117,125,133,142,152,158,164,169,175,181,188,197,207]:
 for x in [193,206,219,229,241,255,269,281,292,305,318]:
  if poly.contains_point((x,y)):pts.append((float(x),float(y)))
pts=np.array(list(dict.fromkeys(pts)),dtype=float)
tri=Delaunay(pts).simplices
tri=np.array([t for t in tri if poly.contains_point(pts[t].mean(axis=0),radius=2.0)],dtype=int)
def clamp(a):return max(0,min(1,a))
def g(x,y,cx,cy,sx,sy):return math.exp(-.5*((x-cx)/sx)**2-.5*((y-cy)/sy)**2)
# Pixel-space xyz, parent, pivot. The front relief has volume and a closed back shell.
bones=[
 ('Torso',-1,[256,350,0]),('Head',0,[256,225,18]),('Jaw',1,[256,164,44]),
 ('UpperArm.L',0,[115,275,0]),('Forearm.L',3,[75,414,0]),('Hand.L',4,[109,514,12]),
 ('UpperArm.R',0,[397,275,0]),('Forearm.R',6,[437,414,0]),('Hand.R',7,[403,514,12])]
names=['jawOpen','mouthWide','mouthRound','lipPress','blinkLeft','blinkRight','smile','browRaise','lowerLipBite']
def depth(x,y):
 return 12+45*g(x,y,256,123,76,100)+30*g(x,y,255,144,21,26)+15*g(x,y,256,350,135,180)+12*g(x,y,130,535,50,60)+12*g(x,y,382,535,50,60)
def weights(x,y):
 head=clamp((238-y)/45);jaw=head*.22*g(x,y,256,190,42,25)*clamp((y-165)/15)
 side=0 if x<256 else 1
 reach=clamp((abs(x-256)-(84 if y>475 else 100))/48)*clamp((y-220)/45)*(1-head)
 upper=3 if side==0 else 6
 fore=clamp((y-380)/65); hand=clamp((y-480)/70)
 ws=[(0,1-head-reach),(1,head-jaw),(2,jaw),(upper,reach*(1-fore)),(upper+1,reach*fore*(1-hand)),(upper+2,reach*fore*hand)]
 ws=sorted(ws,key=lambda q:q[1],reverse=True)[:4];total=sum(q[1] for q in ws)
 return [[j,round(v/total,6)] for j,v in ws]
def morph(x,y):
 m=g(x,y,256,168,28,12);lower=clamp((y-165)/10);cheek=g(x,y,256,187,48,23)
 # Actual vertex deformation for the lips, lower jaw, lids and brows.
 left=g(x,y,226,117,17,7);right=g(x,y,285,117,17,7)
 result=[[0,lower*(12*m+6*cheek),-2*lower*cheek],[(x-256)*.18*m,0,0],[-(x-256)*.24*m,2*lower*m,2*m],[0,(167-y)*.28*m,0],[0,(117-y)*.92*left,0],[0,(117-y)*.92*right,0],[(x-256)*.07*m,-3.6*abs(x-256)/27*m,0],[0,-4*(g(x,y,226,98,18,9)+g(x,y,285,98,18,9)),0],[0,-4*lower*m,0]]
 # Speech morphs cannot affect any landmark at or above the nose base.
 u=clamp((y-153)/9);mask=u*u*(3-2*u)
 for i in [0,1,2,3,6,8]:result[i]=[v*mask for v in result[i]]
 return result
verts=[]
for x,y in pts:verts.append([round(float(x),3),round(float(y),3),round(depth(x,y),3),weights(x,y),[[round(float(v),4) for v in m] for m in morph(x,y)]])
data={'width':w,'height':h,'vertices':verts,'triangles':tri.tolist(),'outline':len(outline),'bones':[{'name':n,'parent':p,'pivot':v} for n,p,v in bones],'targets':names,'mouth':[256,168],'eyes':[[226,117],[285,117]]}
(root/'src/avatar/mentor-rig.json').write_text(json.dumps(data,separators=(',',':')))
# Standard GLB with front, sealed back and edge faces, shared skinned mesh,
# normalized weights, core skeletal transforms and independent morphs.
blob=bytearray();views=[];acc=[]
def add(a,target=None,component=5126,kind='SCALAR',bounds=False):
 a=np.asarray(a);off=len(blob);raw=a.tobytes();blob.extend(raw)
 while len(blob)%4:blob.append(0)
 v={'buffer':0,'byteOffset':off,'byteLength':len(raw)}
 if target:v['target']=target
 views.append(v);q={'bufferView':len(views)-1,'componentType':component,'count':len(a),'type':kind}
 if bounds:q.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
 acc.append(q);return len(acc)-1
def coords(x,y,z):return [(x-256)/160,(316-y)/160,z/160]
n=len(verts)
xyz=np.array([coords(*v[:3]) for v in verts]+[coords(v[0],v[1],-max(16,v[2]*.62)) for v in verts],dtype='<f4')
uv=np.array([[v[0]/w,v[1]/h] for v in verts]*2,dtype='<f4')
front=[]
for a,b,c in tri:
 if np.cross(xyz[b]-xyz[a],xyz[c]-xyz[a])[2]<0:b,c=c,b
 front.extend([int(a),int(b),int(c)])
back=[]
for a,b,c in np.array(front).reshape(-1,3):back.extend([int(a+n),int(c+n),int(b+n)])
# Seal actual triangulated boundary (not just convex hull).
edges={}
for a,b,c in np.array(front).reshape(-1,3):
 for q,r in [(a,b),(b,c),(c,a)]:edges[tuple(sorted((int(q),int(r))))]=edges.get(tuple(sorted((int(q),int(r)))),0)+1
for (a,b),count in edges.items():
 if count==1:back.extend([a,b,b+n,a,b+n,a+n])
norm=np.zeros_like(xyz)
for a,b,c in np.array(front+back).reshape(-1,3):
 d=np.cross(xyz[b]-xyz[a],xyz[c]-xyz[a]);norm[a]+=d;norm[b]+=d;norm[c]+=d
norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-8)
joints=[];ws=[]
for v in verts*2:
 pairs=v[3]+[[0,0]]*(4-len(v[3]));joints.append([p[0] for p in pairs]);ws.append([p[1] for p in pairs])
attrs={'POSITION':add(xyz,34962,5126,'VEC3',True),'NORMAL':add(norm.astype('<f4'),34962,5126,'VEC3'),'TEXCOORD_0':add(uv,34962,5126,'VEC2'),'JOINTS_0':add(np.array(joints,dtype='<u2'),34962,5123,'VEC4'),'WEIGHTS_0':add(np.array(ws,dtype='<f4'),34962,5126,'VEC4')}
targets=[]
for k in range(len(names)):
 delta=np.array([[v[4][k][0]/160,-v[4][k][1]/160,v[4][k][2]/160] for v in verts]+[[0,0,0]]*n,dtype='<f4')
 targets.append({'POSITION':add(delta,34962,5126,'VEC3',True)})
piv=[coords(*v) for _,_,v in bones];nodes=[{'name':'MentorMesh','mesh':0,'skin':0}]; mats=[]
for i,(name,parent,_) in enumerate(bones):
 q=np.asarray(piv[i]);trans=q-np.asarray(piv[parent]) if parent>=0 else q
 node={'name':name,'translation':trans.tolist()}
 children=[j+1 for j,b in enumerate(bones) if b[1]==i]
 if children:node['children']=children
 nodes.append(node);m=np.eye(4,dtype='<f4');m[:3,3]=-q;mats.append(m.flatten(order='F'))
ib=add(np.array(mats,dtype='<f4'),None,5126,'MAT4')
ix=add(np.array(front,dtype='<u2'),34963,5123);bx=add(np.array(back,dtype='<u2'),34963,5123)
img=(root/'public/avatar/rigged/texture.png').read_bytes();off=len(blob);blob.extend(img)
while len(blob)%4:blob.append(0)
views.append({'buffer':0,'byteOffset':off,'byteLength':len(img)})
gltf={'asset':{'version':'2.0','generator':'CloudAndCode60 Mentor rig 3.5'},'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':nodes,
'meshes':[{'primitives':[{'attributes':attrs,'indices':ix,'material':0,'targets':targets},{'attributes':attrs,'indices':bx,'material':1,'targets':targets}],'weights':[0]*len(names),'extras':{'targetNames':names}}],'skins':[{'joints':list(range(1,len(bones)+1)),'inverseBindMatrices':ib,'skeleton':1}],
'materials':[{'name':'Approved original front texture','doubleSided':True,'alphaMode':'MASK','alphaCutoff':.12,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.85}},{'name':'Stylized navy back','pbrMetallicRoughness':{'baseColorFactor':[.055,.09,.17,1],'metallicFactor':0,'roughnessFactor':.9}}],
'textures':[{'source':0}],'images':[{'bufferView':len(views)-1,'mimeType':'image/png'}],'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':acc}
js=json.dumps(gltf,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
out=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob
(root/'public/avatar/rigged/mentor.glb').write_bytes(out)
print(n,'front vertices',len(tri),'front triangles',len(bones),'bones',len(names),'morph targets',len(out),'bytes')
