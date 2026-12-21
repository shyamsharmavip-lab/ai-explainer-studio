"use client";
import React,{useMemo,useState} from "react";
import {Orbit,ChevronDown} from "lucide-react";
import {catalog,type UniverseConfig} from "./config";
import {renderUniverse} from "./render.mjs";
import {colorfulFrame,isColorful} from "./colorful.mjs";
const selectClass="mt-1 block w-full rounded-lg bg-[#070B14] border border-white/15 px-3 py-2 text-xs text-white focus:border-cyan-400";
const automatic=[{id:"colorful-hybrid",name:"Colorful Hybrid (12 worlds)"},{id:"colorful-auto",name:"Colorful Automatic"},{id:"auto",name:"AI Automatic (all 30)"},{id:"hybrid",name:"Hybrid Multi-Universe (all 30)"},{id:"off",name:"Original background"}];
const colorful=catalog.filter(isColorful),classic=catalog.filter(x=>!isColorful(x));
const opts=[...automatic,...colorful,...classic];
export function UniverseSettings({value,onChange,disabled}:{value:UniverseConfig;onChange:(v:UniverseConfig)=>void;disabled:boolean}){
 const [expanded,setExpanded]=useState(false);
 const [gallery,setGallery]=useState(false);
 const update=<K extends keyof UniverseConfig>(key:K,val:UniverseConfig[K])=>onChange({...value,[key]:val});
 const spec=catalog.find(x=>x.id===value.style)||catalog.find(x=>x.id===(value.style.startsWith("colorful")?"cloud-candy-city":"glassmorphism"))!;
 const imageFrame=useMemo(()=>colorfulFrame(spec,{width:780,height:320,time:2,config:value}),[spec,value]);
 const preview=useMemo(()=>imageFrame?"":renderUniverse(spec,{width:780,height:320,time:2,config:value,namespace:"preview"}),[spec,value,imageFrame]);
 return <fieldset disabled={disabled} className="rounded-2xl border border-cyan-500/25 bg-[#0A1421] p-4 space-y-3 disabled:opacity-50">
  <legend className="px-2 text-sm font-semibold text-cyan-200 flex gap-2 items-center"><Orbit className="h-4 w-4"/> Universe Style Engine</legend>
  {disabled?<p className="text-xs text-slate-400">Legacy 2D uses its original background. Select another storyboard to enable universe styles.</p>:<>
   <div className="relative h-44 sm:h-52 rounded-xl border border-white/10 overflow-hidden bg-[#070B14]">
    {value.style!=="off"&&(imageFrame?<><img src={"/"+imageFrame.asset} alt={spec.name+" background preview"} className="absolute inset-0 h-full w-full object-cover" style={{objectPosition:imageFrame.position,filter:imageFrame.filter}}/><div className="absolute inset-0 bg-gradient-to-t from-[#09101E]/95 via-[#09101E]/10 to-transparent"/></>:<div className="absolute inset-0 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{__html:preview}}/>)}
    <div className="absolute left-3 bottom-3 right-3">
      <div className="text-sm font-bold text-white">{opts.find(x=>x.id===value.style)?.name}</div>
      <p className="text-[11px] text-slate-300">{value.style==="off"?"Keep the original storyboard visuals.":value.style==="colorful-auto"?"Chooses one of the 12 colorful environments.":value.style==="colorful-hybrid"?"Changes colorful worlds according to the scene; sample preview shown.":value.style==="auto"?"Selects one environment using the overall topic.":value.style==="hybrid"?"Selects matching environments per scene; preview shows one example.":spec.description}</p>
    </div>
   </div>
   <label className="block text-xs text-slate-300">Universe style<select className={selectClass} value={value.style} onChange={e=>update("style",e.target.value)}><optgroup label="Automatic modes">{automatic.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</optgroup><optgroup label="Colorful Cinematic Collection · 12">{colorful.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</optgroup><optgroup label="Classic Universe Collection · 18">{classic.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</optgroup></select></label>
   <button type="button" className="flex w-full text-xs font-semibold text-cyan-200 items-center justify-between" onClick={()=>setGallery(!gallery)} aria-expanded={gallery}>Browse colorful worlds <ChevronDown className={`h-4 w-4 transition-transform ${gallery?"rotate-180":""}`}/></button>
   {gallery&&<div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{colorful.map(s=><button key={s.id} type="button" onClick={()=>update("style",s.id)} aria-pressed={value.style===s.id} className={`relative overflow-hidden rounded-lg border text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 ${value.style===s.id?"border-cyan-400 ring-2 ring-cyan-400/50":"border-white/15"}`}><img src={"/"+s.asset} alt="" loading="lazy" className="w-full h-24 object-cover"/><div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent"/><span className="absolute bottom-2 left-2 right-2 text-[10px] leading-tight font-semibold text-white">{s.name}</span></button>)}</div>}
   {value.style!=="off"&&<>
   <div className="grid grid-cols-2 gap-3">
     <label className="text-xs text-slate-300">Environment lighting<select className={selectClass} value={value.lighting} onChange={e=>update("lighting",e.target.value)}>{["cinematic","neon","realistic","minimal","auto"].map(v=><option key={v} value={v}>{v==="auto"?"AI Automatic":v[0].toUpperCase()+v.slice(1)}</option>)}</select></label>
     <label className="text-xs text-slate-300">Background motion<select className={selectClass} value={value.motion} onChange={e=>update("motion",e.target.value)}>{["subtle","dynamic","immersive","static"].map(v=><option key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</option>)}</select></label>
   </div>
   <label className="block text-xs text-slate-300">Visual effects intensity <span className="float-right font-semibold text-cyan-200">{value.intensity}%</span><input className="block w-full mt-2 accent-cyan-400" type="range" min={0} max={100} step={5} value={value.intensity} onChange={e=>update("intensity",Number(e.target.value))}/></label>
   <label className="block text-xs text-slate-300">Universe transitions<select className={selectClass} value={value.transition} onChange={e=>update("transition",e.target.value)}>{[["portal","Seamless portal"],["zoom","Cinematic zoom"],["particles","Particle transformation"],["morph","Digital dissolve"],["auto","AI Automatic"],["cut","Direct cut"]].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
   <button type="button" className="flex w-full text-xs text-cyan-200 items-center justify-between" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded}>Environment controls<ChevronDown className={`h-4 w-4 transition-transform ${expanded?"rotate-180":""}`}/></button>
   {expanded&&<div className="space-y-2">{([["grounding","Presenter grounding & ambient light"],["camera","Dynamic camera movement"],["lighting_effects","Atmospheric lighting"],["particles","Context-aware particles"],["scene_switching","Scene-based switching (Hybrid mode)"]] as const).map(([key,label])=><label key={key} className="flex gap-2 items-center text-xs text-slate-300"><input type="checkbox" checked={value[key]} onChange={e=>update(key,e.target.checked)}/>{label}</label>)}</div>}
   </>}
  </>}
 </fieldset>;
}
