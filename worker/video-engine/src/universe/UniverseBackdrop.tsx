import React from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig,Img,staticFile} from "remotion";
import catalog from "./catalog.json";
import {colorfulFrame,isColorful} from "./colorful.mjs";
import {renderUniverse,transitionState,type UniverseConfig,type UniverseSpec} from "./render.mjs";
export type {UniverseConfig} from "./render.mjs";
export type UniverseShot={style:string;previous?:string;start:number;config:UniverseConfig};
const specFor=(id:string|undefined)=>catalog.find(s=>s.id===id);
export const isColorfulUniverse=(id:string|undefined)=>isColorful(specFor(id));
const WorldLayer:React.FC<{spec:UniverseSpec;width:number;height:number;time:number;config:UniverseConfig;namespace:string}>=({spec,width,height,time,config,namespace})=>{
 const colorful=colorfulFrame(spec,{width,height,time,config});
 if(!colorful)return <AbsoluteFill dangerouslySetInnerHTML={{__html:renderUniverse(spec,{width,height,time,config,namespace})}}/>;
 const unit=Math.min(width/1080,height/1920);
 return <AbsoluteFill style={{overflow:"hidden",background:spec.base}}>
   <Img src={staticFile(colorful.asset)} style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:colorful.position,transform:colorful.transform,filter:colorful.filter,transformOrigin:"center center"}}/>
   <AbsoluteFill style={{background:colorful.atmosphere}}/>
   {colorful.particles.map((p,i)=><span key={i} style={{position:"absolute",left:`${p.x}%`,top:`${p.y}%`,width:Math.max(2,p.size*unit*1.6),height:Math.max(2,p.size*unit*1.6),borderRadius:p.shape==="bubble"?"50%":p.shape==="pixel"?0:"18%",transform:`rotate(${p.rotation}deg)`,opacity:p.opacity,background:p.shape==="bubble"?"transparent":p.color,border:p.shape==="bubble"?`1px solid ${p.color}`:undefined,boxShadow:`0 0 ${8*unit}px ${p.color}`}}/>)}
   <AbsoluteFill style={{background:colorful.scrim}}/>
 </AbsoluteFill>;
};
export const UniverseBackdrop:React.FC<{shot?:UniverseShot}>=({shot})=>{
 const f=useCurrentFrame(),{fps,width,height}=useVideoConfig();
 if(!shot)return null;
 const spec=specFor(shot.style),prev=specFor(shot.previous);
 if(!spec)return null;
 const time=(shot.start+f)/fps;
 const transition=shot.config.transition==="auto"?(isColorful(spec)?(spec.particle==="bubble"?"particles":spec.particle==="pixel"?"zoom":"morph"):"morph"):shot.config.transition;
 const state=transitionState(transition,f,fps,!!prev&&spec.id!==prev.id);
 const opts={width,height,time,config:shot.config};
 return <AbsoluteFill style={{overflow:"hidden",pointerEvents:"none"}}>
   {prev&&state.blend<1&&<WorldLayer spec={prev} {...opts} namespace="previous"/>}
   <AbsoluteFill style={{opacity:state.blend,transform:`scale(${state.scale})`}}><WorldLayer spec={spec} {...opts} namespace="current"/></AbsoluteFill>
   {state.ring>0.01&&<div style={{position:"absolute",left:"50%",top:"54%",width:width*(.38+state.blend*1.4),height:height*(.25+state.blend*.95),transform:"translate(-50%,-50%)",borderRadius:"50%",border:`2px solid ${spec.accent}`,boxShadow:`0 0 55px ${spec.accent}80,inset 0 0 35px ${spec.accent}40`,opacity:.28*state.ring}}/>}
   {state.particles>.01&&shot.config.particles&&Array.from({length:20},(_,i)=><span key={i} style={{position:"absolute",left:`${(i*37.7)%100}%`,top:`${(i*19.3+state.blend*13)%100}%`,width:4+i%3,height:4+i%3,borderRadius:20,background:spec.accent,opacity:state.particles*.5}}/>)}
 </AbsoluteFill>;
};
export const UniverseGrounding:React.FC<{shot?:UniverseShot;rect:{left:number;top:number;width:number;height:number}}>=({shot,rect})=>{
 const spec=specFor(shot?.style);
 if(!spec||!shot?.config.grounding)return null;
 return <div style={{position:"absolute",...rect,pointerEvents:"none",background:`radial-gradient(ellipse at 50% 55%,${spec.accent}18,transparent 67%)`}}>
   <div style={{position:"absolute",bottom:"3%",left:"16%",right:"16%",height:"10%",background:"radial-gradient(ellipse,#0009,transparent 72%)"}}/>
 </div>;
};
