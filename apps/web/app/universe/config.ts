import catalog from "./catalog.json";
import type {UniverseConfig} from "./render.mjs";
export {catalog};
export type {UniverseConfig};
export const defaultUniverse:UniverseConfig={style:"colorful-hybrid",lighting:"cinematic",motion:"dynamic",intensity:45,transition:"portal",camera:true,grounding:true,lighting_effects:true,particles:true,scene_switching:true};
const styleIds=["off","auto","hybrid","colorful-auto","colorful-hybrid",...catalog.map(x=>x.id)];
export function sanitizeUniverse(raw:unknown):UniverseConfig{
 const v=raw&&typeof raw==="object"?raw as Record<string,unknown>:{};
 const choice=(key:keyof UniverseConfig,values:string[],fallback:string)=>typeof v[key]==="string"&&values.includes(v[key] as string)?v[key] as string:fallback;
 const flag=(key:keyof UniverseConfig)=>typeof v[key]==="boolean"?v[key] as boolean:true;
 return {style:choice("style",styleIds,defaultUniverse.style),lighting:choice("lighting",["cinematic","neon","realistic","minimal","auto"],"cinematic"),motion:choice("motion",["subtle","dynamic","immersive","static"],"dynamic"),intensity:typeof v.intensity==="number"&&Number.isFinite(v.intensity)?Math.round(Math.min(100,Math.max(0,v.intensity))):45,transition:choice("transition",["portal","zoom","particles","morph","auto","cut"],"portal"),camera:flag("camera"),grounding:flag("grounding"),lighting_effects:flag("lighting_effects"),particles:flag("particles"),scene_switching:flag("scene_switching")};
}
