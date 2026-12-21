import type {UniverseSpec,UniverseConfig} from "./render.mjs";
export const OFFICE_IDS:string[];
export const CINEMATIC_ADVENTURE_ID:string;
export function isOffice(spec:UniverseSpec|undefined):boolean;
export function isCinematicAdventure(id:string|undefined):boolean;
export function isOfficeBacked(spec:UniverseSpec|undefined):boolean;
export function officeFrame(spec:UniverseSpec|undefined,options?:{width?:number;height?:number;time?:number;config?:Partial<UniverseConfig>}):{asset:string;transform:string;filter:string;position:string;scrim:string}|undefined;
