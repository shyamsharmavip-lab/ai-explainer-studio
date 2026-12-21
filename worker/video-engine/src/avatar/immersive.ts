// Deterministic presenter blocking, wardrobe and camera direction. No wall-clock state.
import type {AvatarConfig,AvatarPlacement,Rect,SpeechScene,PresenceWindow} from "./logic";
import {mentorPose} from "./mentor";
export type Outfit="adaptive"|"signature"|"casual"|"professional";
export type Wardrobe={jacket:string; trousers:"dark"|"denim"|"tan"};
const signature:Wardrobe={jacket:"#24496F",trousers:"dark"};
export const WARDROBES:Record<string,Wardrobe>={
 "modern-it-office":{jacket:"#24445A",trousers:"dark"},
 "technical-meeting-room":{jacket:"#355A60",trousers:"dark"},
 "bug-investigation-office":{jacket:"#432A52",trousers:"dark"},
 "developer-command-center":{jacket:"#173F49",trousers:"dark"},
 "corporate-executive-office":{jacket:"#51463C",trousers:"dark"},
 "startup-workspace":{jacket:"#5C4643",trousers:"dark"},
 "cloud-infrastructure-lab":{jacket:"#25365B",trousers:"dark"},
 "developer-training-room":{jacket:"#345449",trousers:"dark"},

 "tech-detective":{jacket:"#6B4B9D",trousers:"dark"},
 "bug-hunter":{jacket:"#337B63",trousers:"tan"},
 "detective-bug-hunter-classic":{jacket:"#3E547F",trousers:"dark"},
 "neon-detective-office":{jacket:"#634B9D",trousers:"dark"},
 "sunlit-startup-office":{jacket:"#2B8D83",trousers:"tan"},
 "cyber-command-office":{jacket:"#294E77",trousers:"dark"},
 "detective-bug-hunter":{jacket:"#3E547F",trousers:"dark"},
 "cloud-candy-city":{jacket:"#346BA0",trousers:"denim"},
 "tropical-tech-island":{jacket:"#267C67",trousers:"tan"},
 "rainbow-data-factory":{jacket:"#9C486B",trousers:"dark"},
 "solar-circuit-desert":{jacket:"#B26A33",trousers:"tan"},
 "crystal-code-cavern":{jacket:"#6755A4",trousers:"dark"},
 "holographic-aquarium":{jacket:"#168B93",trousers:"denim"},
 "neon-arcade-lab":{jacket:"#8957B0",trousers:"dark"},
 "pixel-adventure-world":{jacket:"#527A46",trousers:"tan"},
 "startup-sky-garden":{jacket:"#337C70",trousers:"tan"},
 "retro-computer-museum":{jacket:"#9D5941",trousers:"tan"},
 "origami-data-planet":{jacket:"#B65C63",trousers:"dark"},
 "space-carnival":{jacket:"#7754A9",trousers:"denim"},
 "cyberpunk-city":{jacket:"#7D56A4",trousers:"dark"},
 "code-matrix":{jacket:"#447A65",trousers:"dark"},
 "automation-factory":{jacket:"#477A80",trousers:"tan"},
 "cosmic-tech":{jacket:"#5559A0",trousers:"denim"},
 "ai-neural":{jacket:"#346C9D",trousers:"dark"},
};
export function wardrobeFor(world:string|undefined,outfit:Outfit="adaptive"):Wardrobe{
 if(outfit==="signature")return signature;
 if(outfit==="casual")return {jacket:"#346C80",trousers:"denim"};
 if(outfit==="professional")return {jacket:"#474D58",trousers:"dark"};
 return WARDROBES[world||""]||signature;
}
export const smooth=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
const isLeft=(p:AvatarPlacement)=>p!=="right";
export function walkPose(frame:number,fps:number,window:Pick<PresenceWindow,"start"|"end">,pos:AvatarPlacement,enabled=true){
 const sign=isLeft(pos)?1:-1,stepDistance=96;
 const duration=Math.min(fps*1.35,Math.max(0,(window.end-window.start-1)*.48));
 const t=enabled&&duration>=4?Math.max(0,Math.min(1,(frame-window.start)/duration)):1;
 const a=smooth(t*2),b=smooth((t-.5)*2),root=t===1?0:-sign*stepDistance*(1-(a+b)/2);
 const lead=-sign*stepDistance*(1-a),trail=-sign*stepDistance*(1-b);
 const arc=(u:number)=>u>0&&u<1?Math.sin(Math.PI*u)**2:0;
 const liftA=44*arc(t*2),liftB=44*arc((t-.5)*2);
 const bob=-Math.max(liftA,liftB)*.15;
 const footA={x:lead-root,lift:liftA},footB={x:trail-root,lift:liftB};
 return {root,bob,left:sign===1?footB:footA,right:sign===1?footA:footB,progress:t,grounded:t===1};
}
export function interaction(scene:SpeechScene,frame:number,fps:number,window:Pick<PresenceWindow,"start"|"end">,pos:AvatarPlacement,enabled=true){
 const local=frame-window.start,length=Math.max(1,window.end-window.start-1),t=local/length;
 const speech=scene.words?.filter((_,i)=>i%5===2&&scene.words![i].startFrame>window.start+fps*.55&&scene.words![i].startFrame<window.end-fps*.35);
 const cue=speech?.length?speech[Math.floor(speech.length/2)].startFrame-window.start:length*.67;
 const width=Math.max(1,Math.min(fps*.85,length*.30));
 const amount=enabled?smooth(1-Math.abs(local-cue)/width)*smooth(t*8)*smooth((1-t)*10):0;
 const kind=scene.adventure_phase==="investigate"?"inspect":scene.adventure_phase==="hunt"||scene.adventure_phase==="hook"?"track":scene.adventure_phase==="fix"?"contain":scene.adventure_phase==="resolve"?"celebrate":["technical_showdown","chaos_to_clarity"].includes(scene.scene_template)?"compare":scene.scene_template==="live_execution"?"inspect":scene.phase==="CTA"?"celebrate":"explain";
 return {amount,side:isLeft(pos)?1:-1,kind};
}
export function immersiveMentorPose(scene:SpeechScene,frame:number,fps:number,speed:number,cfg:AvatarConfig,pos:AvatarPlacement,win:Pick<PresenceWindow,"start"|"end">){
 const pose=mentorPose(scene,frame,fps,speed,cfg,pos);
 const {amount,side,kind}=interaction(scene,frame,fps,win,pos,cfg.gestures);
 const n=side===1?6:3,sign=side===1?-1:1;
 pose.rotations[n][2]+=sign*.13*amount;pose.rotations[n+1][2]+=sign*.18*amount;pose.rotations[n+2][2]+=sign*.09*amount;
 pose.rotations[1][1]+=.10*side*amount;pose.rotations[0][2]+=.026*sign*amount;
 if(kind==="compare"){pose.rotations[side===1?4:7][2]-=sign*.12*amount;}
 // Adventure gestures remain subtle and never alter the speech/mouth rig.
 if(scene.adventure_phase){
   if(kind==="inspect"){pose.rotations[n+1][2]+=sign*.06*amount;pose.rotations[1][2]-=.035*sign*amount}
   if(kind==="track"){pose.rotations[n][2]+=sign*.08*amount;pose.rotations[1][1]+=.06*side*amount}
   if(kind==="contain"){pose.rotations[side===1?4:7][2]-=sign*.12*amount;}
   if(kind==="celebrate"){pose.rotations[n][2]+=sign*.10*amount;}
 }
 return pose;
}
export function immersiveLayout(w:number,h:number,pos:AvatarPlacement){
 const left=isLeft(pos),wide=w/h>1.2;
 const avatar:Rect=wide?{left:w*(left?.025:.68),top:h*.25,width:w*.295,height:h*.65}:{left:w*(left?.025:.58),top:h*.34,width:w*.395,height:h*.48};
 const stage:Rect=wide?{left:w*(left?.32:.035),top:h*.25,width:w*.64,height:h*.48}:{left:w*(left?.41:.025),top:h*.29,width:w*.55,height:h*.39};
 return {avatar,stage,detailsLeft:stage.left+w*.018,detailsRight:w-stage.left-stage.width+w*.018,detailsTop:h*(wide?.75:.70),detailsBottom:h*.13,titleTop:h*(wide?.075:.10)};
}
export function cinematicFrame(frame:number,duration:number,width:number,height:number,pos:AvatarPlacement,enabled=true){
 const p=Math.max(0,Math.min(1,frame/Math.max(1,duration-1))),ease=enabled?Math.sin(Math.PI*p)**2:0;
 return {scale:1+ease*.029,x:ease===0?0:(isLeft(pos)?-1:1)*width*.008*ease,y:ease===0?0:-height*.005*ease};
}
export function cameraRect(r:Rect,width:number,height:number,c:ReturnType<typeof cinematicFrame>):Rect{
 return {left:width/2+(r.left-width/2)*c.scale+c.x,top:height/2+(r.top-height/2)*c.scale+c.y,width:r.width*c.scale,height:r.height*c.scale};
}
