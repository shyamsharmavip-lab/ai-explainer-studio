import * as THREE from "three";
import type {AvatarConfig,AvatarPlacement,SpeechScene} from "./logic";
import {speechPose} from "./logic";
import type {Shot} from "../StoryboardWorld";
// Original, reusable procedural character. No external model, brand likeness, or paid API.
export function buildAvatarWorld(scene:SpeechScene,frame:number,fps:number,speed:number,config:AvatarConfig,position:AvatarPlacement,width:number,height:number):Shot{
 const world=new THREE.Scene();const t=frame/fps,pose=speechPose(scene,frame,fps,speed,config.lip_sync);
 const aspect=width/height,cam=new THREE.PerspectiveCamera(33,aspect,.1,50);
 const dist=Math.max(7.6,4.15/(2*Math.tan(33*Math.PI/360)*aspect));
 cam.position.set(0,.13,dist);cam.lookAt(0,.05,0);cam.updateMatrixWorld();
 world.add(new THREE.AmbientLight(0xfff0e0,.74));
 const key=new THREE.DirectionalLight(0xffe7d5,1.05);key.position.set(-3,4,6);world.add(key);
 const rim=new THREE.DirectionalLight(0x6dc7fb,.85);rim.position.set(3,2,-2);world.add(rim);
 const body=new THREE.Group();world.add(body);
 body.rotation.y=(position==="left"?-.08:position==="right"?.08:0)+(config.gestures?Math.sin(t*1.3)*.035:0);
 body.position.y=config.gestures?Math.sin(t*2.1)*.018:0;
 const head=new THREE.Group();head.position.set(0,.62,0);body.add(head);
 if(config.gestures){head.rotation.z=Math.sin(t*1.7)*.026;head.rotation.x=pose.mouth*.018+Math.sin(t*2.4)*.017;}
 const mat=(color:string,flat=false)=>flat?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.035});
 type V=[number,number,number];
 const ell=(parent:THREE.Object3D,p:V,s:V,color:string,order=0,flat=false)=>{
   const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),mat(color,flat));
   mesh.position.set(...p);mesh.scale.set(...s);mesh.renderOrder=order;parent.add(mesh);return mesh
 };
 const limb=(parent:THREE.Object3D,a:V,b:V,r1:number,r2:number,color:string,order=0)=>{
   const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);
   const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),14),mat(color));m.position.copy(A.clone().lerp(B,.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.renderOrder=order;parent.add(m);return m;
 };
 const skin="#D69B70",hair="#20283A",jacket="#214B6B",shirt="#E9F1F8";
 // Torso and high collar; deliberate layering avoids SVG triangle-order artifacts.
 ell(body,[0,-.95,0],[.94,.84,.43],jacket);
 ell(body,[0,-.94,.34],[.36,.66,.14],shirt,1);
 ell(body,[0,-.18,.015],[.22,.22,.21],skin,1);
 limb(body,[-.46,-.33,.36],[-.15,-.80,.49],.095,.055,"#3C647D",2);
 limb(body,[.46,-.33,.36],[.15,-.80,.49],.095,.055,"#3C647D",2);
 ell(body,[.38,-.78,.414],[.064,.064,.025],"#4BCAE8",3,true);
 limb(body,[0,-.55,.494],[0,-1.46,.465],.012,.012,"#627A90",2);
 // Arms use explicit elbow and wrist articulation. The presenter points inward.
 const dir=position==="left"?1:position==="right"?-1:Math.sin(t*.7)>=0?1:-1;
 for(const side of [-1,1]){
   const active=config.gestures&&side===dir;
   const lift=active?(.50+.35*Math.sin(t*2.4)**2):0;
   const shoulder:V=[side*.73,-.54,.01],elbow:V=[side*(.96+lift*.10),-.99+lift*.24,.12],hand:V=[side*(.78+lift*.65),-1.52+lift*1.04,.40+lift*.12];
   ell(body,shoulder,[.29,.32,.32],jacket,0);limb(body,shoulder,elbow,.26,.19,jacket,0);ell(body,elbow,[.19,.19,.20],jacket,1);limb(body,elbow,hand,.18,.13,jacket,1);
   ell(body,hand,[.145,.20,.13],skin,2);
   if(active){limb(body,hand,[hand[0]+side*.22,hand[1]+.22,hand[2]+.02],.065,.037,skin,2);}
 }
 // Face silhouette, ears, hair cap and sculpted top locks.
 ell(head,[0,0,0],[.56,.65,.49],skin,3);
 ell(head,[-.57,-.02,.005],[.125,.20,.12],skin,3);ell(head,[.57,-.02,.005],[.125,.20,.12],skin,3);
 ell(head,[-.58,-.04,.086],[.055,.115,.035],"#9B5D43",4);ell(head,[.58,-.04,.086],[.055,.115,.035],"#9B5D43",4);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(1,22,12,0,Math.PI*2,0,1.16),mat(hair));cap.scale.set(.605,.755,.53);cap.position.set(0,.055,-.024);cap.renderOrder=4;head.add(cap);
 const locks=[[-.34,.45,.31,.27,.18,.19],[-.12,.56,.34,.29,.20,.17],[.13,.59,.31,.28,.19,.18],[.34,.46,.26,.23,.18,.16]];
 for(const l of locks){const m=ell(head,[l[0],l[1],l[2]],[l[3],l[4],l[5]],hair,4);m.rotation.z=.27}
 const blinkPhase=(t+.9)%3.7; const blink=config.gestures&&blinkPhase<.18?Math.sin(Math.PI*blinkPhase/.18)**2:0;
 for(const side of [-1,1]){
  const x=side*.205;
  ell(head,[x,.105,.441],[.116,.073*(1-.87*blink),.047],"#FFF7ED",5);
  if(blink<.65){
   const gaze=position==="left"?.022:position==="right"?-.022:0;
   ell(head,[x+gaze,.105,.485],[.052,.060*(1-blink),.025],"#392925",6);
   ell(head,[x+gaze-.013,.121,.505],[.016,.018,.009],"#FAFFFF",7,true);
  }
  const brow=ell(head,[x,.247+(scene.phase==="HOOK"?.036:0),.425],[.129,.026,.030],hair,6);brow.rotation.z=side*.08;
 }
 ell(head,[-.32,-.135,.395],[.09,.047,.023],"#D09475",5);
 ell(head,[.32,-.135,.395],[.09,.047,.023],"#D09475",5);
 ell(head,[0,-.025,.464],[.094,.15,.11],"#BC886A",5);
 ell(head,[0,-.113,.498],[.108,.058,.058],skin,6);
 const mouthWidth=pose.shape==="round"?.09:pose.shape==="wide"?.175:.14;
 ell(head,[0,-.255,.450],[mouthWidth+.018,.035+pose.mouth*.058,.035],"#92513C",6);
 ell(head,[0,-.250,.478],[mouthWidth,.009+pose.mouth*.050,.021],pose.mouth>0?"#3F2425":"#6A3C32",7,true);
 if(pose.mouth>.30)ell(head,[0,-.232,.492],[mouthWidth*.72,.010,.007],"#F5E2D2",8,true);
 world.updateMatrixWorld(true);
 return {world,camera:cam,markers:[]};
}
