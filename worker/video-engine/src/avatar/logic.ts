// Pure frame-based logic shared by renderer, tests and offline sample exporter.
export type AvatarPosition = "auto"|"left"|"right"|"corner"|"hook";
export interface AvatarConfig {style:"immersive"|"rigged"|"futuristic"|"3d"|"realistic"|"none"; position:AvatarPosition; presence:number; lip_sync:boolean; gestures:boolean;outfit?:"adaptive"|"signature"|"casual"|"professional";walking?:boolean;cinematic_camera?:boolean}
export type AvatarPlacement="left"|"right"|"corner"|"hook"|"ending";
export type SpeechScene={scene_template:string; phase?:string; adventure_phase?:string; durationInFrames:number; words?:{word:string;startFrame:number;endFrame:number}[]; visemes?:{phone:string;startFrame:number;endFrame:number}[]; speech_envelope?:number[]; speech_sample_hz?:number; audioFile?:string};
export const defaultAvatar:AvatarConfig={style:"rigged",position:"auto",presence:60,lip_sync:true,gestures:true};
const clamp=(n:number,min=0,max=1)=>Math.min(max,Math.max(min,n));
export type PresenceWindow={sceneIndex:number;start:number;end:number;position:AvatarPlacement};
export function avatarWindows(scenes:SpeechScene[],config?:AvatarConfig,eligible=(s:SpeechScene)=>true):PresenceWindow[]{
 if(!config||!["immersive","rigged","futuristic","3d","realistic"].includes(config.style)||!(config.presence>0)||!scenes.length)return [];
 const all=scenes.map((s,i)=>({i,d:Math.max(1,Math.round(s.durationInFrames||90)),ok:eligible(s)}));
 const available=all.filter(x=>x.ok),total=all.reduce((a,s)=>a+s.d,0);
 const target=Math.min(available.reduce((a,s)=>a+s.d,0),Math.round(total*clamp(config.presence/100)));
 if(!target||!available.length)return [];
 const manual=config.position!=="auto"?config.position:null;
 if(available.length===1){
  const {i,d}=available[0]; if(target===1||target===d||manual)return [{sceneIndex:i,start:0,end:target,position:manual||"hook"}];
  const first=Math.ceil(target/2);return [{sceneIndex:i,start:0,end:first,position:"hook"},{sceneIndex:i,start:d-(target-first),end:d,position:"ending"}];
 }
 // Reserve the first and last eligible scenes, plus two evenly spaced interior sections.
 const count=Math.min(available.length,4,target),picks=new Set<number>();
 if(count===1){const x=available[0];return [{sceneIndex:x.i,start:0,end:1,position:manual||"hook"}]}
 for(let j=0;j<count;j++)picks.add(Math.round(j*(available.length-1)/(count-1)));
 let capacity=[...picks].reduce((sum,i)=>sum+available[i].d,0);
 for(let j=1;capacity<target&&j<available.length-1;j++){if(!picks.has(j)){picks.add(j);capacity+=available[j].d}}
 const selected=[...picks].sort((a,b)=>a-b).map(i=>available[i]);
 // Every selected section receives at least one frame. Distribute the remaining budget
 // proportionally across free capacity, largest remainder gives an exact frame count.
 const extras=target-selected.length,free=capacity-selected.length;
 const alloc=selected.map((x,i)=>{const exact=free?extras*(x.d-1)/free:0;return {i,n:1+Math.floor(exact),remainder:exact-Math.floor(exact)}});
 let left=target-alloc.reduce((sum,a)=>sum+a.n,0);
 for(const a of [...alloc].sort((a,b)=>b.remainder-a.remainder||a.i-b.i)){if(left<=0)break;if(a.n<selected[a.i].d){a.n++;left--}}
 return selected.map((x,i)=>{const n=alloc[i].n,last=i===selected.length-1;return {sceneIndex:x.i,start:last?x.d-n:0,end:last?x.d:n,position:manual||(i===0?"hook":last?"ending":i%2?"left":"right")}});
}
export function avatarWindowAt(windows:PresenceWindow[],sceneIndex:number,frame:number){return windows.find(w=>w.sceneIndex===sceneIndex&&frame>=w.start&&frame<w.end)}
export function avatarScenes(scenes:SpeechScene[],config?:AvatarConfig):Set<number>{return new Set(avatarWindows(scenes,config).map(w=>w.sceneIndex))}
export function placement(scene:SpeechScene,config:AvatarConfig,index=0):AvatarPlacement{
 if(config.position!=="auto")return config.position;
 if(scene.scene_template==="bug_explosion")return "hook";
 if(["technical_showdown","performance_analytics","exploded_architecture","database_universe","live_execution"].includes(scene.scene_template))return "corner";
 if(["data_flow_journey","ai_agent_universe","macro_discovery"].includes(scene.scene_template))return "right";
 if(scene.phase==="HOOK")return "hook";
 return index%2===0?"left":"right";
}
export type Rect={left:number;top:number;width:number;height:number};
export function avatarLayout(width:number,height:number,pos:AvatarPlacement):{avatar:Rect;stage:Rect;detailsTop:number;detailsBottom:number;titleTop:number}{
 const wide=width/height>1.2;
 if(wide){
  if(pos==="hook"||pos==="ending")return {avatar:{left:width*.38,top:height*.23,width:width*.24,height:height*.45},stage:{left:width*.04,top:height*.68,width:width*.92,height:height*.13},detailsTop:height*.82,detailsBottom:height*.10,titleTop:height*.075};
  const left=pos==="left"||pos==="corner";
  return {avatar:{left:width*(left?.025:.665),top:height*.26,width:width*.31,height:height*.61},stage:{left:width*(left?.33:.025),top:height*.20,width:width*.63,height:height*.48},detailsTop:height*.70,detailsBottom:height*.17,titleTop:height*.075};
 }
 if(pos==="hook"||pos==="ending"){
  return {avatar:{left:width*.20,top:height*.235,width:width*.60,height:height*.37},stage:{left:width*.08,top:height*.59,width:width*.84,height:height*.19},detailsTop:height*.79,detailsBottom:height*.13,titleTop:height*.10};
 }
 if(pos==="corner"){
  return {avatar:{left:width*.035,top:height*.63,width:width*.31,height:height*.215},stage:{left:width*.025,top:height*.245,width:width*.95,height:height*.39},detailsTop:height*.65,detailsBottom:height*.14,titleTop:height*.10};
 }
 const left=pos==="left";
 return {avatar:{left:width*(left?.015:.645),top:height*.40,width:width*.34,height:height*.31},stage:{left:width*(left?.35:.025),top:height*.245,width:width*.63,height:height*.42},detailsTop:height*.73,detailsBottom:height*.14,titleTop:height*.10};
}
export function speechPose(scene:SpeechScene,frame:number,fps:number,speed:number,lipSync:boolean){
 if(!lipSync||!scene.audioFile)return {mouth:0,shape:"rest"};
 const samples=scene.speech_envelope; const sampleAt=frame/fps*(speed||1)*(scene.speech_sample_hz||30);
 const word=scene.words?.find(w=>frame>=w.startFrame&&frame<w.endFrame);
 let a=0;
 if(samples?.length&&sampleAt>=0&&sampleAt<samples.length){
    const i=Math.floor(sampleAt),next=samples[Math.min(samples.length-1,i+1)];
    a=clamp((samples[i]*(1-(sampleAt-i))+next*(sampleAt-i))||0);
 }else if(!samples?.length&&word){a=.35+.3*Math.abs(Math.sin((frame-word.startFrame)/fps*19));}
 const chars=Array.from(word?.word.toLowerCase().replace(/[\p{P}\p{S}]/gu,"")||"");
 const progress=word?clamp((frame-word.startFrame)/Math.max(1,word.endFrame-word.startFrame)):0;
 const letter=chars[Math.min(chars.length-1,Math.floor(progress*chars.length))]||"";
 const shape=/[bmpपबमभ]/u.test(letter)?"closed":/[ouowोौूु]/u.test(letter)?"round":/[eiayीिेै]/u.test(letter)?"wide":"open";
 return {mouth:a<.055?0:Math.pow(a,.72)*(shape==="closed"?.12:1),shape:a<.055?"rest":shape};
}

