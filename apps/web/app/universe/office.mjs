// Baked from original physically lit Blender geometry; only owned local assets.
export const OFFICE_IDS=["neon-detective-office","sunlit-startup-office","cyber-command-office","modern-it-office","technical-meeting-room","bug-investigation-office","developer-command-center","corporate-executive-office","startup-workspace","cloud-infrastructure-lab","developer-training-room"];
export const CINEMATIC_ADVENTURE_ID="detective-bug-hunter";
const ROOM_NAMES={"neon-detective-office":"detective-office","sunlit-startup-office":"startup-studio","cyber-command-office":"command-office","detective-bug-hunter":"detective-office"};
export function isOffice(spec){return !!spec&&spec.collection==="office"&&OFFICE_IDS.includes(spec.id)}
export function isCinematicAdventure(id){return id===CINEMATIC_ADVENTURE_ID}
export function isOfficeBacked(spec){return isOffice(spec)||!!spec&&isCinematicAdventure(spec.id)}
export function officeFrame(spec,options={}){
 if(!isOfficeBacked(spec))return undefined;
 const room=ROOM_NAMES[spec.id]||spec.id,wide=(Number(options.width)||1080)/(Number(options.height)||1920)>1.15;
 const cfg=options.config||{},motion=({"static":0,"subtle":.25,"dynamic":.65,"immersive":1})[cfg.motion]??.65;
 const t=(Number.isFinite(options.time)?options.time:0)*motion;
 const moving=cfg.camera!==false&&motion!==0;
 const driftX=moving?Math.sin(t*.31)*1.25:0,driftY=moving?Math.cos(t*.25)*.55:0;
 const zoom=moving?1.045+.009*Math.sin(t*.24):1;
 const intensity=Math.max(0,Math.min(100,Number.isFinite(cfg.intensity)?cfg.intensity:45))/100;
 const sat=cfg.lighting_effects===false?1:cfg.lighting==="minimal"?.89:cfg.lighting==="realistic"?1.02:1.08+intensity*.17;
 return {asset:"universe/office3d/"+room+(wide?"-landscape.png":"-portrait.png"),
   transform:"translate("+driftX.toFixed(3)+"%,"+driftY.toFixed(3)+"%) scale("+zoom.toFixed(4)+")",
   filter:"saturate("+sat.toFixed(3)+") brightness("+(cfg.lighting==="minimal"?".94":"1.02")+")",position:"50% 50%",
   scrim:"linear-gradient(180deg,#081022d9 0%,#0810227a 15%,#08102215 27%,transparent 44%,transparent 63%,#08102240 76%,#081022b5 91%,#081022e0 100%)"};
}
