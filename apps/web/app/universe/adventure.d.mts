import type {UniverseSpec,UniverseConfig} from "./render.mjs";
export type AdventurePhase="hook"|"investigate"|"hunt"|"fix"|"resolve";
export const ADVENTURE_IDS:string[];
export const ADVENTURE_PHASES:AdventurePhase[];
export function isAdventure(spec:UniverseSpec|undefined):boolean;
export function adventurePhase(spec:UniverseSpec|undefined,phase?:string):AdventurePhase;
export function adventureState(spec:UniverseSpec,options?:{time?:number;progress?:number;adventurePhase?:AdventurePhase;config?:Partial<UniverseConfig>}):{phase:AdventurePhase;time:number;progress:number;intensity:number;scan:number;bugCount:number;capture:number;drift:number;particles:boolean;light:number;calm:boolean;isHunt:boolean;isFix:boolean};
export function renderAdventure(spec:UniverseSpec|undefined,options?:{width?:number;height?:number;time?:number;progress?:number;adventurePhase?:AdventurePhase;config?:Partial<UniverseConfig>;namespace?:string}):string;
