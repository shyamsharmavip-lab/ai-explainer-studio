import React, {useMemo} from "react";
import {ThreeCanvas} from "@remotion/three";
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing} from "remotion";
import * as THREE from "three";
import {useThree} from "@react-three/fiber";
import type {Scene} from "./CloudWalkthroughTemplate";
import {UniverseBackdrop,type UniverseShot} from "./universe/UniverseBackdrop";
import {SoftwareWorld} from "./SoftwareWorld";

const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const col=(v:string|undefined, fallback:string)=>v && /^#[\da-fA-F]{6}$/.test(v)?v:fallback;
const ease=(p:number)=>1-Math.pow(1-clamp(p,0,1),3);
type Vec=[number,number,number];
const keyword=/\b(const|let|async|await|return|function|class|SELECT|FROM|WHERE|for|if|import|public|static|new|true|false)\b/g;
const tokens=(line:string)=>line.split(keyword).map((v,i)=><span key={i} style={{color:i%2?"#FFB56B":"#DCEFFF"}}>{v}</span>);

const Camera:React.FC<{t:number;kind:string;progress:number;wide:boolean}> = ({t,kind,progress,wide})=>{
  const {camera}=useThree();
  const radius=(wide?7.5:8.5)+(kind==="dolly"?1.4*(1-progress):kind==="reveal"?-1.0*(1-progress):0);
  const angle=kind==="static"?0:kind==="track"?.35*Math.sin(progress*Math.PI):kind==="macro"?.14: .24*Math.sin(t*.55);
  camera.position.set(Math.sin(angle)*radius, 2.5+(kind==="reveal"?1.3*(1-progress):0), Math.cos(angle)*radius);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  return null;
};
const NodeMesh:React.FC<{pos:Vec;color:string;kind:string;t:number;scale?:number}> = ({pos,color,kind,t,scale=1})=>
  <group position={pos} rotation={[0,.15*Math.sin(t*1.3),0]} scale={scale}>
    {kind==="database"?<mesh><cylinderGeometry args={[.66,.66,1.1,32]}/><meshStandardMaterial color={color} metalness={.65} roughness={.27}/></mesh>:
      <mesh><boxGeometry args={[1.3,1.05,.75]}/><meshStandardMaterial color="#203249" roughness={.27} metalness={.62}/></mesh>}
    <mesh position={[0,0,.4]}><boxGeometry args={[1.13,.8,.035]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.45} metalness={.4}/></mesh>
    {[0,1,2].map(i=><mesh key={i} position={[-.39+i*.39,-.62,0]}><boxGeometry args={[.18,.1,.8]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.7}/></mesh>)}
  </group>;

