// Dependency-free, deterministic, resolution-independent 2.5D world renderer.
// All geometry is decorative: instructional labels and diagrams remain in their
// existing storyboard stage. No runtime downloads, clock, random or GPU requirement.
import {isAdventure,renderAdventure} from "./adventure.mjs";
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const fract=n=>n-Math.floor(n);
const rnd=n=>fract(Math.sin(n*127.1+311.7)*43758.5453);
const f=n=>Number(n.toFixed(2));
const validColor=c=>typeof c==="string"&&/^#[a-f\d]{6}$/i.test(c);
export function renderUniverse(spec, options={}){
 if(!spec||spec.id==="off")return "";
 if(isAdventure(spec))return renderAdventure(spec,options);
 const width=clamp(Number(options.width)||1080,240,3840),height=clamp(Number(options.height)||1920,240,3840);
 const W=1000,H=1000*height/width,cx=W*.5,horizon=H*.54;
 const A=validColor(spec.accent)?spec.accent:"#8be7f7",B=validColor(spec.secondary)?spec.secondary:"#a9b9ff",base=validColor(spec.base)?spec.base:"#10283f";
 const cfg=options.config||{},lighting=cfg.lighting==="auto"?(["cyberpunk-city","code-matrix","data-tunnel"].includes(spec.id)?"neon":["glassmorphism","blueprint"].includes(spec.id)?"minimal":"cinematic"):cfg.lighting||"cinematic";
 const intensity=clamp(Number.isFinite(cfg.intensity)?cfg.intensity:45,0,100)/100;
 const motion=({static:0,subtle:.35,dynamic:1,immersive:1.6})[cfg.motion]??1;
 const time=(Number(options.time)||0)*motion, drift=cfg.camera===false?0:Math.sin(time*.37)*16;
 const effect=cfg.lighting_effects===false?.25:lighting==="neon"?1.35:lighting==="minimal"?.43:lighting==="realistic"?.68:1;
 const opacity=(.40+.54*intensity)*effect;
 const id=String(options.namespace||"u").replace(/[^a-zA-Z0-9_-]/g,"");
 const url=n=>"url(#"+id+n+")";
 const line=(x,y,x2,y2,col=A,o=.5,sw=1)=>`<line x1="${f(x)}" y1="${f(y)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${col}" stroke-opacity="${o}" stroke-width="${sw}" stroke-linecap="round"/>`;
 const rect=(x,y,w,h,fill,stroke="none",o=1,rx=0)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0,w))}" height="${f(Math.max(0,h))}" rx="${rx}" fill="${fill}" stroke="${stroke}" opacity="${o}"/>`;
 const ell=(x,y,rx,ry,fill,stroke="none",o=1,sw=1)=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" stroke="${stroke}" opacity="${o}" stroke-width="${sw}"/>`;
 const poly=(pts,fill,stroke="none",o=1,sw=1)=>`<polygon points="${pts.map(p=>p.map(f).join(",")).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-opacity=".76" opacity="${o}" stroke-width="${sw}"/>`;
 const path=(d,stroke=A,o=.5,sw=2,fill="none")=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-opacity="${o}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const grid=()=>seq(17,i=>line(cx+drift,horizon,(i-4)*W/8,H,A,.25,1.3))+seq(10,i=>{let q=(i/10)**2,y=horizon+(H-horizon)*q;return line(0,y,W,y,A,.17,1)});
 const tower=(x,y,w,h,depth,col=A,rows=5)=>poly([[x,y],[x+w,y],[x+w+depth,y-depth*.5],[x+depth,y-depth*.5]],col,A,.42)+poly([[x+w,y],[x+w+depth,y-depth*.5],[x+w+depth,y+h-depth*.5],[x+w,y+h]],url("dark"),col,.85)+rect(x,y,w,h,url("panel"),col,.9,3)+seq(rows,i=>{const yy=y+10+i*(h-12)/rows;return rect(x+7,yy,w-14,Math.max(2,(h/rows)*.42),base,col,.6,2)+rect(x+w-15,yy+2,5,4,(i+Math.floor(time*2))%4===0?B:col,"none",.95,1)});
 const cylinder=(x,y,w,h,col)=>rect(x-w/2,y,w,h,url("panel"),col,.82,2)+ell(x,y+h,w/2,w*.14,url("dark"),col,.8)+ell(x,y,w/2,w*.14,url("glass"),col,.82)+seq(4,i=>ell(x,y+h*(i+1)/5,w/2,w*.13,"none",col,.3,2));
 const island=(x,y,w,h,c)=>poly([[x-w/2,y],[x,y-h*.55],[x+w/2,y],[x,y+h*.55]],url("glass"),c,.95,2)+poly([[x-w/2,y],[x,y+h*.55],[x,y+h*.88],[x-w/2,y+h*.32]],url("dark"),c,.8)+poly([[x,y+h*.55],[x+w/2,y],[x+w/2,y+h*.32],[x,y+h*.88]],url("panel"),c,.8);
 const gate=(x,y,w,h,c)=>path(`M ${f(x-w/2)} ${f(y+h)} V ${f(y)} Q ${f(x-w/2)} ${f(y-h*.19)} ${f(x)} ${f(y-h*.19)} Q ${f(x+w/2)} ${f(y-h*.19)} ${f(x+w/2)} ${f(y)} V ${f(y+h)}`,c,.75,5)+path(`M ${f(x-w/2+10)} ${f(y+h)} V ${f(y+5)} Q ${f(x)} ${f(y-h*.28)} ${f(x+w/2-10)} ${f(y+5)} V ${f(y+h)}`,c,.28,14);
 const sides=(fn)=>seq(2,s=>seq(4,i=>{const z=(i+1)/4,side=s?1:-1,x=cx+side*(130+z*305)+drift*z,y=horizon+z*(H-horizon)*.54;return fn(x,y,z,s,i)}));
 let structure="";
 switch(spec.id){
 case "glassmorphism":
  structure=grid()+sides((x,y,z,s,i)=>{const w=100+200*z,h=H*(.29+.12*z),l=x-w/2,top=y-h;return poly([[l,top],[l+w,top+z*43],[l+w,y],[l,y-z*32]],url("glass"),A,.88,3)+line(l+12,top+10,l+12,y-18,B,.8,2)+line(l+22,y-24,l+w-20,y-7,A,.38,3)+ell(x,y+15,w*.6,14,url("halo"),"none",.66)});
  structure+=path(`M 0 ${H*.22} Q 500 ${H*.04} 1000 ${H*.22}`,B,.38,3)+path(`M 0 ${H*.24} Q 500 ${H*.06} 1000 ${H*.24}`,A,.15,12);break;
 case "tech-laboratory":
  structure=grid()+sides((x,y,z,s,i)=>tower(x-55*z,y-H*.2*z,115*z,H*.2*z,25*z,A,4))+seq(5,i=>path(`M ${i*245-100} ${H*.12} l 150 ${H*.13} v ${H*.18}`,A,.46,3))+path(`M 0 ${H*.64} Q 500 ${H*.40} 1000 ${H*.64}`,B,.42,8);break;
 case "database":
  structure=grid()+sides((x,y,z,s,i)=>cylinder(x,y-H*.22*z,90+145*z,H*.22*z,s?A:B)+ell(x,y+12,65*z,10,url("halo"),"none",.8));break;
 case "cloud-computing":
  structure=sides((x,y,z,s,i)=>island(x,y-H*.15,z*270,65*z,A)+tower(x-30*z,y-H*.15-112*z,60*z,105*z,20*z,i%2?B:A,3))+seq(7,i=>ell(rnd(i+3)*W,H*(.22+rnd(i+9)*.35),180,50,url("halo"),"none",.43));break;
 case "code-matrix":
  structure=grid()+sides((x,y,z,s,i)=>rect(x-90*z,y-H*.32*z,180*z,H*.31*z,url("panel"),A,.55,4)+seq(12,j=>rect(x-77*z,y-H*.30*z+j*H*.023*z,(25+rnd(i*12+j)*110)*z,4*z,j%3?A:B,"none",.27+.35*fract(time*.16+j*.17),2)));break;
 case "cybersecurity":
  structure=grid()+sides((x,y,z,s,i)=>tower(x-60*z,y-H*.24*z,120*z,H*.24*z,24*z,B,8))+seq(5,i=>gate(500+drift,horizon-H*(.13+i*.035),200+i*130,H*(.13+i*.04),i%2?A:B))+ell(500,horizon+60,180,32,url("halo"),A,.8);break;
 case "api-integration":
  structure=grid()+sides((x,y,z,s,i)=>gate(x,y-H*.18*z,130*z,H*.18*z,s?B:A)+path(`M ${x} ${y} Q 500 ${y+40} 500 ${horizon}`,s?B:A,.75,3)+ell(x,y-30,18*z,18*z,url("halo"),A,.8));break;
 case "cyberpunk-city":
  structure=grid()+seq(19,i=>{let x=i*57-35,h=H*(.09+rnd(i)*.25),y=H*.66-h,w=39+rnd(i+2)*44;return tower(x+drift*.5,y,w,h,13,i%3?A:B,Math.round(5+rnd(i)*9))})+path(`M 50 ${H} L 480 ${horizon} L 950 ${H}`,B,.65,5);break;
 case "cosmic-tech":
  structure=seq(7,i=>{let x=rnd(i+7)*W,y=H*(.17+rnd(i+4)*.62),r=35+rnd(i+2)*94;return ell(x+drift*.4,y,r,r,url("planet"),i%2?A:B,.91)+ell(x+drift*.4,y,r*1.6,r*.42,"none",i%2?A:B,.48,2)})+seq(4,i=>ell(500,H*.51,300+i*115,90+i*42,"none",i%2?B:A,.29,2));break;
 case "ai-neural":
  structure=seq(60,i=>{const x=rnd(i)*W,y=H*(.12+rnd(i+41)*.78),x2=rnd((i+3)%60)*W,y2=H*(.12+rnd((i+3)%60+41)*.78);return line(x,y,x2,y2,i%2?A:B,.12,1)+ell(x+drift*.4,y,3+i%5,3+i%5,i%2?A:B,"none",.5+.4*fract(time*.2+i*.11))});break;
 case "quantum":
  structure=seq(12,i=>path(`M -50 ${H*(.17+i*.057)} C 240 ${H*(.02+i*.06)+Math.sin(time+i)*90},680 ${H*(.35+i*.04)-Math.cos(time+i)*90},1050 ${H*(.23+i*.055)}`,i%2?A:B,.55,2))+seq(15,i=>ell(rnd(i+4)*W,H*(.17+rnd(i+40)*.65),15+i%5*8,15+i%5*8,url("halo"),i%2?B:A,.6));break;
 case "data-tunnel":
  structure=seq(12,i=>{const z=fract(i/12+time*.11),w=50+1000*z*z,h=H*(.075+.47*z*z),x=500+drift*z;return poly([[x-w/2,horizon-h],[x+w/2,horizon-h],[x+w/2+50*z,horizon+h],[x-w/2-50*z,horizon+h]],"none",i%2?A:B,.3+z*.6,2+z*4)})+seq(8,i=>line(500,horizon,i*150-30,H,A,.4,3));break;
 case "automation-factory":
  structure=grid()+sides((x,y,z,s,i)=>{const h=H*.14*z;return tower(x-45*z,y-h,90*z,h,25*z,A,4)+path(`M ${x} ${y-h} l ${s?-50*z:50*z} ${-80*z} l ${s?-95*z:95*z} ${35*z}`,B,.9,12*z)+ell(x,y-h,10*z,10*z,B,A,.85)})+seq(8,i=>{let y=horizon+(H-horizon)*fract(i/8+time*.16)**2,w=60+(y-horizon)*.7;return poly([[500-w/2,y],[500+w/2,y],[500+w/2+20,y+12],[500-w/2-20,y+12]],url("panel"),A,.85)});break;
 case "technical-battle":
  structure=grid()+seq(2,s=>{const x=s?770:230,c=s?B:A;return ell(x,H*.64,260,65,url("halo"),c,.8)+seq(4,i=>gate(x,H*(.34-i*.025),120+i*63,H*(.22+i*.025),c))})+line(500,H*.13,500,H*.86,B,.2,2);break;
 case "miniature-tech":
  structure=grid()+sides((x,y,z,s,i)=>island(x,y,175*z,75*z,s?B:A)+seq(3,j=>tower(x-55*z+j*42*z,y-(35+rnd(i+j)*105)*z,27*z,(35+rnd(i+j)*105)*z,14*z,j%2?B:A,4)));break;
 case "blueprint":
  structure=grid()+seq(12,i=>line(i*90,0,i*90,H,A,.18,1))+seq(17,i=>line(0,i*H/16,W,i*H/16,A,.18,1))+sides((x,y,z,s,i)=>poly([[x-90*z,y],[x+90*z,y],[x+120*z,y-55*z],[x-60*z,y-55*z]],"none",A,.9,2)+poly([[x-90*z,y],[x-90*z,y-H*.19*z],[x+90*z,y-H*.19*z],[x+90*z,y]],"none",A,.8,2)+line(x-90*z,y-H*.19*z,x+90*z,y,A,.35));break;
 case "microchip":
  structure=grid()+sides((x,y,z,s,i)=>island(x,y,170*z,62*z,A)+rect(x-37*z,y-28*z,74*z,56*z,url("dark"),B,.92,6)+seq(7,j=>line(x-45*z+j*15*z,y-33*z,x-45*z+j*15*z,y-58*z,B,.7,2)))+seq(15,i=>{let x=i*74;return path(`M ${x} ${H} V ${H*.76+(i%4)*30} H ${500+(x-500)*.6} V ${horizon}`,i%2?A:B,.45,3)});break;
 case "ai-agent":
  structure=grid()+sides((x,y,z,s,i)=>island(x,y,240*z,90*z,A)+ell(x,y-65*z,42*z,55*z,url("planet"),s?B:A,.92)+ell(x,y-64*z,32*z,8*z,s?B:A,"none",.8)+path(`M ${x} ${y-65*z} Q 500 ${y-160*z} 500 ${horizon}`,A,.46,2));break;
 default:structure=grid();
 }
 const stars=cfg.particles===false||intensity===0?"":seq(Math.round(10+intensity*32),i=>{let x=(rnd(i+100)*W+drift*.15+W)%W,y=fract(rnd(i+300)-time*(.002+(i%4)*.001))*H;return ell(x,y,1+i%3,1+i%3,i%3?A:B,"none",.28+.36*rnd(i))});
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1000 ${H}" role="presentation"><defs>
 <radialGradient id="${id}bg" cx="50%" cy="48%" r="76%"><stop stop-color="${base}"/><stop offset="1" stop-color="#030810"/></radialGradient>
 <linearGradient id="${id}glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${A}" stop-opacity=".57"/><stop offset=".48" stop-color="${base}" stop-opacity=".35"/><stop offset="1" stop-color="${B}" stop-opacity=".33"/></linearGradient>
 <linearGradient id="${id}panel" x2="1" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="#030a13"/></linearGradient>
 <linearGradient id="${id}dark"><stop stop-color="#07101a"/><stop offset="1" stop-color="${base}"/></linearGradient>
 <radialGradient id="${id}halo"><stop stop-color="${A}" stop-opacity=".6"/><stop offset="1" stop-color="${A}" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}planet" cx="26%" cy="24%"><stop stop-color="${A}" stop-opacity=".75"/><stop offset=".5" stop-color="${base}"/><stop offset="1" stop-color="#030810"/></radialGradient>
 <radialGradient id="${id}focus" r="70%"><stop stop-color="#041019" stop-opacity=".37"/><stop offset=".52" stop-color="#050b12" stop-opacity=".18"/><stop offset="1" stop-color="#02060c" stop-opacity=".04"/></radialGradient>
 <linearGradient id="${id}safe" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#02060c" stop-opacity=".57"/><stop offset=".22" stop-color="#02060c" stop-opacity=".10"/><stop offset=".72" stop-color="#02060c" stop-opacity=".08"/><stop offset="1" stop-color="#02060c" stop-opacity=".82"/></linearGradient>
 </defs>${rect(0,0,W,H,url("bg"))}
 ${ell(130,H*.36,390,H*.37,url("halo"),"none",.3*effect)}${ell(880,H*.58,380,H*.34,url("halo"),"none",.21*effect)}
 <g opacity="${clamp(opacity,0,.95)}">${structure}${stars}</g>
 ${rect(0,0,W,H,url("focus"))}${rect(0,0,W,H,url("safe"))}</svg>`;
}
export function transitionState(transition,frame,fps,changed){
 if(!changed||transition==="cut") return {blend:1,scale:1,ring:0,particles:0};
 const kind=transition==="auto"?"morph":transition;
 const p=clamp(frame/Math.max(1,Math.round(fps*.6)),0,1),blend=p*p*(3-2*p);
 return {blend,scale:kind==="zoom"?1+.08*(1-blend):1,ring:kind==="portal"?Math.sin(Math.PI*p):0,particles:kind==="particles"?Math.sin(Math.PI*p):0};
}
