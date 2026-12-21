import type {AvatarConfig,AvatarPlacement,PresenceWindow,Rect,SpeechScene} from "./logic";
import {mentorPose,mentorPalm,MENTOR_CANVAS,type MentorPose} from "./mentor";
import {smooth} from "./immersive";
import type {AdventurePhase} from "../universe/adventure.mjs";
export const PRESENTER_ACTION_CANVAS={width:720,height:1330,feet:1219};
const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
const clamp=(p:number)=>Math.max(0,Math.min(1,p));
const PHASES:AdventurePhase[]=["hook","investigate","hunt","fix","resolve"];
export const capturePoint=.62;
export function actionPhase(raw:string|undefined):AdventurePhase{return PHASES.includes(raw as AdventurePhase)?raw as AdventurePhase:"investigate"}
export type GaitPose={root:number;bob:number;left:{x:number;lift:number};right:{x:number;lift:number};progress:number;grounded:boolean};
export function fitActionRect(rect:Rect){
 const scale=Math.min(rect.width/PRESENTER_ACTION_CANVAS.width,rect.height/PRESENTER_ACTION_CANVAS.height),width=PRESENTER_ACTION_CANVAS.width*scale,height=PRESENTER_ACTION_CANVAS.height*scale;
 return {left:rect.left+(rect.width-width)/2,top:rect.top+rect.height-height,width,height,scale};
}
export function chaseLayout(width:number,height:number,phase:AdventurePhase,progress:number,direction:1|-1,walking=true){
 const p=clamp(progress),wide=width/height>1.2;
 const xRange=wide?[.14,.15,.17,.37,.41,.37]:[.265,.28,.30,.59,.625,.56];
 const index=PHASES.indexOf(phase);
 const u=walking?mix(xRange[index],xRange[index+1],smooth(p)):xRange[1];
 const cx=direction===1?u:wide?.62-u:1-u;
 const rw=width*(wide?.265:.43),rh=height*(wide?.56:.455),bottom=height*(wide?.81:.765);
 const rect={left:Math.max(0,Math.min(width-rw,cx*width-rw/2)),top:bottom-rh,width:rw,height:rh};
 const stage:Rect=wide?{left:width*.63,top:height*.24,width:width*.34,height:height*.41}:{left:width*.25,top:height*.205,width:width*.50,height:height*.155};
 const details={left:width*(wide?.645:.065),right:width*(wide?.05:.065),top:height*(wide?.69:.75),bottom:height*(wide?.12:.12),titleTop:height*(wide?.09:.085)};
 return {rect,stage,details,wide,direction,p};
}
export function chaseGait(phase:AdventurePhase,p:number,frame:number,fps:number,walking:boolean):GaitPose{
 const moving=walking&&(phase==="hunt"||phase==="hook"||phase==="fix"&&p<.45);
 const strength=moving?(phase==="hunt"?1:.40)*(smooth(p*7)*smooth((1-p)*7)):0;
 const cycle=frame/Math.max(1,fps)*(phase==="hunt"?1.95:1.65)*Math.PI*2;
 const wave=Math.sin(cycle),stride=90*strength,amp=62*strength;
 return {root:0,bob:-Math.abs(wave)*amp*.20,left:{x:stride*Math.cos(cycle),lift:Math.max(0,wave)*amp},right:{x:-stride*Math.cos(cycle),lift:Math.max(0,-wave)*amp},progress:p,grounded:strength===0};
}
export function chaseMentorPose(scene:SpeechScene,frame:number,fps:number,speed:number,config:AvatarConfig,direction:1|-1,phase:AdventurePhase,p:number):MentorPose{
 const pose=mentorPose(scene,frame,fps,speed,config,direction===1?"left":"right");
 if(!config.gestures)return pose;
 const moving=config.walking!==false&&(phase==="hunt"||phase==="fix"&&p<.35);
 const run=moving?(phase==="hunt"?.9:.4)*smooth(p*7)*smooth((1-p)*7):0;
 pose.rotations[0][2]+=.055*direction*run;
 pose.rotations[1][1]+=.07*direction;
 pose.rotations[1][2]+=.033*direction*run;
 const cycle=Math.sin(frame/Math.max(1,fps)*1.95*Math.PI*2);
 pose.rotations[3][2]+=.10*cycle*run;pose.rotations[6][2]+=.10*cycle*run;
 pose.rotations[4][0]+=.15*run;pose.rotations[7][0]+=.15*run;
 const reach=phase==="fix"?smooth(p/.57):phase==="resolve"?1:phase==="investigate"?.28:phase==="hunt"?.24+.10*run:.1;
 const arm=direction===1?6:3,sign=-direction;
 pose.rotations[arm][2]=sign*(.06+.36*reach);
 pose.rotations[arm+1][2]=sign*(.04+.28*reach);
 pose.rotations[arm+1][0]=.05+.13*reach;
 pose.rotations[arm+2][2]=sign*.06*reach;
 const lift=phase==="fix"?smooth((p-capturePoint)/(1-capturePoint)):phase==="resolve"?1:0;
 pose.rotations[arm][2]+=sign*.055*lift;
 pose.rotations[arm+1][2]-=sign*.06*lift;
 pose.rotations[arm+1][0]+=.10*lift;
 return pose;
}
export function palmScreen(rect:Rect,pose:MentorPose,gait:GaitPose,direction:1|-1){
 const r=fitActionRect(rect),p=mentorPalm(pose,direction===1?"right":"left");
 return {x:r.left+((PRESENTER_ACTION_CANVAS.width-MENTOR_CANVAS.width)/2+MENTOR_CANVAS.offsetX+p[0]+gait.root)*r.scale,
         y:r.top+(9+MENTOR_CANVAS.offsetY+p[1]+gait.bob)*r.scale};
}
export function chaseBug(width:number,height:number,phase:AdventurePhase,p:number,time:number,direction:1|-1,palm?:{x:number;y:number},captureEnabled=true){
 const wide=width/height>1.2,p01=clamp(p),u=smooth(p01),mirror=(x:number)=>direction===1?x:(wide?.62-x:1-x);
 const range=wide?[.48,.43,.40,.535,.535,.535]:[.835,.70,.64,.84,.84,.84];
 const index=PHASES.indexOf(phase);
 const baseX=mirror(mix(range[index],range[index+1],u))*width;
 const size=Math.min(width*(wide?.105:.195),height*.17);
 const freeY=height*(wide?.708:.691)+Math.sin(p01*Math.PI*4)*height*.009;
 const freeX=baseX+direction*Math.sin(p01*Math.PI*4)*width*(phase==="hunt"?.022:.008);
 const catching=!!palm&&captureEnabled&&(phase==="fix"||phase==="resolve");
 const captured=catching&&(phase==="resolve"||p01>=capturePoint);
 const q=catching?(phase==="resolve"?1:smooth(p01/capturePoint)):0;
 const heldSize=size*.72;
 const renderSize=mix(size,heldSize,q);
 const targetX=palm?.x??freeX,targetY=(palm?.y??freeY)-renderSize*.44;
 return {x:mix(freeX,targetX,q),y:mix(freeY,targetY,q)-Math.sin(Math.PI*q)*height*.045,
         size:renderSize,captured,contact:q,step:captured?0:Math.floor(Math.max(0,time)*12)%8,
         flip:direction===-1,shadow:1-q*.85};
}
export function adventurePresenceWindows(scenes:{durationInFrames:number;adventure_phase?:string;universe_style?:string;scene_template:string}[],cfg:AvatarConfig,eligible:(s:any)=>boolean):PresenceWindow[]{
 const total=scenes.reduce((s,x)=>s+Math.max(1,x.durationInFrames||90),0);
 let remaining=Math.min(Math.round(total*clamp(cfg.presence/100)),scenes.filter(eligible).reduce((s,x)=>s+Math.max(1,x.durationInFrames||90),0));
 if(cfg.style==="none"||remaining<=0)return [];
 const ranked=scenes.map((s,i)=>({s,i,p:s.universe_style==="detective-bug-hunter"?({fix:0,hunt:1,hook:2,resolve:3,investigate:4}[actionPhase(s.adventure_phase)]):5})).filter(x=>eligible(x.s)).sort((a,b)=>a.p-b.p||a.i-b.i);
 const out:PresenceWindow[]=[];
 for(const {s,i} of ranked){
   if(remaining<=0)break;
   const dur=Math.max(1,s.durationInFrames||90),n=Math.min(dur,remaining);
   const end=s.adventure_phase==="fix"||s.adventure_phase==="resolve"?dur:n;
   const pos:AvatarPlacement=cfg.position!=="auto"?cfg.position:i===0?"hook":i===scenes.length-1?"ending":"left";
   out.push({sceneIndex:i,start:end-n,end,position:pos});remaining-=n;
 }
 return out.sort((a,b)=>a.sceneIndex-b.sceneIndex);
}
