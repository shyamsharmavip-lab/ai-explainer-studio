// Browser-independent proof render of the SAME Three.js worlds and avatar layout.
// Production still runs Remotion; this is a deliberately independent test harness.
import fs from "node:fs";
import {renderUniverse,transitionState} from "../src/universe/render.mjs";
import {isAdventure,adventurePhase} from "../src/universe/adventure.mjs";
import {colorfulFrame} from "../src/universe/colorful.mjs";
import {execFileSync} from "node:child_process";
import path from "node:path";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {buildSync} from "esbuild";
import {SVGRenderer} from "three/addons/renderers/SVGRenderer.js";
const require=createRequire(import.meta.url),base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const modules=path.join(base,"examples",".avatar-preview-runtime-"+process.pid+".cjs");
buildSync({stdin:{contents:'export * from "./src/avatar/logic";export * from "./src/avatar/mentor";export * from "./src/avatar/world";export * from "./src/StoryboardWorld";',resolveDir:base,loader:"ts"},bundle:true,platform:"node",format:"cjs",external:["three"],outfile:modules});
const {avatarWindows,avatarWindowAt,avatarLayout,placement,buildAvatarWorld,buildStoryboardWorld,disposeShot,futuristicFrame,futuristicAsset,mentorPose,mentorDraw,MENTOR_CANVAS}=require(modules);
fs.unlinkSync(modules);
// Minimal SVG element tree, only used by Three.js SVGRenderer.
class Element{
 constructor(name){this.name=name;this.attributes={};this.childNodes=[];this.style={};}
 setAttribute(n,v){this.attributes[n]=String(v)}
 appendChild(n){this.childNodes.push(n)}
 removeChild(n){this.childNodes.splice(this.childNodes.indexOf(n),1)}
 get outerHTML(){return '<'+this.name+' '+Object.entries(this.attributes).map(([k,v])=>k+'="'+v.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'"').join(' ')+'>'+this.childNodes.map(n=>n.outerHTML).join('')+'</'+this.name+'>';}
}
globalThis.document={createElementNS:(_,n)=>new Element(n)};
const args=process.argv.slice(2);const manifest=JSON.parse(fs.readFileSync(args[0],"utf8")).plan,out=args[1];fs.mkdirSync(out,{recursive:true});
const width=manifest.width,height=manifest.height,fps=manifest.fps;
const universeCatalog=JSON.parse(fs.readFileSync(path.join(base,"src/universe/catalog.json"),"utf8"));
// The independent SVG proof harness mirrors the shipped asset layers.
const pngCache=new Map();
function renderExampleUniverse(spec,opts){
 const layer=colorfulFrame(spec,opts);
 if(!layer)return renderUniverse(spec,opts);
 const ns=opts.namespace||"example",w=opts.width,h=opts.height;
 if(!pngCache.has(layer.asset)){
  const raw=execFileSync("ffmpeg",["-v","error","-i",path.join(base,"public",layer.asset),"-frames:v","1","-f","image2pipe","-vcodec","png","-"],{maxBuffer:5e6});
  pngCache.set(layer.asset,"data:image/png;base64,"+raw.toString("base64"));
 }
 const m=layer.transform.match(/translate\(([-.\d]+)%, ([-.\d]+)%\) scale\(([-.\d]+)\)/);
 const dx=m?Number(m[1])*w/100:0,dy=m?Number(m[2])*h/100:0,z=m?Number(m[3]):1;
 return '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs><clipPath id="'+ns+'clip"><rect width="'+w+'" height="'+h+'"/></clipPath><linearGradient id="'+ns+'safe" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#091022" stop-opacity=".75"/><stop offset=".12" stop-color="#091022" stop-opacity=".48"/><stop offset=".35" stop-color="#091022" stop-opacity="0"/><stop offset=".64" stop-color="#091022" stop-opacity="0"/><stop offset=".89" stop-color="#091022" stop-opacity=".76"/><stop offset="1" stop-color="#091022" stop-opacity=".88"/></linearGradient></defs><g clip-path="url(#'+ns+'clip)"><image x="'+(dx+(w-w*z)/2)+'" y="'+(dy+(h-h*z)/2)+'" width="'+w*z+'" height="'+h*z+'" preserveAspectRatio="xMidYMid slice" href="'+pngCache.get(layer.asset)+'"/>'+layer.particles.map(p=>'<circle cx="'+p.x*w/100+'" cy="'+p.y*h/100+'" r="'+Math.max(1,p.size)+'" fill="'+p.color+'" opacity="'+p.opacity+'"/>').join("")+'<rect width="'+w+'" height="'+h+'" fill="url(#'+ns+'safe)"/></g></svg>';
}
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const text=(s,x,y,size,fill="#f4f8fc",weight=700,align="start",font="DejaVu Sans")=>'<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+align+'" fill="'+fill+'">'+esc(s)+'</text>';
const wrap=(s,n)=>{const rows=[];let row="";for(const w of String(s||"").split(/\s+/)){if(row&&row.length+w.length>n){rows.push(row);row=w}else row+=(row?" ":"")+w}if(row)rows.push(row);return rows;};
function project(shot,rect,renderer){
 renderer.setSize(Math.round(rect.width),Math.round(rect.height));renderer.setPrecision(1);renderer.render(shot.world,shot.camera);
 const inner=renderer.domElement.childNodes.map(n=>n.outerHTML).join("");
 let markers="";
 for(const m of shot.markers){const vec=shot.camera.position.clone().set(...m.position).project(shot.camera);const x=Math.max(.10,Math.min(.9,(vec.x+1)/2))*rect.width,y=Math.max(.08,Math.min(.92,(-vec.y+1)/2))*rect.height;markers+=text(m.label,x,y,Math.max(16,Math.min(25,rect.width*.03)),m.color,700,"middle");}
 disposeShot(shot);
 return '<svg x="'+rect.left+'" y="'+rect.top+'" width="'+rect.width+'" height="'+rect.height+'" viewBox="0 0 '+rect.width+' '+rect.height+'"><g transform="translate('+rect.width/2+' '+rect.height/2+')">'+inner+'</g>'+markers+'</svg>';
}
const assets=Array.from({length:12},(_,i)=>"data:image/png;base64,"+fs.readFileSync(path.join(base,"public",futuristicAsset(i))).toString("base64"));
const windows=avatarWindows(manifest.scenes,manifest.avatar);
console.log("Avatar windows:",windows);
let global=0;
for(let i=0;i<manifest.scenes.length;i++){
 const s=manifest.scenes[i],cfg=manifest.avatar;
 const r=new SVGRenderer(),a=new SVGRenderer();r.setQuality("high");a.setQuality("high");
 const color=s.accent_color||"#62E1FF",secondary=s.secondary_color||"#FFAB72";
 for(let f=0;f<s.durationInFrames;f++){
  const pos=avatarWindowAt(windows,i,f)?.position,layout=pos?avatarLayout(width,height,pos):null;
  const rect=layout?.stage||{left:0,top:height*.24,width,height:height*.49};
  const t=f/fps,p=f/Math.max(1,s.durationInFrames-1);
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><defs><radialGradient id="bg"><stop stop-color="#14384d"/><stop offset="1" stop-color="#050a12"/></radialGradient><radialGradient id="halo"><stop stop-color="#336f94" stop-opacity=".55"/><stop offset="1" stop-color="#0b1420" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#bg)"/>';
  const spec=universeCatalog.find(x=>x.id===s.universe_style),previous=universeCatalog.find(x=>x.id===manifest.scenes[i-1]?.universe_style);
  if(spec&&manifest.universe&&manifest.universe.style!=="off"){
     const phase=adventurePhase(spec,s.adventure_phase),prevPhase=adventurePhase(previous,manifest.scenes[i-1]?.adventure_phase);
     const state=transitionState(manifest.universe.transition,f,fps,!!previous&&(previous.id!==spec.id||(isAdventure(spec)&&phase!==prevPhase))),opts={width,height,time:global/fps,config:manifest.universe};
     if(previous&&state.blend<1)svg+=renderExampleUniverse(previous,{...opts,namespace:"prev",adventurePhase:prevPhase,progress:1});
     svg+='<g opacity="'+state.blend+'">'+renderExampleUniverse(spec,{...opts,namespace:"curr",adventurePhase:phase,progress:p})+'</g>';
  }else for(let j=0;j<14;j++)svg+='<circle cx="'+((j*137+31)%width)+'" cy="'+((j*271+t*12)%height)+'" r="'+(1+j%3)+'" fill="'+color+'" opacity=".16"/>';
  svg+=text("◆  CloudAndCode60",65,100,25,"#b9cddd")+text(manifest.universe?"UNIVERSE SHOWCASE":"AVATAR SHOWCASE",width-95,100,21,"#91a9bf",700,"end");
  svg+='<rect x="65" y="182" width="74" height="5" fill="'+color+'"/>';
  let y=260;for(const line of wrap(s.headline_top,24)){svg+=text(line,65,y,76);y+=83;}
  for(const line of wrap(s.headline_accent,37)){svg+=text(line,65,y-15,39,color);y+=46;}
  svg+=project(buildStoryboardWorld(s,t,p,rect.width,rect.height,color,secondary),rect,r);
  if(pos&&layout){
    const ar=layout.avatar;svg+='<ellipse cx="'+(ar.left+ar.width*.5)+'" cy="'+(ar.top+ar.height*.48)+'" rx="'+(ar.width*.55)+'" ry="'+(ar.height*.55)+'" fill="url(#halo)"/>';
    if(cfg.style==="rigged"){
      const draw=mentorDraw(mentorPose(s,f,fps,manifest.video_speed,cfg,pos));
      const scale=Math.min(ar.width/MENTOR_CANVAS.width,ar.height/MENTOR_CANVAS.height),w=MENTOR_CANVAS.width*scale,h=MENTOR_CANVAS.height*scale;
      fs.writeFileSync(path.join(out,'frame-'+String(global).padStart(5,"0")+'.mentor.json'),JSON.stringify(draw));
      svg+='<image x="'+(ar.left+(ar.width-w)/2)+'" y="'+(ar.top+(ar.height-h)/2)+'" width="'+w+'" height="'+h+'" href="__MENTOR_FRAME__"/>';
    }else if(cfg.style==="futuristic"){
      const size=Math.min(ar.width,ar.height),x=ar.left+(ar.width-size)/2,y=ar.top+(ar.height-size)/2;
      svg+='<defs><clipPath id="presenterClip"><rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" rx="'+size*.055+'"/></clipPath></defs><image x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" clip-path="url(#presenterClip)" href="'+assets[futuristicFrame(s,f,fps,manifest.video_speed,cfg)]+'"/>';
    }else svg+=project(buildAvatarWorld(s,f,fps,manifest.video_speed,cfg,pos,ar.width,ar.height),ar,a);
  }
  let dy=layout?layout.detailsTop+44:height*.755,dx=pos==="corner"?width*.37:65;
  const code=(s.code_after_lines?.length?s.code_after_lines:s.code_lines)||[];
  if(code.length){for(const [j,line] of code.slice(0,4).entries()){const chars=Math.max(0,Math.min(line.length,Math.round(p*code.join("").length)-code.slice(0,j).join("").length));svg+=text((j+1)+"  "+line.slice(0,chars),dx,dy,31,"#d7effa",600,"start","DejaVu Sans Mono");dy+=40;}}
  if(s.terminal_output?.length){svg+=text("SIMULATED · "+s.terminal_output[0],dx,dy,25,color);dy+=32;}
  if(s.visual_focus&&!code.length){for(const l of wrap(s.visual_focus,pos==="corner"?29:48)){svg+=text(l,dx,dy,32,"#c9e6f2");dy+=38;}}
  if(s.chart_bars?.length)svg+=text("ILLUSTRATIVE DATA",dx,dy,24,"#b3c7d1");
  const wi=s.words?.findIndex(w=>f>=w.startFrame&&f<w.endFrame)??-1;
  if(wi>=0){const st=Math.floor(wi/4)*4;const words=s.words.slice(st,st+4).map(w=>w.word).join(" ");svg+='<rect x="65" y="1680" width="950" height="106" rx="12" fill="#070f19" opacity=".9"/>';let yy=1731;for(const l of wrap(words,36)){svg+=text(l,width/2,yy,42,"#F1F8FF",700,"middle");yy+=44;}}
  svg+='<rect x="65" y="1840" width="920" height="3" fill="#264457"/><rect x="65" y="1840" width="'+(920*p)+'" height="3" fill="'+color+'"/></svg>';
  fs.writeFileSync(path.join(out,'frame-'+String(global++).padStart(5,"0")+'.svg'),svg)
 }
 console.log("Scene",i,s.scene_template,"frames",global);
}