const LinkMesh:React.FC<{from:Vec;to:Vec;color:string;t:number;index:number}> = ({from,to,color,t,index})=>{
  const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to);
  const direction=b.clone().sub(a), length=direction.length();
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize());
  const middle=a.clone().add(b).multiplyScalar(.5);
  const fraction=((t*.65+index*.21)%1+1)%1;
  const packet=a.clone().lerp(b,fraction);
  return <group>
    <mesh position={middle} quaternion={q}><cylinderGeometry args={[.025,.025,length,8]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.8}/></mesh>
    <mesh position={packet}><sphereGeometry args={[.10,12,8]}/><meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={2}/></mesh>
  </group>;
};
const World:React.FC<{scene:Scene;t:number;progress:number;wide:boolean;accent:string;secondary:string}> = ({scene,t,progress,wide,accent,secondary})=>{
  const mode=scene.scene_template;
  const graph=["connected_arch","er_diagram","test_pipeline","cinematic_flow","orbital"].includes(mode)&&!!scene.nodes?.length;
  const nodes=(scene.nodes||[]).slice(0,4);
  const positions:Vec[]=nodes.map((_,i)=>[ (i-(nodes.length-1)/2)*1.6, .2+Math.sin(i*1.7)*.57, i%2?.35:-.3 ]);
  const bars=(scene.chart_bars||[]).slice(0,5);
  const max=Math.max(1,...bars.map(b=>b.value));
  return <>
    <Camera t={t} kind={scene.camera||"orbit"} progress={progress} wide={wide}/>
    <ambientLight intensity={1.3}/>
    <directionalLight position={[3,5,5]} color="#cceaff" intensity={3}/>
    <pointLight position={[-3,1,2]} color={accent} intensity={24} distance={9}/>
    <pointLight position={[3,0,-3]} color={secondary} intensity={18} distance={9}/>
    <gridHelper args={[24,24,"#254258","#10263b"]} position={[0,-1.7,0]}/>
    {graph?<group position={[0,.2,0]}>
      {(scene.edges||[]).map((e,i)=>{const a=nodes.findIndex(n=>n.id===e.from_id),b=nodes.findIndex(n=>n.id===e.to_id);return a>=0&&b>=0&&a!==b?<LinkMesh key={i} from={positions[a]} to={positions[b]} color={accent} t={t} index={i}/>:null;})}
      {nodes.map((n,i)=><NodeMesh key={n.id} pos={positions[i]} color={col(n.color,accent)} kind={/database|storage/i.test(n.label)?"database":"service"} t={t} scale={.6+.4*ease(progress*6-i*.4)}/>)}
    </group>:mode==="bar_chart"&&bars.length?<group position={[0,-1.6,0]}>
      {bars.map((b,i)=>{const height=Math.max(.08,2.8*clamp(b.value/max,0,1)*ease(progress*4-i*.3));return <mesh key={i} position={[(i-(bars.length-1)/2)*1.15,height/2,0]}><boxGeometry args={[.83,height,.85]}/><meshStandardMaterial color={col(b.color,accent)} metalness={.55} roughness={.25}/></mesh>;})}
    </group>:mode==="code_diff"||mode==="floating_code"?<group rotation={[0,.1*Math.sin(t),0]}>
      {[0,1,2].map(i=><group key={i} position={[(i-1)*.35,(i-1)*.35,-i*.55]}>
        <mesh><boxGeometry args={[4.35,2.35,.13]}/><meshStandardMaterial color="#132944" metalness={.4} roughness={.3}/></mesh>
        <mesh position={[0,0,.08]}><planeGeometry args={[4.1,2.12]}/><meshStandardMaterial color="#0c1928" roughness={.5}/></mesh>
        {Array.from({length:6},(_,j)=><mesh key={j} position={[-.6+(j%2)*.22,.7-j*.28,.1]}><boxGeometry args={[1.2+(j%3)*.48,.08,.045]}/><meshStandardMaterial color={j===2&&mode==="code_diff"?"#52e8a3":j%2?secondary:accent} emissive={j%2?secondary:accent} emissiveIntensity={.35}/></mesh>)}
      </group>)}
    </group>:mode==="dynamic_compare"?<group>
      <NodeMesh pos={[-1.6,0,0]} color="#ff526b" kind="service" t={t} scale={1.25}/>
      <NodeMesh pos={[1.6,0,0]} color="#38e1a0" kind="service" t={t} scale={1.25}/>
      <LinkMesh from={[-1.6,0,0]} to={[1.6,0,0]} color={accent} t={t} index={0}/>
    </group>:<group rotation={[.12,t*.3,0]}>
      <mesh rotation={[Math.PI/5,0,.3]}><icosahedronGeometry args={[1.25,1]}/><meshStandardMaterial color={accent} metalness={.7} roughness={.2} emissive={accent} emissiveIntensity={.18}/></mesh>
      {[0,1,2].map(i=><mesh key={i} rotation={[Math.PI/2+i*.38,.2,i*.52]}><torusGeometry args={[1.75+i*.31,.026,10,72]}/><meshStandardMaterial color={i%2?secondary:accent} emissive={i%2?secondary:accent} emissiveIntensity={.8}/></mesh>)}
      {Array.from({length:8},(_,i)=>{const a=i*Math.PI/4+t*.6;const r=mode==="exploded_view"?1.8+progress*.64:2.1;return <mesh key={i} position={[Math.cos(a)*r,Math.sin(a*2)*.47,Math.sin(a)*r]} rotation={[a,0,a]}><boxGeometry args={[.24,.24,.24]}/><meshStandardMaterial color={secondary} emissive={secondary} emissiveIntensity={.5} metalness={.45}/></mesh>;})}
    </group>}
  </>;
};

