import React,{useEffect,useMemo} from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {SVGRenderer} from "three/addons/renderers/SVGRenderer.js";
import type {Scene} from "./CloudWalkthroughTemplate";
import {buildStoryboardWorld,disposeShot,type Shot} from "./StoryboardWorld";
import {avatarLayout,type AvatarConfig,type PresenceWindow} from "./avatar/logic";
import {immersiveLayout,cinematicFrame,interaction} from "./avatar/immersive";
import {Presenter} from "./avatar/Presenter";
import {AdventureChaseLayer} from "./avatar/AdventureChaseLayer";
import {actionPhase,chaseLayout} from "./avatar/chase";
import {isCinematicAdventure} from "./universe/office.mjs";
import {UniverseBackdrop,UniverseGrounding,isColorfulUniverse,isAdventureUniverse,isOfficeUniverse,type UniverseShot} from "./universe/UniverseBackdrop";
import catalog from "./storyboard-catalog.json";
export const STORYBOARD_IDS=new Set(catalog.map(x=>x.id));
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=(x:number)=>1-Math.pow(1-clamp(x),3);
const color=(c:string|undefined,d:string)=>c&&/^#[0-9a-f]{6}$/i.test(c)?c:d;
const keywords=/\b(const|let|async|await|return|function|class|SELECT|FROM|WHERE|for|if|import|public|static|new|true|false|List|Set|Map|String|Integer|void)\b/g;
const highlight=(line:string)=>line.split(keywords).map((w,i)=><span key={i} style={{color:i%2?"#FFCB88":"#E1F0FF"}}>{w}</span>);
const GraphicGPU:React.FC<{shot:Shot}>=({shot})=>{
 const {camera}=useThree();
 camera.position.copy(shot.camera.position);camera.quaternion.copy(shot.camera.quaternion);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=shot.camera.fov;camera.aspect=shot.camera.aspect;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();
 return <primitive object={shot.world}/>;
};

