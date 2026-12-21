import React,{useEffect,useMemo,useLayoutEffect} from "react";
import {useCurrentFrame,useVideoConfig,Img,staticFile,delayRender,continueRender,cancelRender} from "remotion";
import {SVGRenderer} from "three/addons/renderers/SVGRenderer.js";
import {futuristicAsset,futuristicFrame} from "./logic";
import {mentorPose,mentorDraw,paintMentor,MENTOR_CANVAS,mouthNames,type MouthTextures,createTextureWorkspace,type TextureWorkspace} from "./mentor";
import {buildAvatarWorld} from "./world";
import {disposeShot} from "../StoryboardWorld";
import type {AvatarConfig,AvatarPlacement,Rect,SpeechScene,PresenceWindow} from "./logic";
import {ImmersivePresenter} from "./ImmersivePresenter";
const CartoonPresenter:React.FC<{scene:SpeechScene;config:AvatarConfig;position:AvatarPlacement;rect:Rect;speed:number}>=({scene,config,position,rect,speed})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig();
 const w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
 const shot=useMemo(()=>buildAvatarWorld(scene,frame,fps,speed,config,position,w,h),[scene,frame,fps,speed,config,position,w,h]);
 const markup=useMemo(()=>{const r=new SVGRenderer();r.setSize(w,h);r.setQuality("high");r.render(shot.world,shot.camera);r.domElement.style.backgroundColor="transparent";return r.domElement.outerHTML;},[shot,w,h]);
 useEffect(()=>()=>disposeShot(shot),[shot]);
 const enter=Math.min(1,frame/Math.max(1,fps*.18));
 return <div style={{position:"absolute",...rect,zIndex:5,opacity:.75+.25*enter,transform:`translateY(${(1-enter)*15}px)`,pointerEvents:"none",background:"radial-gradient(ellipse at 50% 48%,#307B9B22,transparent 69%)",overflow:"hidden"}} dangerouslySetInnerHTML={{__html:markup}}/>;
}


const FuturisticPresenter:React.FC<{scene:SpeechScene;config:AvatarConfig;position:AvatarPlacement;rect:Rect;speed:number}>=({scene,config,rect,speed})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig();
 const index=futuristicFrame(scene,frame,fps,speed,config),size=Math.min(rect.width,rect.height);
 return <div style={{position:"absolute",left:rect.left+(rect.width-size)/2,top:rect.top+(rect.height-size)/2,width:size,height:size,zIndex:5,pointerEvents:"none",overflow:"hidden",borderRadius:size*.055,boxShadow:"0 0 28px #39C7EF26"}}><Img src={staticFile(futuristicAsset(index))} style={{width:"100%",height:"100%",objectFit:"contain"}}/></div>;
}
const RiggedPresenter:React.FC<{scene:SpeechScene;config:AvatarConfig;position:AvatarPlacement;rect:Rect;speed:number}>=({scene,config,position,rect,speed})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig();
 const [texture,setTexture]=React.useState<{image:HTMLImageElement;mouths:MouthTextures}|null>(null);
 const [handle]=React.useState(()=>delayRender("Load mentor textures"));
 const canvas=React.useRef<HTMLCanvasElement>(null);
 const workspace=React.useRef<TextureWorkspace|null>(null);
 const released=React.useRef(false);const release=()=>{if(!released.current){released.current=true;continueRender(handle)}};
 useEffect(()=>{let alive=true;const load=(path:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error("Mentor texture unavailable: "+path));image.src=staticFile(path)});
 Promise.all([load("avatar/rigged/texture.png"),...mouthNames.map(n=>load("avatar/rigged/mouth/"+n+".png"))]).then(([image,...mouths])=>{if(alive)setTexture({image,mouths:Object.fromEntries(mouthNames.map((n,i)=>[n,mouths[i]])) as MouthTextures})}).catch(e=>{if(alive)cancelRender(e)});
 return ()=>{alive=false;release()}},[handle]);
 const draw=useMemo(()=>mentorDraw(mentorPose(scene,frame,fps,speed,config,position)),[scene,frame,fps,speed,config,position]);
 useLayoutEffect(()=>{if(texture&&canvas.current){const ctx=canvas.current.getContext("2d");if(!ctx){cancelRender(Error("Canvas unavailable"));return}if(!workspace.current)workspace.current=createTextureWorkspace();paintMentor(ctx,texture.image,draw,texture.mouths,workspace.current);release()}},[draw,texture,handle]);
 const scale=Math.min(rect.width/MENTOR_CANVAS.width,rect.height/MENTOR_CANVAS.height),w=MENTOR_CANVAS.width*scale,h=MENTOR_CANVAS.height*scale;
 return <canvas ref={canvas} width={MENTOR_CANVAS.width} height={MENTOR_CANVAS.height} style={{position:"absolute",left:rect.left+(rect.width-w)/2,top:rect.top+(rect.height-h)/2,width:w,height:h,zIndex:5,pointerEvents:"none"}}/>;
};
export const Presenter:React.FC<{scene:SpeechScene;config:AvatarConfig;position:AvatarPlacement;rect:Rect;speed:number;window?:PresenceWindow;universeStyle?:string;grounding?:boolean}>=(props)=>props.config.style==="immersive"?<ImmersivePresenter {...props}/>:props.config.style==="rigged"?<RiggedPresenter {...props}/>:props.config.style==="futuristic"?<FuturisticPresenter {...props}/>:<CartoonPresenter {...props}/>;