export const CinematicScene:React.FC<{scene:Scene;brand:string;demo?:boolean;backend?:string;universe?:UniverseShot}> = ({scene,brand,demo,backend,universe})=>{
  const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig();
  const t=frame/fps, progress=clamp(frame/Math.max(1,scene.durationInFrames),0,1);
  const wide=width/height>1.2, unit=Math.min(width/1080,height/1600);
  const accent=col(scene.accent_color,"#35D9FF"),secondary=col(scene.secondary_color,"#FF9861");
  const title=scene.headline_top||scene.headline_accent||"TECH EXPLAINED";
  const subtitle=scene.headline_accent&&scene.headline_accent!==title?scene.headline_accent:"";
  const code=scene.scene_template==="code_diff"?(scene.code_after_lines||scene.code_lines||[]):scene.code_lines||[];
  const visibleChars=Math.floor(ease(progress*1.7)*code.join("").length);
  let chars=0;
  const top=wide?.12:.15, stageTop=wide?.21:.28, stageHeight=wide?.46:.40;
  const active=scene.words?.findIndex(w=>frame>=w.startFrame&&frame<w.endFrame)??-1;
  const chunk=active>=0?scene.words!.slice(Math.floor(active/4)*4,Math.floor(active/4)*4+4):[];
  const headlineSize=unit*clamp(86-title.length*.76,43,78);
  const graph=["connected_arch","er_diagram","test_pipeline","cinematic_flow","orbital"].includes(scene.scene_template);
  return <AbsoluteFill style={{background:"radial-gradient(ellipse at 50% 43%,#162e43 0%,#08131f 47%,#04080e 100%)",color:"#f4f8fb",fontFamily:"Noto Sans Devanagari, Arial, sans-serif",overflow:"hidden"}}>
    <UniverseBackdrop shot={universe}/>
    <div style={{position:"absolute",top:height*.045,left:width*.065,right:width*.085,display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:unit*24,fontWeight:700,color:"#AFC3CF",letterSpacing:1.6}}><span><span style={{color:accent}}>◆</span> {brand}</span><span style={{color:accent}}>{scene.phase||"EXPLAIN"}</span></div>
    <div style={{position:"absolute",top:height*top,left:width*.065,right:width*.10,opacity:interpolate(frame,[0,Math.max(1,fps*.25)],[.82,1],{extrapolateRight:"clamp"}),transform:`translateY(${(1-ease(progress*8))*unit*16}px)`,zIndex:3}}>
      <div style={{fontSize:headlineSize,fontWeight:900,letterSpacing:-unit*2,lineHeight:1.05,overflowWrap:"anywhere"}}>{title}</div>
      {subtitle&&<div style={{fontSize:unit*clamp(55-subtitle.length*.38,31,54),lineHeight:1.12,fontWeight:800,color:accent,marginTop:unit*12,overflowWrap:"anywhere"}}>{subtitle}</div>}
    </div>
    <div style={{position:"absolute",top:height*stageTop,left:0,width,height:Math.round(height*stageHeight),overflow:"hidden",maskImage:"linear-gradient(transparent 0%,black 11%,black 86%,transparent 100%)"}}>
      {backend==="software" ? <SoftwareWorld scene={scene} time={t} progress={progress} width={width} height={Math.round(height*stageHeight)} accent={accent} secondary={secondary}/> : <ThreeCanvas width={width} height={Math.round(height*stageHeight)} camera={{fov:43,near:.1,far:100}} gl={{alpha:true,antialias:true,preserveDrawingBuffer:true}}>
        <World scene={scene} t={t} progress={progress} wide={wide} accent={accent} secondary={secondary}/>
      </ThreeCanvas>}

    </div>
    <div style={{position:"absolute",top:height*(wide?.67:.665),left:width*.065,right:width*.09,bottom:height*.19,display:"flex",flexDirection:"column",justifyContent:"center",gap:unit*9,zIndex:4}}>
      {(scene.scene_template==="floating_code"||scene.scene_template==="code_diff")&&<div style={{fontFamily:"monospace",fontSize:unit*clamp(code.some(l=>l.length>43)?25:31,22,31),lineHeight:1.2,background:"#06111ae8",borderLeft:`4px solid ${accent}`,padding:unit*14,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>
        {scene.scene_template==="code_diff"&&!!scene.code_before_lines?.length&&<div style={{color:"#ff7886",fontSize:unit*20,marginBottom:unit*5}}>− {scene.code_before_lines[0]}</div>}
        {code.slice(0,5).map((line,i)=>{const shown=line.slice(0,Math.max(0,visibleChars-chars));chars+=line.length;return <div key={i}><span style={{color:"#718b9f"}}>{i+1} </span>{tokens(shown)}</div>;})}
        {scene.terminal_output?.length&&<div style={{fontSize:unit*19,color:"#6af0b4",marginTop:unit*5}}>SIMULATED · {scene.terminal_output[0]}</div>}
      </div>}
      {graph&&!!scene.nodes?.length&&<div style={{display:"flex",alignItems:"start",justifyContent:"space-between",gap:unit*8}}>{scene.nodes.slice(0,4).map((n,i)=><div key={n.id} style={{flex:1,minWidth:0,borderTop:`3px solid ${col(n.color,accent)}`,paddingTop:unit*10,fontSize:unit*29,fontWeight:700,overflowWrap:"anywhere"}}><span style={{color:col(n.color,accent)}}>{String(i+1).padStart(2,"0")}</span> {n.label}<div style={{fontSize:unit*23,color:"#9eb7c8",fontWeight:400}}>{n.sublabel}</div></div>)}</div>}
      {graph&&!!scene.edges?.length&&<div style={{fontSize:unit*19,color:"#a9bfd1",lineHeight:1.25}}>{scene.edges.slice(0,3).map((e,i)=>{const a=scene.nodes?.find(n=>n.id===e.from_id),b=scene.nodes?.find(n=>n.id===e.to_id);return a&&b?<span key={i} style={{marginRight:unit*12}}>{a.label} → {b.label}{e.label?" · "+e.label:""}</span>:null;})}</div>}
      {scene.scene_template==="bar_chart"&&<><div style={{display:"flex",justifyContent:"space-between",gap:unit*8}}>{scene.chart_bars?.slice(0,5).map(b=><div key={b.label} style={{flex:1,fontSize:unit*24,overflowWrap:"anywhere"}}><strong style={{color:col(b.color,accent)}}>{b.value} {b.unit}</strong><div>{b.label}</div></div>)}</div><div style={{fontSize:unit*18,color:"#9eb7c8"}}>ILLUSTRATIVE DATA</div></>}
      {scene.scene_template==="dynamic_compare"&&<div style={{display:"flex",justifyContent:"space-between",gap:unit*30,fontSize:unit*29,fontWeight:700}}><div style={{color:"#FF6E81"}}>{scene.compare_bad_title}<div style={{color:"#fff"}}>{scene.compare_bad_stat}</div></div><div style={{color:"#53E6AA",textAlign:"right"}}>{scene.compare_good_title}<div style={{color:"#fff"}}>{scene.compare_good_stat}</div></div></div>}
      {!code.length&&!scene.nodes?.length&&!scene.chart_bars?.length&&scene.scene_template!=="dynamic_compare"&&scene.visual_focus&&<div style={{fontSize:unit*31,color:"#b7d2e2",fontWeight:600}}>{scene.visual_focus}</div>}
    </div>
    {!!chunk.length&&<div style={{position:"absolute",bottom:height*.085,left:width*.075,right:width*.105,textAlign:"center",fontSize:unit*39,fontWeight:800,display:"flex",flexWrap:"wrap",justifyContent:"center",gap:unit*11,textShadow:"0 3px 9px #000",zIndex:7}}>{chunk.map((w,i)=><span key={i} style={{color:Math.floor(active/4)*4+i===active?accent:"#fff"}}>{w.word}</span>)}</div>}
    {demo&&<div style={{position:"absolute",bottom:height*.038,left:width*.065,color:"#9eb7c8",fontSize:unit*20}}>DEMO · illustrative scene data</div>}
    <div style={{position:"absolute",bottom:height*.035,left:width*.065,right:width*.065,height:2,background:"#203747"}}><div style={{height:"100%",width:`${progress*100}%`,background:accent}}/></div>
  </AbsoluteFill>;
};
