import type {UniverseSpec,UniverseConfig} from "./render.mjs";
export function isColorful(spec:UniverseSpec|undefined):boolean;
export interface ColorfulParticle{x:number;y:number;size:number;opacity:number;color:string;rotation:number;shape:string}
export interface ColorfulFrame{asset:string;transform:string;filter:string;position:string;particles:ColorfulParticle[];scrim:string;atmosphere:string}
export function colorfulFrame(spec:UniverseSpec|undefined,options?:{width?:number;height?:number;time?:number;config?:Partial<UniverseConfig>}):ColorfulFrame|undefined;
