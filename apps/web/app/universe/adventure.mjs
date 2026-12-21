// Original, deterministic 2.5D adventure sets. All props are drawn at render time,
// so the same timeline works offline, in the web preview and in Remotion.
export const ADVENTURE_IDS=["tech-detective","bug-hunter","detective-bug-hunter","detective-bug-hunter-classic"];
export const ADVENTURE_PHASES=["hook","investigate","hunt","fix","resolve"];
export const isAdventure=spec=>!!spec&&spec.collection==="adventure"&&ADVENTURE_IDS.includes(spec.id);
export const adventurePhase=(spec,phase)=>ADVENTURE_PHASES.includes(phase)?phase:spec?.id==="bug-hunter"?"hunt":"investigate";
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
const n=(v,d=0)=>Number.isFinite(v)?v:d;
const f=v=>Number(v.toFixed(2));
const hex=(v,d)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
const times=(c,fn)=>Array.from({length:c},(_,i)=>fn(i)).join("");
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const osc=(t,speed=1,offset=0)=>Math.sin(t*speed+offset);
export function adventureState(spec,options={}){
 const phase=adventurePhase(spec,options.adventurePhase),cfg=options.config||{};
 const motion=({static:0,subtle:.35,dynamic:1,immersive:1.5})[cfg.motion]??1;
 const time=n(options.time)*motion,progress=motion===0?.55:clamp(n(options.progress,.55));
 const intensity=clamp(n(cfg.intensity,45),0,100)/100;
 const calm=phase==="resolve",isHunt=phase==="hunt"||phase==="hook",isFix=phase==="fix";
 return {phase,time,progress,intensity,scan:phase==="investigate"?(.5+.5*osc(time,1.65)):isHunt?(.5+.5*osc(time,3)):0,
   bugCount:calm?0:phase==="hook"?3:phase==="hunt"?3:1,
   capture:isFix?ease(progress*1.4):0,
   drift:cfg.camera===false?0:osc(time,.46)*14,
   particles:cfg.particles!==false&&intensity>0,
   light:cfg.lighting_effects===false?0:(cfg.lighting==="minimal"?.45:cfg.lighting==="neon"?1.2:cfg.lighting==="realistic"?.7:1)*(.45+.75*intensity),
   calm,isHunt,isFix};
}
export function renderAdventure(spec,options={}){
 if(!isAdventure(spec))return "";
 const width=clamp(n(options.width,1080),240,3840),height=clamp(n(options.height,1920),240,3840);
 const W=1000,H=W*height/width,wide=width/height>1.2,S=Math.min(1,H/970);
 const cfg=options.config||{},s=adventureState(spec,options),{phase,time,progress,drift}=s;
 const A=s.calm?"#60F5B6":hex(spec.accent,"#66F4EF"),B=hex(spec.secondary,"#AF86FF"),R="#FF6B58",G="#60F5B6";
 const hunt=spec.id==="bug-hunter"||s.isHunt,base=s.calm?"#103D36":hunt?"#341839":"#322152",floor=wide?.73:.66,horizon=H*floor;
 const id=(String(options.namespace||"adv").replace(/[^a-zA-Z0-9_-]/g,"")||"adv")+"Adventure";
 const u=k=>"url(#"+id+k+")";
 const line=(x,y,x2,y2,c=A,o=1,w=2)=>`<path d="M${f(x)} ${f(y)} L${f(x2)} ${f(y2)}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-linecap="round"/>`;
 const path=(d,c=A,o=1,w=3,fill="none")=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const rect=(x,y,w,h,fill,stroke="none",o=1,r=0,sw=1)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0,w))}" height="${f(Math.max(0,h))}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${o}"/>`;
 const ell=(x,y,rx,ry,fill,stroke="none",o=1,w=1)=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(Math.max(0,rx))}" ry="${f(Math.max(0,ry))}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" opacity="${o}"/>`;
 const poly=(pts,fill,stroke="none",o=1,sw=1)=>`<polygon points="${pts.map(p=>p.map(f).join(",")).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${o}"/>`;
 const group=(name,x,y,z,markup,rotation=0,opacity=1)=>`<g data-prop="${name}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rotation)}) scale(${f(z)})" opacity="${f(opacity)}">${markup}</g>`;
 const glow=(x,y,rx,ry,color,o)=>ell(x,y,rx,ry,u(color==="red"?"redGlow":color==="green"?"greenGlow":"glow"),"none",o);
 const panel=(x,y,w,h,side,index)=>{
   const skew=side*17,top=y+side*5;
   let m=poly([[x,top],[x+w,top-4],[x+w+skew,top+h-6],[x+skew,top+h]],u("glass"),A,.85,1.8);
   const bx=x+21,by=top+19;
   m+=rect(bx,by,w*.55,6,A,"none",.8,3)+rect(bx,by+18,w*.27,5,B,"none",.75,2);
   m+=times(4,j=>rect(bx+j*5,by+39+j*14,Math.max(15,w*(.34+.22*Math.sin(j*2+index))),4,j===1?R:A,"none",.50,2));
   m+=ell(x+w-31,top+36,17,17,"none",B,.65,2)+ell(x+w-31,top+36,5,5,s.calm?G:R,"none",.95);
   m+=line(x+w-46,top+55,x+w-14,top+55,A,.5,2);
   return m;
 };
 // A physical city-lab set: layered towers, wall ribs, a wide runway and side workstations.
 let architecture=rect(0,0,W,H,u("bg"))+glow(245,H*.34,520,H*.44,"blue",.30*s.light)+glow(850,H*.42,440,H*.42,hunt?"red":"blue",.19*s.light);
 architecture+=times(9,i=>{
   const x=i*126-55+drift*.22,top=H*(.19+(i%3)*.047),w=78+(i%2)*18,h=horizon-top;
   return poly([[x,top],[x+w,top],[x+w+18,top-24],[x+18,top-24]],u("metal"),B,.5)+rect(x,top,w,h,u("wall"),B,.68,8)
   +poly([[x+w,top],[x+w+18,top-24],[x+w+18,horizon-10],[x+w,horizon]],u("side"),"none",.85)
   +line(x+4,top+10,x+4,horizon-6,i%2?A:B,.25+.20*s.light,3)+times(6,j=>rect(x+10,top+21+j*(h-34)/7,w-20,Math.min(8,h/24),j%3===0?B:A,"none",.12+(j%3)*.06,3));
 });
 architecture+=path(`M 0 ${f(H*.21)} Q 500 ${f(H*.04)} 1000 ${f(H*.21)}`,B,.45,8)
 +path(`M 0 ${f(H*.23)} Q 500 ${f(H*.066)} 1000 ${f(H*.23)}`,A,.24,4)
 +poly([[0,horizon],[W,horizon],[W,H],[0,H]],u("floor"));
 architecture+=times(15,i=>line(500+drift*.4,horizon,i*115-305,H,A,.14,1.6))
   +times(9,i=>{const y=horizon+(H-horizon)*((i+1)/9)**2;return line(0,y,W,y,B,.18,2)})
   +path(`M 0 ${f(H*.97)} L 416 ${f(horizon)} L 584 ${f(horizon)} L 1000 ${f(H*.97)}`,A,.6,5)
   +ell(500,horizon+H*.1,wide?300:260,H*.056,u("glow"),"none",.5*s.light);
 // Side platforms are purposely behind the presenter and teaching content.
 for(const side of [-1,1]){
   const x=side<0?18:790,y=H*(wide?.46:.34),w=192;
   const deskY=H*(wide?.73:.68),cx=x+w/2;
   architecture+=group("evidence-station",x,y,S, panel(0,0,w,132,side,1)+panel(9,151,w-10,106,side,3),side*2,.82);
   architecture+=poly([[x-22,deskY],[x+w+10,deskY],[x+w+48,deskY+34*S],[x+13,deskY+34*S]],u("metal"),A,.96,2)
   +poly([[x+13,deskY+34*S],[x+w+48,deskY+34*S],[x+w+48,deskY+65*S],[x+13,deskY+65*S]],u("side"),B,.9,1.5)
   +rect(cx-14,deskY+60*S,28,Math.min(H*.15,100*S),u("metal"),A,.6,5)
   +ell(cx,deskY+72*S,110*S,10*S,u("glow"),"none",.85);
 }
 // The investigation prop: tactile magnifier, evidence dots and a rotating scan.
 const magnify=(x,y,z)=>{
   let m=ell(0,0,76,76,u("lens"),A,.97,7)+ell(0,0,61,61,"none","#E7FCFF",.60,3)
   +path("M -42 -42 Q -15 -66 25 -53","#FFFFFF",.68,5)
   +path("M 53 54 L 113 117",u("metal"),1,25)+path("M 54 54 L 113 117",B,.65,13)
   +path("M -45 0 H 45 M 0 -45 V 45",A,.28,2)
   +ell(0,0,12,12,"none",A,.85,3)
   +path(`M 0 0 L ${f(60*Math.cos(s.scan*Math.PI*2))} ${f(60*Math.sin(s.scan*Math.PI*2))}`,G,.85,4);
   return group("magnifier",x,y,z,m,-12+osc(time,.7)*7);
 };
 // A six-legged, friendly original digital bug. Limbs and eye movement are
 // animated independently from body travel; no static sticker or image loop.
 const bug=(x,y,z,seed,opacity=1)=>{
   const wiggle=osc(time,12,seed)*9,bodyBob=osc(time,5,seed)*5;
   let m=ell(0,80,77,13,u("shadow"),"none",.8);
   m+=times(3,i=>times(2,j=>{const side=j?1:-1,a=-36+i*28,b=side*(73+i*6),k=wiggle*side*(i%2?-1:1);
    return path(`M ${side*27} ${a} L ${side*54} ${a+9+k} L ${b} ${a+28-k*.7}`,"#261B42",1,13)
    +path(`M ${side*27} ${a} L ${side*54} ${a+9+k} L ${b} ${a+28-k*.7}`,"#FF9B65",.92,5)
    +ell(b,a+28-k*.7,8,5,"#FFCB91");}));
   m+=ell(0,13,53,68,u("shell"),"#FFB17A",1,3)+ell(-18,3,30,49,u("shellHighlight"),"none",.9)
    +path("M 0 -24 L 0 71","#8A253C",.7,3)+ell(0,-40,40,29,u("head"),"#FFB17A",1,3)
    +path("M -23 -59 L -33 -84 M 23 -59 L 33 -84","#FFBC83",1,6)+ell(-33,-84,7,7,R)+ell(33,-84,7,7,R)
    +ell(-16,-42,12,14,"#FFFFDC")+ell(16,-42,12,14,"#FFFFDC")
    +ell(-14+osc(time,1.2,seed)*2,-41,5,8,"#22182E")+ell(18+osc(time,1.2,seed)*2,-41,5,8,"#22182E")
    +path("M -12 -19 Q 0 -11 12 -19","#5A1B32",.9,3)+ell(-25,8,9,12,"#FFBD83","none",.75)+ell(26,35,8,11,"#CA3356","none",.85);
   return group("digital-bug",x,y+bodyBob*z,z,m,osc(time,2,seed)*8,opacity);
 };
 const capture=(x,y,z)=>{
   const size=94-16*s.capture;
   let m=ell(0,77,size,22,u("greenGlow"),G,.9,2)+ell(0,77,size,22,"none",G,.9,4)
    +times(7,i=>{const xx=-size+i*(size*2/6);return path(`M ${f(xx)} 77 Q ${f(xx*.98)} -82 ${f(xx*.63)} -96`,G,.38+s.capture*.48,2.3)})
    +ell(0,-96,size*.63,15,"none",G,.75,3)
    +path("M -28 12 L -5 35 L 35 -13",G,s.capture,8);
   return group("containment-field",x,y,z,m,0,.90);
 };
 let props="";
 const bx=wide?855:815,by=H*(wide?.27:.277),bz=(wide?.93:1.07)*S;
 if(s.isHunt){
   // Animated tracks physically lead the eye around the edge of the scene.
   props+=times(8,i=>{const p=(i/8+time*.12)%1,x=120+p*760,y=H*(.79+.10*Math.sin(p*Math.PI));return ell(x,y,9*S,4*S,R,"none",.25+.5*p)});
   for(let i=0;i<s.bugCount;i++){
    const x=i===0?bx+osc(time,1.5)*70:i===1?105+osc(time,1.6,2)*42:900+osc(time,1.15,3)*35;
    const y=i===0?by:i===1?H*.835:H*.845;
    props+=bug(x,y,bz*(i===0?1:i===1?.64:.48),i);
   }
   props+=ell(bx,by,100*S,100*S,"none",R,.35+.35*s.scan,2);
 }else if(phase==="investigate"){
   props+=path(`M 160 ${f(H*.55)} Q 460 ${f(H*.38)} 830 ${f(H*.57)}`,B,.45,3);
   props+=times(5,i=>{const x=190+i*148,y=H*(.51+osc(i,1.3)*.025);return ell(x,y,7*S,7*S,A,B,.85,2)});
   props+=magnify(wide?160:175,H*(wide?.34:.295),1.05*S)+bug(bx,by,.74*bz,0,.98);
 }else if(s.isFix){
   const x=bx,y=H*(wide?.28:.278);
   props+=bug(x,y,bz*(1-.22*s.capture),0,1-.36*s.capture)+capture(x,y,bz);
   props+=path(`M 190 ${f(y+38*S)} C 360 ${f(y-68*S)}, 600 ${f(y+55*S)}, ${f(x-73*S)} ${f(y)}`,G,.35+.55*s.capture,4);
 }else if(s.calm){
   props+=times(3,i=>{const x=i===0?180:i===1?820:500,y=H*(i===2?.79:.54);return ell(x,y,65*S,65*S,u("greenGlow"),"none",.55)+ell(x,y,33*S,33*S,"none",G,.72,3)+path(`M ${x-16*S} ${y} l ${12*S} ${12*S} l ${25*S} ${-28*S}`,G,.9,5)});
 }
 // Small motes and atmosphere honor the existing engine controls. Quiet center,
 // darker title/caption bands; no video-space text is baked into the set.
 let particles="";
 if(s.particles)particles=times(Math.round(12+20*s.intensity),i=>{const px=(i*173.71+time*(6+i%4)+1000)%1000,py=H*(.12+((i*.371+time*.012)%1)*.74);return ell(px,py,(1.5+i%3)*S,(1.5+i%3)*S,i%3?A:B,"none",.18+.45*s.intensity)});
 const grad=(k,c1,c2)=>`<linearGradient id="${id+k}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1000 ${H}" role="presentation" data-adventure-phase="${phase}"><defs>
 <radialGradient id="${id}bg" cx="53%" cy="51%" r="77%"><stop stop-color="${base}"/><stop offset=".55" stop-color="#14203E"/><stop offset="1" stop-color="#070B1E"/></radialGradient>
 ${grad("wall",s.calm?"#315B63":hunt?"#69415F":"#514579",s.calm?"#142B36":hunt?"#241B3B":"#1D2149")}${grad("side","#192744","#080F24")}${grad("metal","#A0BAD5","#253555")}${grad("floor",s.calm?"#28585E":hunt?"#493360":"#394374","#090E22")}${grad("glass","#3B5582","#171E3C")}${grad("lens","#5F9CBD","#142B56")}${grad("head","#FFB16F","#B82750")}
 <radialGradient id="${id}shell" cx="29%" cy="22%"><stop stop-color="#FFE0A2"/><stop offset=".35" stop-color="#FF9660"/><stop offset=".72" stop-color="#D74454"/><stop offset="1" stop-color="#631F46"/></radialGradient>
 <radialGradient id="${id}shellHighlight"><stop stop-color="#FFFFFF" stop-opacity=".6"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}glow"><stop stop-color="${A}" stop-opacity=".75"/><stop offset="1" stop-color="${A}" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}redGlow"><stop stop-color="${R}" stop-opacity=".7"/><stop offset="1" stop-color="${R}" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}greenGlow"><stop stop-color="${G}" stop-opacity=".6"/><stop offset="1" stop-color="${G}" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}shadow"><stop stop-color="#020516" stop-opacity=".9"/><stop offset="1" stop-color="#020516" stop-opacity="0"/></radialGradient>
 <linearGradient id="${id}safe" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#070C20" stop-opacity=".76"/><stop offset=".20" stop-color="#070C20" stop-opacity=".37"/><stop offset=".35" stop-color="#070C20" stop-opacity=".04"/><stop offset=".75" stop-color="#070C20" stop-opacity=".04"/><stop offset="1" stop-color="#070C20" stop-opacity=".92"/></linearGradient>
 </defs>${architecture}${particles}${props}${rect(0,0,W,H,u("safe"))}</svg>`;
}
