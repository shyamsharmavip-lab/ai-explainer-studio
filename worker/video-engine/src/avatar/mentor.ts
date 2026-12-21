import * as THREE from "three";
import data from "./mentor-rig.json";
import {speechPose,type SpeechScene,type AvatarConfig,type AvatarPlacement} from "./logic";
type V=[number,number,number];type P=[number,number];
type Vertex=[number,number,number,[number,number][],V[]];
const rig=data as unknown as {width:number;height:number;vertices:Vertex[];triangles:number[][];outline:number;bones:{name:string;parent:number;pivot:V}[];targets:string[];mouth:P;eyes:P[]};
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const n=(v:number)=>+v.toFixed(3);
export type Mouth={jaw:number;wide:number;round:number;press:number;bite:number};
const rest:Mouth={jaw:0,wide:0,round:0,press:0,bite:0};
// ARPABET/IPA-shaped categories. Actual timed segment feeds are preferred;
// word-boundary + amplitude fallback is used when a provider lacks phoneme timing.
export function phonemeMouth(phone:string):Mouth{
 const p=phone.toLowerCase().replace(/[0-9]/g,"");
 if(/^(pau|sil|sp|)$/.test(p))return {...rest};
 if(/^(p|b|m|pʰ|bʱ)$/.test(p))return {...rest,press:1};
 if(/^(f|v)$/.test(p))return {jaw:.18,wide:.25,round:0,press:0,bite:1};
 if(/^(uw|uh|ow|ao|w|o|u)$/.test(p))return {jaw:.48,wide:0,round:1,press:0,bite:0};
 if(/^(iy|ih|ey|y|i|e)$/.test(p))return {jaw:.39,wide:.88,round:0,press:0,bite:0};
 if(/^(aa|ae|ah|aw|ay|er|ax|a|ɑ|ə)$/.test(p))return {jaw:.94,wide:.25,round:0,press:0,bite:0};
 if(/^(sh|zh|ch|jh|r)$/.test(p))return {jaw:.30,wide:.10,round:.65,press:0,bite:0};
 return {jaw:.23,wide:.34,round:0,press:0,bite:0};
}
export function mentorMouth(scene:SpeechScene,frame:number,fps:number,speed:number,enabled:boolean):Mouth{
 if(!enabled||!scene.audioFile)return {...rest};
 const energy=speechPose(scene,frame,fps,speed,true).mouth;
 const track=scene.visemes;
 if(track?.length){
  const i=track.findIndex(w=>frame>=w.startFrame&&frame<w.endFrame);if(i<0)return {...rest};
  const current=track[i],m=phonemeMouth(current.phone);
  if(!m.jaw)return m; // exact pauses and bilabial closures
  const prev=track[i-1],next=track[i+1];
  const blend=(other:Mouth,k:number)=>{for(const key of Object.keys(m) as (keyof Mouth)[])m[key]=m[key]*(1-k)+other[key]*k};
  if(prev&&prev.endFrame>=current.startFrame&&frame-current.startFrame<2)blend(phonemeMouth(prev.phone),.25*(1-(frame-current.startFrame)/2));
  if(next&&next.startFrame<=current.endFrame&&current.endFrame-frame<=2)blend(phonemeMouth(next.phone),.22*(1-(current.endFrame-frame-1)/2));
  // Phoneme timing drives the shape; decoded energy controls strength, without
  // deleting low-energy unvoiced consonants.
  m.jaw*=.60+.40*energy;return m;
 }
 const pose=speechPose(scene,frame,fps,speed,true);
 if(pose.shape==="closed")return {...rest,press:1};if(pose.mouth===0)return {...rest};
 const sm=.68*pose.mouth+.19*speechPose(scene,Math.max(0,frame-1),fps,speed,true).mouth+.13*speechPose(scene,frame+1,fps,speed,true).mouth;
 return {jaw:sm*(pose.shape==="round"?.64:.82),wide:pose.shape==="wide"?sm:0,round:pose.shape==="round"?sm:0,press:0,bite:0};
}
export type MentorPose={mouth:Mouth;morphs:number[];rotations:V[]};
export function mentorPose(scene:SpeechScene,frame:number,fps:number,speed:number,cfg:AvatarConfig,pos:AvatarPlacement):MentorPose{
 const mouth=mentorMouth(scene,frame,fps,speed,cfg.lip_sync),t=frame/fps,active=cfg.gestures;
 // Gesture peaks follow phrases rather than a continuous mirrored arm loop.
 const pulse=(center:number,width:number)=>Math.max(0,1-Math.abs(t-center)/width)**2;
 const centers=scene.words?.length?scene.words.filter((w,i)=>i%3===0||/^[A-Z]{2,}$/.test(w.word)).map(w=>w.startFrame/fps+.20):Array.from({length:Math.ceil(scene.durationInFrames/fps/1.8)},(_,i)=>.95+i*1.8);
 let l=0,r=0;
 centers.forEach((c,i)=>{const p=pulse(c,.72);l=Math.max(l,p*(i%2===0?.86:.23));r=Math.max(r,p*(i%2===1?.90:.30))});
 const opening=pos==="hook"||pos==="ending";if(opening){const p=pulse(.55,.8);l=Math.max(l,p*.65);r=Math.max(r,p*.90)}
 if(pos==="left"){r*=1.14;l*=.85}if(pos==="right"){l*=1.14;r*=.85}
 if(!active){l=0;r=0}
 const emphasis=Math.max(l,r),blink=active?Math.max(...[1.42,4.63,7.05,10.91].map(c=>Math.max(0,1-Math.abs((t%13)-c)/.095))):0;
 const rot:V[]=Array.from({length:rig.bones.length},()=>[0,0,0] as V);
 if(active){
  rot[0]=[.003*Math.sin(t*1.7),0,.008*(r-l)];
  rot[1]=[.012*Math.sin(t*1.2)+.033*emphasis,.018*Math.sin(t*.9)+(pos==="left"?.02:pos==="right"?-.02:0),.016*(l-r)];
  rot[3]=[.018*l,0,-.055*l];rot[4]=[.09*l,0,-.16*l];rot[5]=[.025*l,.08*l,-.08*l];
  rot[6]=[.018*r,0,.046*r];rot[7]=[.08*r,0,.14*r];rot[8]=[.025*r,-.07*r,.085*r];
 }
 rot[2]=[.010*mouth.jaw,0,0];
 return {mouth,morphs:[mouth.jaw*.55,mouth.wide*.35,mouth.round*.35,mouth.press*.28,blink,blink,active?(.10+.16*(opening?1:emphasis))*(1-mouth.jaw):0,active?.52*emphasis:0,mouth.bite*.3],rotations:rot};
}
export function boneMatrices(pose:MentorPose){
 const globals:THREE.Matrix4[]=[],matrices:THREE.Matrix4[]=[];
 for(let i=0;i<rig.bones.length;i++){
  const b=rig.bones[i],parent=b.parent,p= new THREE.Vector3(...b.pivot),local=p.clone();
  if(parent>=0)local.sub(new THREE.Vector3(...rig.bones[parent].pivot));
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...pose.rotations[i]));
  const m=new THREE.Matrix4().compose(local,q,new THREE.Vector3(1,1,1));
  globals[i]=parent>=0?globals[parent].clone().multiply(m):m;
  matrices[i]=globals[i].clone().multiply(new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z));
 }return matrices;
}
export function mentorProjection(pose:MentorPose):P[]{
 const mats=boneMatrices(pose),v=new THREE.Vector3(),out=new THREE.Vector3(),tmp=new THREE.Vector3();
 return rig.vertices.map(a=>{
  v.set(a[0],a[1],a[2]);a[4].forEach((d,i)=>{v.x+=d[0]*pose.morphs[i];v.y+=d[1]*pose.morphs[i];v.z+=d[2]*pose.morphs[i]});
  out.set(0,0,0);for(const [joint,weight] of a[3])if(weight>0)out.addScaledVector(tmp.copy(v).applyMatrix4(mats[joint]),weight);
  return [n(out.x),n(out.y)];
 });
}
function affine(src:P[],dst:P[]){
 const [p,q,r]=src,[P,Q,R]=dst,sx=q[0]-p[0],sy=q[1]-p[1],tx=r[0]-p[0],ty=r[1]-p[1],det=sx*ty-tx*sy;if(Math.abs(det)<.00001)return null;
 const A=((Q[0]-P[0])*ty-(R[0]-P[0])*sy)/det,B=((R[0]-P[0])*sx-(Q[0]-P[0])*tx)/det,C=((Q[1]-P[1])*ty-(R[1]-P[1])*sy)/det,D=((R[1]-P[1])*sx-(Q[1]-P[1])*tx)/det;
 return [A,C,B,D,P[0]-A*p[0]-B*p[1],P[1]-C*p[0]-D*p[1]].map(v=>+v.toFixed(6));
}
const expand=(pts:P[])=>{const x=pts.reduce((s,p)=>s+p[0],0)/3,y=pts.reduce((s,p)=>s+p[1],0)/3;return pts.map(p=>{const dx=p[0]-x,dy=p[1]-y,l=Math.hypot(dx,dy)||1;return [n(p[0]+dx/l*.9),n(p[1]+dy/l*.9)] as P})};
export const mouthNames=["neutral","small","open","round","wide","purse","press","bite"] as const;
export type MouthName=typeof mouthNames[number];
export type MouthTextures=Record<MouthName,CanvasImageSource>;
export function mouthTexture(m:Mouth):MouthName{
 if(m.press>.55)return "press";if(m.bite>.5)return "bite";
 if(m.round>.55)return m.jaw>.33?"round":"purse";
 if(m.wide>.55)return "wide";if(m.jaw>.60)return "open";
 if(m.jaw>.045)return "small";return "neutral";
}
export type MentorDraw={triangles:{dst:P[];matrix:number[]}[];mouth:{name:MouthName;x:number;y:number;w:number;h:number;angle:number;alpha:number}};
export function mentorDraw(pose:MentorPose):MentorDraw{
 const pts=mentorProjection(pose),triangles:MentorDraw["triangles"]=[];
 for(const tri of rig.triangles){
  const src=tri.map(i=>[rig.vertices[i][0],rig.vertices[i][1]] as P),dst=tri.map(i=>pts[i]),m=affine(src,dst);
  if(m)triangles.push({dst:expand(dst),matrix:m});
 }
 const m=pose.mouth;
 const anchor=(x:number,y:number)=>{let closest=0,dist=Infinity;rig.vertices.forEach((v,i)=>{const d=(v[0]-x)**2+(v[1]-y)**2;if(d<dist){dist=d;closest=i}});
  return [pts[closest][0]+x-rig.vertices[closest][0],pts[closest][1]+y-rig.vertices[closest][1]] as P};
 const [x,y]=anchor(256,167),left=anchor(229,167),right=anchor(283,167),name=mouthTexture(m);
 const angle=Math.atan2(right[1]-left[1],right[0]-left[0]);
 const alpha=name==="neutral"?0:Math.min(1,Math.max(m.jaw*5,m.round*2,m.press,m.bite));
 return {triangles,mouth:{name,x,y,w:78,h:48,angle,alpha}};
}
export const MENTOR_CANVAS={width:572,height:675,offsetX:30,offsetY:18};
export function paintMentor(ctx:CanvasRenderingContext2D,img:CanvasImageSource,draw:MentorDraw,mouthTextures:MouthTextures){
 const {width,height,offsetX,offsetY}=MENTOR_CANVAS;
 ctx.clearRect(0,0,width,height);ctx.save();ctx.translate(offsetX,offsetY);
 for(const {dst,matrix} of draw.triangles){
  ctx.save();ctx.beginPath();ctx.moveTo(...dst[0]);ctx.lineTo(...dst[1]);ctx.lineTo(...dst[2]);ctx.closePath();ctx.clip();
  ctx.transform(matrix[0],matrix[1],matrix[2],matrix[3],matrix[4],matrix[5]);ctx.drawImage(img,0,0,512,633);ctx.restore();
 }
 const {name,x,y,w,h,angle,alpha}=draw.mouth;
 if(alpha>0){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.drawImage(mouthTextures[name],-w/2,-h/2,w,h);ctx.restore()}
 ctx.restore();
}
export const mentorRigInfo={bones:rig.bones.map(b=>b.name),targets:rig.targets,vertices:rig.vertices.length,triangles:rig.triangles.length};