// Pre-rendered GIF poses, selected deterministically per output frame.
export function futuristicFrame(scene:SpeechScene,frame:number,fps:number,speed:number,config:AvatarConfig):number{
 const cycle=Math.floor(Math.max(0,frame)/Math.max(1,fps)*25/3)%12;
 if(!config.gestures&&!config.lip_sync)return 0;
 if(!config.lip_sync)return cycle;
 const pose=speechPose(scene,frame,fps,speed,true);
 // Smooth chatter using neighboring samples, but gate silence/closed consonants at the
 // exact current narration frame (no speaking during gaps or after audio ends).
 const mouth=pose.mouth===0||pose.shape==="closed"?0:
   .62*pose.mouth+.23*speechPose(scene,Math.max(0,frame-1),fps,speed,true).mouth+
   .15*speechPose(scene,frame+1,fps,speed,true).mouth;
 const speaking=mouth>.14;
 if(!config.gestures)return speaking?(mouth>.62?2:1):0;
 const choices=speaking?[1,2,3,4,5]:[0,6,7,8,9,10,11];
 const aperture=[.02,.38,.72,.9,.82,.58,.04,.02,.04,.02,.02,.02];
 // Amplitude dominates; cycle supplies secondary motion, using circular distance.
 return choices.reduce((prev,i)=>{
  const score=(j:number)=>2.4*Math.abs(aperture[j]-mouth)+.10*Math.min(Math.abs(j-cycle),12-Math.abs(j-cycle));
  return score(i)<score(prev)?i:prev
 });
}
export const futuristicAsset=(index:number)=>"avatar/futuristic/frame-"+String(index).padStart(2,"0")+".png";
