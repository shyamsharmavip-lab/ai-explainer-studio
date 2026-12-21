import React from "react";
import {AbsoluteFill,Img,staticFile,useCurrentFrame,useVideoConfig} from "remotion";
import {ImmersivePresenter} from "./ImmersivePresenter";
import {actionPhase,chaseLayout,chaseGait,chaseMentorPose,palmScreen,chaseBug} from "./chase";
import type {SpeechScene,AvatarConfig,PresenceWindow} from "./logic";

type Props={scene:SpeechScene;avatar?:AvatarConfig;window?:PresenceWindow;speed:number;grounding?:boolean;particles?:boolean};
export const AdventureChaseLayer:React.FC<Props>=({scene,avatar,window,speed,grounding=true,particles=true})=>{
 const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig();
 const phase=actionPhase(scene.adventure_phase),p=Math.min(1,frame/Math.max(1,scene.durationInFrames-1));
 const direction:1|-1=avatar?.position==="right"?-1:1;
 const actor=avatar?.style==="immersive"&&!!window;
 const layout=chaseLayout(width,height,phase,p,direction,avatar?.walking!==false);
 const rawGait=chaseGait(phase,p,frame,fps,avatar?.walking!==false);
 const gait=direction===1?rawGait:{...rawGait,left:{...rawGait.right,x:-rawGait.right.x},right:{...rawGait.left,x:-rawGait.left.x}};
 const pose=actor&&avatar?chaseMentorPose(scene,frame,fps,speed,avatar,direction,phase,p):undefined;
 const palm=pose?palmScreen(layout.rect,pose,gait,direction):undefined;
 const bug=chaseBug(width,height,phase,p,frame/fps,direction,palm,!!avatar?.gestures);
 const showBug=phase!=="resolve"||bug.captured,ring=bug.captured?.95:bug.contact*.6;
 const size=bug.size;
 return <AbsoluteFill style={{pointerEvents:"none"}}>
   {showBug&&grounding&&!bug.captured&&<div style={{position:"absolute",left:bug.x-size*.53,top:bug.y+size*.27,width:size*1.06,height:size*.23,background:"radial-gradient(ellipse,#050b20b0,transparent 72%)",opacity:bug.shadow}}/>}
   {actor&&avatar&&pose&&window&&<ImmersivePresenter scene={scene} config={avatar} position={direction===1?"left":"right"} rect={layout.rect} speed={speed} window={window} universeStyle="detective-bug-hunter" grounding={grounding} action={{pose,gait}}/>}
   {showBug&&<div style={{position:"absolute",left:bug.x-size/2,top:bug.y-size/2,width:size,height:size,zIndex:6,filter:bug.captured?"drop-shadow(0 0 12px #61FFCE9e)":"drop-shadow(0 5px 11px #06101E88)"}}>
     {ring>.01&&<div style={{position:"absolute",left:"2%",top:"2%",right:"2%",bottom:"2%",border:Math.max(2,size*.025)+"px solid #86FFD9",borderRadius:"50%",background:"radial-gradient(circle at 24% 22%,#dcfff045,transparent 36%,#37f5c522 72%,#8affdd66)",boxShadow:"inset 0 0 10px #66ffd9,0 0 15px #58FFD3",opacity:ring}}/>}
     <Img src={staticFile("universe/bug3d/bug-"+String(bug.step).padStart(2,"0")+".png")} style={{position:"absolute",inset:"0",width:"100%",height:"100%",objectFit:"contain",transform:bug.flip?"scaleX(-1)":"none"}}/>
     {ring>.01&&<div style={{position:"absolute",inset:"6%",borderRadius:"50%",border:"1px solid #a2ffe9a6",background:"linear-gradient(150deg,#ecfff64c 0%,transparent 28%,transparent 76%,#79fcca55 100%)",opacity:ring}}/>}
   </div>}
   {particles&&phase==="hunt"&&Array.from({length:4},(_,i)=><div key={i} style={{position:"absolute",left:bug.x-direction*(size*.42+i*size*.16),top:bug.y+size*.18+(i%2?size*.03:-size*.03),width:size*.10,height:size*.033,borderRadius:12,background:"#FFBC67",boxShadow:"0 0 7px #FF7749",opacity:.50-i*.10}}/>)}
 </AbsoluteFill>;
}
