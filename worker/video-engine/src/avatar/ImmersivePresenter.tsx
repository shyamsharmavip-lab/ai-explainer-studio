import React,{useEffect,useLayoutEffect} from "react";
import {useCurrentFrame,useVideoConfig,staticFile,delayRender,continueRender,cancelRender} from "remotion";
import {mentorDraw,paintMentor,MENTOR_CANVAS,mouthNames,type MouthTextures,createTextureWorkspace,type TextureWorkspace} from "./mentor";
import {wardrobeFor,walkPose,immersiveMentorPose} from "./immersive";
import type {GaitPose} from "./chase";
import type {MentorPose} from "./mentor";
import type {AvatarConfig,AvatarPlacement,Rect,SpeechScene,PresenceWindow} from "./logic";
const W=720,H=1330,LEG_W=340,LEG_H=635,WAIST=584,LEG_X=1.37;
const load=(p:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error("Presenter asset unavailable: "+p));image.src=staticFile(p)});
function tintJacket(img:HTMLImageElement,hex:string){
 const c=document.createElement("canvas");c.width=img.width;c.height=img.height;
 const ctx=c.getContext("2d")!;ctx.drawImage(img,0,0);
 const data=ctx.getImageData(0,0,c.width,c.height),v=data.data;
 const target=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),lum=target[0]*.2126+target[1]*.7152+target[2]*.0722;
 for(let i=0;i<v.length;i+=4){
  const y=Math.floor(i/4/c.width);const r=v[i],g=v[i+1],b=v[i+2];
  if(y<225||!v[i+3]||b<r+6||b<g+3)continue;
  const factor=Math.min(.9,(b-r-6)/24)*Math.min(1,(y-225)/35),light=r*.2126+g*.7152+b*.0722;
  for(let ch=0;ch<3;ch++)v[i+ch]=v[i+ch]*(1-factor)+Math.min(255,light*target[ch]/Math.max(lum,1))*factor;
 }
 ctx.putImageData(data,0,0);return c;
}
function paintLeg(ctx:CanvasRenderingContext2D,image:HTMLImageElement,side:number,foot:{x:number;lift:number},root:number,bob:number){
 const x=(W-LEG_W*LEG_X)/2+root,y=WAIST+bob;
 const delta=(z:number)=>{
  const u=Math.max(0,Math.min(1,(z/LEG_H-.12)/.82));
  return {x:foot.x*u/LEG_X+(side===0?-1:1)*Math.sin(Math.PI*u)*foot.lift*.19,y:(-foot.lift-bob)*u};
 };
 for(let top=0;top<LEG_H;top+=16){
  const bottom=Math.min(LEG_H,top+16),a=delta(top),b=delta(bottom),dy=bottom-top,sx=side*LEG_W/2,sw=LEG_W/2;
  ctx.save();ctx.translate(x,y);ctx.scale(LEG_X,1);ctx.transform(1,0,(b.x-a.x)/dy,1+(b.y-a.y)/dy,a.x-(b.x-a.x)*top/dy,a.y-(b.y-a.y)*top/dy);
  ctx.drawImage(image,sx,top,sw,dy,sx,top,sw,dy);ctx.restore();
 }
}
type Props={scene:SpeechScene;config:AvatarConfig;position:AvatarPlacement;rect:Rect;speed:number;window?:PresenceWindow;universeStyle?:string;grounding?:boolean;action?:{gait:GaitPose;pose:MentorPose}};
export const ImmersivePresenter:React.FC<Props>=({scene,config,position,rect,speed,window,universeStyle,grounding=true,action})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig(),outfit=wardrobeFor(universeStyle,config.outfit);
 const [assets,setAssets]=React.useState<{texture:HTMLImageElement;legs:HTMLImageElement;mouths:MouthTextures}|null>(null);
 const [handle]=React.useState(()=>delayRender("Load immersive mentor assets"));
 const released=React.useRef(false),canvas=React.useRef<HTMLCanvasElement>(null),work=React.useRef<TextureWorkspace|null>(null),upper=React.useRef<HTMLCanvasElement|null>(null);
 const release=()=>{if(!released.current){released.current=true;continueRender(handle)}};
 const [tinted,setTinted]=React.useState<HTMLCanvasElement|null>(null);
 useEffect(()=>{let active=true;
 Promise.all([load("avatar/rigged/texture.png"),load("avatar/immersive/"+outfit.trousers+".png"),...mouthNames.map(n=>load("avatar/rigged/mouth/"+n+".png"))]).then(([texture,legs,...mouths])=>{if(active){setTinted(tintJacket(texture,outfit.jacket));setAssets({texture,legs,mouths:Object.fromEntries(mouthNames.map((n,i)=>[n,mouths[i]])) as MouthTextures})}}).catch(e=>{if(active)cancelRender(e)});
 return ()=>{active=false;release()}},[handle,outfit.trousers,outfit.jacket]);
 const win=window||{start:0,end:scene.durationInFrames,sceneIndex:0,position};
 const gait=action?.gait??walkPose(frame,fps,win,position,config.walking!==false);
 useLayoutEffect(()=>{
 if(!assets||!tinted||!canvas.current)return;
 const ctx=canvas.current.getContext("2d");if(!ctx){cancelRender(Error("Canvas unavailable"));return}
 if(!upper.current){upper.current=document.createElement("canvas");upper.current.width=MENTOR_CANVAS.width;upper.current.height=MENTOR_CANVAS.height;work.current=createTextureWorkspace()}
 const torso=upper.current.getContext("2d")!;
 // The original face/viseme atlas remains unchanged; tint is isolated to jacket pixels.
 paintMentor(torso,tinted,mentorDraw(action?.pose??immersiveMentorPose(scene,frame,fps,speed,config,position,win)),assets.mouths,work.current!);
 ctx.clearRect(0,0,W,H);
 if(grounding){ctx.save();ctx.translate(W/2+gait.root,WAIST+LEG_H-3);ctx.scale(1,.15);const shadow=ctx.createRadialGradient(0,0,10,0,0,205);shadow.addColorStop(0,"#020713B0");shadow.addColorStop(1,"#02071300");ctx.fillStyle=shadow;ctx.fillRect(-205,-205,410,410);ctx.restore();}
 paintLeg(ctx,assets.legs,0,gait.left,gait.root,gait.bob);paintLeg(ctx,assets.legs,1,gait.right,gait.root,gait.bob);
 ctx.drawImage(upper.current,(W-MENTOR_CANVAS.width)/2+gait.root,9+gait.bob);release();
 },[frame,fps,speed,config,position,assets,tinted,grounding,scene,win,gait,action]);
 const scale=Math.min(rect.width/W,rect.height/H),w=W*scale,h=H*scale;
 return <canvas ref={canvas} width={W} height={H} style={{position:"absolute",left:rect.left+(rect.width-w)/2,top:rect.top+rect.height-h,width:w,height:h,zIndex:5,pointerEvents:"none"}}/>;
};