const Stage:React.FC<{scene:Scene;t:number;p:number;width:number;height:number;accent:string;secondary:string;backend?:string;unit:number;emphasis?:number}>=({scene,t,p,width,height,accent,secondary,backend,unit,emphasis=0})=>{
 const shot=useMemo(()=>buildStoryboardWorld(scene,t,p,width,height,accent,secondary),[scene,t,p,width,height,accent,secondary]);
 const markup=useMemo(()=>{
   if(backend==="webgl")return "";
   const renderer=new SVGRenderer();
   renderer.setSize(width,height);renderer.setQuality("high");renderer.render(shot.world,shot.camera);
   renderer.domElement.style.backgroundColor="transparent";
   return renderer.domElement.outerHTML;
 },[shot,width,height,backend]);
 useEffect(()=>()=>disposeShot(shot),[shot]);
 const markers=shot.markers.map(m=>{const pos=new THREE.Vector3(...m.position).project(shot.camera);return {...m,x:clamp((pos.x+1)/2,.10,.90),y:clamp((-pos.y+1)/2,.09,.92)};});
 return <div style={{position:"relative",width,height}}>
   {backend==="webgl"?<ThreeCanvas width={width} height={height} camera={{fov:43,near:.1,far:80}} gl={{alpha:true,antialias:true,preserveDrawingBuffer:true}}><GraphicGPU shot={shot}/></ThreeCanvas>:<div dangerouslySetInnerHTML={{__html:markup}}/>}
   {emphasis>.01&&<div style={{position:"absolute",left:`${(markers[0]?.x??.5)*100}%`,top:`${(markers[0]?.y??.5)*100}%`,width:unit*(68+25*(1-emphasis)),height:unit*(68+25*(1-emphasis)),transform:"translate(-50%,-50%)",borderRadius:"50%",border:`2px solid ${accent}`,boxShadow:`0 0 ${unit*22}px ${accent}`,opacity:emphasis*.75,pointerEvents:"none"}}/>}
   {markers.map((m,i)=><div key={i} style={{position:"absolute",left:`${m.x*100}%`,top:`${m.y*100}%`,transform:"translate(-50%,-50%)",maxWidth:width*.23,textAlign:"center",fontSize:unit*(scene.scene_template==="performance_analytics"?25:23),fontWeight:800,lineHeight:1.1,color:m.color,textShadow:"0 2px 7px #02060b, 0 0 12px #02060b",overflowWrap:"anywhere",background:"rgba(5,12,20,.78)",padding:`${unit*4}px ${unit*7}px`,borderRadius:unit*4}}>{m.label}</div>)}
 </div>
};
export const StoryboardScene:React.FC<{scene:Scene;brand:string;demo?:boolean;backend?:string;avatar?:AvatarConfig;windows?:PresenceWindow[];index?:number;speed?:number;universe?:UniverseShot}>=({scene,brand,demo,backend,avatar,windows=[],index=0,speed=1,universe})=>{
 const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig(),t=frame/fps;
 const p=clamp(frame/Math.max(1,scene.durationInFrames-1)),wide=width/height>1.2,unit=Math.min(width/(wide?1600:1080),height/(wide?900:1600));
 const spec=catalog.find(x=>x.id===scene.scene_template)!;
 const accent=color(scene.accent_color,spec.accent),secondary=color(scene.secondary_color,spec.secondary);
 const current={...scene,camera:scene.camera||spec.camera};
 const type=scene.scene_template,title=scene.headline_top||spec.name,subtitle=scene.headline_accent||"";
 const codeMode=type==="floating_code_studio"||type==="macro_discovery"||type==="developer_walkthrough"||type==="live_execution";
 const code=scene.code_after_lines?.length?scene.code_after_lines:scene.code_lines||[];
 const codeLines=codeMode?code.slice(0,4):[];
 let seen=0;
 const numChars=Math.floor(ease(p*1.75)*codeLines.join("").length);
 const compare=type==="technical_showdown"||type==="chaos_to_clarity";
 const win=avatar?windows.find(w=>frame>=w.start&&frame<w.end):undefined;
 const pos=win?.position,immersive=avatar?.style==="immersive";
 const action=isCinematicAdventure(universe?.style);
 const actionDir:1|-1=avatar?.position==="right"?-1:1;
 const actionBoard=action&&(!avatar||immersive||avatar.style==="none")?chaseLayout(width,height,actionPhase(scene.adventure_phase),p,actionDir,avatar?.walking!==false):undefined;
 const full=actionBoard?{avatar:actionBoard.rect,stage:actionBoard.stage,detailsLeft:actionBoard.details.left,detailsRight:actionBoard.details.right,detailsTop:actionBoard.details.top,detailsBottom:actionBoard.details.bottom,titleTop:actionBoard.details.titleTop}:pos&&immersive?immersiveLayout(width,height,pos):undefined;
 const layout=full||(pos?avatarLayout(width,height,pos):undefined);
 // Camera treatment remains continuous for the entire scene, including outside a presenter window.
 const camPos=windows[0]?.position??(index%2?"right":"left");
 const cam=cinematicFrame(frame,scene.durationInFrames,width,height,camPos,immersive&&avatar?.cinematic_camera!==false&&universe?.config.camera!==false);
 const interactionGlow=immersive&&avatar&&win?interaction(scene,frame,fps,win,win.position,avatar.gestures).amount:0;
 const stage=layout?{...layout.stage,width:Math.round(layout.stage.width),height:Math.round(layout.stage.height)}:{left:wide?0:0,top:wide?height*.09:height*.22,width:wide?Math.round(width*.57):width,height:Math.round(height*(wide?.80:codeLines.length?.50:.55))};
 const detailsTop=layout?layout.detailsTop:wide?height*.51:height*(codeLines.length?.70:.755);
 const idx=scene.words?.findIndex(w=>frame>=w.startFrame&&frame<w.endFrame)??-1, words=idx>=0?scene.words!.slice(Math.floor(idx/4)*4,Math.floor(idx/4)*4+4):[];
 const startOpacity=.83+.17*ease(p*9);
 const titleSize=unit*clamp(100-title.length*.92,56,94);
 const colorful=isColorfulUniverse(universe?.style)||isAdventureUniverse(universe?.style)||isOfficeUniverse(universe?.style);
 const bg=type==="bug_explosion"?"#26131D":type==="technical_showdown"?"#142930":type==="macro_discovery"?"#202317":"#0C293B";
 return <AbsoluteFill style={{overflow:"hidden",background:`radial-gradient(ellipse at 50% 48%,${bg} 0%,#08131F 48%,#03070D 100%)`,fontFamily:"Noto Sans Devanagari, Arial, sans-serif",color:"#F4F8FC"}}>
   <div style={{position:"absolute",inset:0,opacity:idx>=0?.47:.35,background:`radial-gradient(ellipse at ${45+Math.sin(t*.7)*9}% 48%,${accent}27,transparent 44%)`}}/>
   <AbsoluteFill style={{transform:`translate(${cam.x}px,${cam.y}px) scale(${cam.scale})`}}><UniverseBackdrop shot={universe}/></AbsoluteFill>
   {(!universe||universe.config.style==="off")&&<>
   {/* sparse moving particles, animation driven solely by frame */}
   {Array.from({length:16},(_,i)=><span key={i} style={{position:"absolute",left:`${(i*37.17)%100}%`,top:`${((i*19.21-t*(1+i%3))%100+100)%100}%`,width:unit*(2+i%3),height:unit*(2+i%3),background:i%3?accent:secondary,borderRadius:"50%",opacity:.14+i%3*.06}}/>)}
   </>}
   <div style={{position:"absolute",top:height*.043,left:width*.062,right:width*.09,display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:unit*23,fontWeight:750,color:colorful?"#EEF6FF":"#B9CCD9",textShadow:colorful?"0 2px 8px #000":"none",letterSpacing:1.2,zIndex:4}}>
      <span><b style={{color:accent}}>◆</b> {brand}</span>{demo&&<span style={{color:"#A5B4C4",fontSize:unit*20}}>STORYBOARD DEMO</span>}
   </div>
   <div style={{position:"absolute",left:layout?width*.062:wide?width*.59:width*.062,right:width*.09,top:layout?layout.titleTop:wide?height*.19:height*.10,zIndex:5,transform:`translateY(${unit*18*(1-ease(p*10))}px)`,opacity:startOpacity}}>
      <div style={{width:unit*70,height:unit*5,background:accent,marginBottom:unit*14}}/>
      <div style={{fontSize:layout?Math.min(titleSize,height*(wide?.075:.040)):titleSize,fontWeight:900,lineHeight:1.025,letterSpacing:-unit*2.9,overflowWrap:"anywhere",textShadow:"0 5px 22px #0009"}}>{title}</div>
      {subtitle&&subtitle!==title&&<div style={{fontSize:unit*(layout?.82:1)*clamp(53-subtitle.length*.30,31,49),lineHeight:1.18,fontWeight:750,color:accent,marginTop:unit*12,overflowWrap:"anywhere",textShadow:colorful?"0 2px 12px #001021,0 1px 3px #001021":"none"}}>{subtitle}</div>}
   </div>
   <AbsoluteFill style={{transform:`translate(${cam.x}px,${cam.y}px) scale(${cam.scale})`,pointerEvents:"none"}}>
   <div style={{position:"absolute",...stage,opacity:.85+.15*ease(p*10),transform:`scale(${.97+.03*ease(p*8)})`,overflow:"hidden",background:colorful?"radial-gradient(ellipse at center,#0A173A78, #0A173A20 57%,transparent 76%)":"transparent",filter:colorful?"drop-shadow(0px 3px 6px #00112999)":"none",maskImage:"linear-gradient(transparent,black 9%,black 94%,transparent)"}}>
      <Stage scene={current} t={t} p={p} width={stage.width} height={stage.height} accent={accent} secondary={secondary} backend={backend} unit={unit} emphasis={interactionGlow}/>
   </div>
   {avatar&&pos&&layout&&!immersive&&<UniverseGrounding shot={universe} rect={layout.avatar}/>}
   {avatar&&pos&&layout&&!(action&&immersive)&&<Presenter scene={scene} config={avatar} position={pos} rect={layout.avatar} speed={speed} window={win} universeStyle={universe?.style} grounding={universe?.config.grounding!==false}/>}
   {action&&<AdventureChaseLayer scene={scene} avatar={avatar} window={win} speed={speed} grounding={universe?.config.grounding!==false} particles={universe?.config.particles!==false}/>}
   </AbsoluteFill>
   <div style={{position:"absolute",left:full?full.detailsLeft:layout?(wide?(layout.stage.left+width*.02):pos==="corner"?width*.36:width*.062):wide?width*.59:width*.062,right:full?full.detailsRight:layout&&wide?width-layout.stage.left-layout.stage.width+width*.02:width*.09,top:detailsTop,bottom:layout?layout.detailsBottom:height*.16,zIndex:6,display:"flex",flexDirection:"column",justifyContent:"flex-start",gap:unit*12,textShadow:colorful?"0 2px 9px #020B1B,0 1px 2px #020B1B":"none"}}>
    {!!codeLines.length&&<div style={{fontFamily:"monospace",fontSize:unit*(layout?.86:1)*clamp(codeLines.some(x=>x.length>40)?27:33,23,33),fontWeight:600,lineHeight:1.19,textShadow:"0 2px 7px #000",background:"linear-gradient(90deg,#06121be8,transparent)",borderLeft:`${unit*4}px solid ${accent}`,padding:`${unit*9}px ${unit*15}px`,overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>
      {codeLines.map((line,i)=>{const shown=line.slice(0,Math.max(0,numChars-seen));seen+=line.length;return <div key={i}><span style={{color:"#627C90",fontWeight:400}}>{i+1} </span>{highlight(shown)}{i===codeLines.length-1&&p<.7&&Math.floor(t*3)%2===0&&<span style={{color:accent}}>▌</span>}</div>})}
    </div>}
    {type==="live_execution"&&!!scene.terminal_output?.length&&<div style={{fontSize:unit*25,fontWeight:750,color:accent,whiteSpace:"pre-wrap",lineHeight:1.22,overflowWrap:"anywhere"}}>SIMULATED · {scene.terminal_output[0]}</div>}
    {compare&&(scene.compare_bad_title||scene.compare_good_title)&&<div style={{display:"flex",justifyContent:"space-between",gap:unit*24,fontSize:unit*36,lineHeight:1.1,fontWeight:800}}>
       <div style={{flex:1,minWidth:0,color:secondary}}>{scene.compare_bad_title}<div style={{fontSize:unit*28,color:"#CED9E2",marginTop:unit*6}}>{scene.compare_bad_stat}</div></div>
       <div style={{flex:1,minWidth:0,textAlign:"right",color:accent}}>{scene.compare_good_title}<div style={{fontSize:unit*28,color:"#E6F8F2",marginTop:unit*6}}>{scene.compare_good_stat}</div></div>
    </div>}
    {type==="performance_analytics"&&<div style={{fontSize:unit*23,fontWeight:750,color:"#B5C5CF"}}>{scene.is_illustrative_data!==false?"ILLUSTRATIVE DATA":""}</div>}
    {type==="developer_walkthrough"&&!!scene.nodes?.length&&<div style={{display:"flex",justifyContent:"space-between",fontSize:unit*27,fontWeight:750,gap:unit*12}}>{scene.nodes.slice(0,3).map((n,i)=><span key={n.id} style={{color:i%2?secondary:accent}}>{n.label}{i<Math.min(3,scene.nodes!.length)-1?" →":""}</span>)}</div>}
    {!codeLines.length&&!compare&&type!=="performance_analytics"&&scene.visual_focus&&<div style={{fontSize:unit*34,lineHeight:1.15,fontWeight:650,color:"#BDE0EF",overflowWrap:"anywhere"}}>{scene.visual_focus}</div>}
   </div>
   {!!words.length&&<div style={{position:"absolute",left:width*.075,right:width*.105,bottom:height*.078,zIndex:8,fontSize:unit*43,fontWeight:900,lineHeight:1.12,textAlign:"center",display:"flex",flexWrap:"wrap",justifyContent:"center",gap:unit*12,textShadow:colorful?"0 2px 5px #000,0 3px 14px #172030":"0 3px 10px #000"}}>{words.map((w,i)=><span key={i} style={{color:Math.floor(idx/4)*4+i===idx?accent:"#F7FAFF"}}>{w.word}</span>)}</div>}
   <div style={{position:"absolute",left:width*.062,right:width*.09,bottom:height*.038,height:unit*3,background:"#2A3A47"}}><div style={{height:"100%",width:`${p*100}%`,background:accent}}/></div>
 </AbsoluteFill>
};
