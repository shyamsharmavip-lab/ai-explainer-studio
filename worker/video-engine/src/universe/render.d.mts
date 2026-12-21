export interface UniverseSpec {id:string;name:string;description:string;accent:string;secondary:string;base:string;keywords:string[];collection?:string;asset?:string;particle?:string}
export interface UniverseConfig {style:string;lighting:string;motion:string;intensity:number;transition:string;camera:boolean;grounding:boolean;lighting_effects:boolean;particles:boolean;scene_switching:boolean}
export function renderUniverse(spec:UniverseSpec|undefined,options?:{width?:number;height?:number;time?:number;progress?:number;adventurePhase?:import("./adventure.mjs").AdventurePhase;config?:Partial<UniverseConfig>;namespace?:string}):string;
export function transitionState(transition:string,frame:number,fps:number,changed:boolean):{blend:number;scale:number;ring:number;particles:number};
