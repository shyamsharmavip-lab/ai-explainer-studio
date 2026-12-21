// Production image-plane motion: deterministic by timeline frame, no random or
// external downloads. The source plates are owned local assets in public/universe.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const fract=n=>n-Math.floor(n);
const rand=n=>fract(Math.sin(n*127.1+311.7)*43758.5453);
const ncolor=(v,f)=>typeof v==="string"&&/^#[\da-f]{6}$/i.test(v)?v:f;
export function isColorful(spec){return !!spec&&spec.collection==="colorful"&&typeof spec.asset==="string"&&/^universe\/colorful\/[a-z0-9-]+\.webp$/.test(spec.asset);}
export function colorfulFrame(spec,options={}){
 if(!isColorful(spec))return undefined;
 const cfg=options.config||{},intensity=clamp(Number.isFinite(cfg.intensity)?cfg.intensity:45,0,100)/100;
 const motion=({static:0,subtle:.35,dynamic:1,immersive:1.5})[cfg.motion]??1;
 const time=(Number(options.time)||0)*motion;
 const wide=(Number(options.width)||1080)/(Number(options.height)||1920)>1.2;
 const camera=cfg.camera!==false&&motion!==0;
 const dx=camera?Math.sin(time*.27)*1.7:0,dy=camera?Math.cos(time*.21)*1.35:0;
 const zoom=camera?1.075+.018*Math.sin(time*.19):1;
 const lighting=cfg.lighting==="auto"?(spec.id==="neon-arcade-lab"||spec.id==="crystal-code-cavern"?"neon":"cinematic"):(cfg.lighting||"cinematic");
 const strength=cfg.lighting_effects===false?0:intensity;
 const saturation=lighting==="neon"?1.17+strength*.23:lighting==="minimal"?.86:lighting==="realistic"?1.02:1.07+strength*.13;
 const brightness=lighting==="neon"?1.02:lighting==="minimal"?1.01:lighting==="realistic"?1.06:1.03;
 const A=ncolor(spec.accent,"#7AF1FF"),B=ncolor(spec.secondary,"#FFD2A0");
 const particles=cfg.particles===false||intensity===0?[]:Array.from({length:Math.round(6+15*intensity)},(_,i)=>{
    const seed=i+4,x=4+rand(seed*21)*92;
    const y=12+fract(rand(seed+80)-time*(.009+(i%4)*.003))*74;
    return {x,y,size:2.3+(i%4)*1.35,opacity:(.20+rand(seed*71)*.32)*(.5+intensity*.5),color:i%3?A:B,rotation:(i*49+time*12)%360,shape:spec.particle||"sparkle"};
 });
 return {asset:spec.asset,transform:`translate(${dx.toFixed(3)}%, ${dy.toFixed(3)}%) scale(${zoom.toFixed(4)})`,filter:`saturate(${saturation.toFixed(3)}) brightness(${brightness.toFixed(3)})`,position:wide?"50% 47%":"50% 50%",particles,
 // Local text bands only; center stays vibrant, rather than applying a dark full-frame overlay.
 scrim:"linear-gradient(180deg,rgba(9,16,34,.75) 0%,rgba(9,16,34,.48) 12%,rgba(9,16,34,.08) 29%,transparent 43%,transparent 58%,rgba(9,16,34,.20) 70%,rgba(9,16,34,.76) 89%,rgba(9,16,34,.88) 100%)",
 atmosphere:strength>0?`radial-gradient(ellipse at 12% 48%,${A}15,transparent 43%),radial-gradient(ellipse at 92% 32%,${B}13,transparent 40%)`:"none"};
}
