import {sanitizeUniverse} from "../../universe/config";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const choices = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? value as T : fallback;
const number = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const flag = (value: unknown, fallback = true) => typeof value === "boolean" ? value : fallback;

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const pat = process.env.GITHUB_PAT;
  if (!url || !key || !pat) return NextResponse.json({error:"Missing server credentials"}, {status:500});
  const db = createClient(url, key);
  let projectId: string | undefined;
  let uploadedPath: string | undefined;
  try {
    const body = await req.json();
    if (typeof body.topic !== "string" || !body.topic.trim()) return NextResponse.json({error:"Prompt is required"}, {status:400});
    if (body.scriptMode !== undefined && body.scriptMode !== "ai" && body.scriptMode !== "manual") return NextResponse.json({error:"Invalid script generation mode"},{status:400});
    const topic = body.topic.trim();
    const bytes = new TextEncoder().encode(topic);
    if (topic.split(/\s+/u).length > 100000 || bytes.length > 4_000_000) return NextResponse.json({error:"Prompt exceeds 100,000 words or 4 MB UTF-8"}, {status:413});
    const voiceId = choices(body.voiceId, ["en-IN-PrabhatNeural","hi-IN-MadhurNeural"], "en-IN-PrabhatNeural");
    const aspectRatio = choices(body.aspectRatio, ["9:16","16:9","1:1","4:5"], "9:16");
    const duration = choices(body.duration, ["15s","30s","45s","60s","90s","3m","5m","Auto"], "60s");
    const template = choices(body.template, ["ai-automatic","cloud-walkthrough","motion-graphics","code-walkthrough","chaos-clarity","dark-dev","bug_explosion","floating_code_studio","exploded_architecture","data_flow_journey","chaos_to_clarity","live_execution","ai_agent_universe","technical_showdown","macro_discovery","database_universe","performance_analytics","developer_walkthrough","legacy-2d"], "ai-automatic");
    const universe=sanitizeUniverse(body.universe);
    if(template==="legacy-2d") universe.style="off";
    const config = {
      scriptMode:choices(body.scriptMode,["ai","manual"],"ai"),
      universe,
      theme: typeof body.theme === "string" ? body.theme.slice(0,80) : "cinematic-tech",
      language: choices(body.language, ["hinglish","english"], "hinglish"),
      audienceLevel: choices(body.audienceLevel, ["beginner","intermediate","advanced"], "intermediate"),
      voiceProfile:choices(body.voiceProfile, ["indian-tech-mentor","energetic-tech-creator","premium-ai-explainer"], "indian-tech-mentor"),
      voiceSpeed: number(body.voiceSpeed,.75,1.5,1.0), videoSpeed:number(body.videoSpeed,.5,2,1),
      pacingMode: choices(body.pacingMode, ["slow","normal","fast","ultra-fast","cinematic","adaptive"], "adaptive"),
      quality: choices(body.quality, ["1080p","1080p60","720p"], "1080p"),
      avatarStyle:choices(body.avatarStyle === "realistic" ? "3d" : body.avatarStyle, ["immersive","rigged","futuristic","3d","none"], "immersive"),
      avatarPosition:choices(body.avatarPosition, ["auto","left","right","corner","hook"], "auto"),
      avatarPresence:number(body.avatarPresence,0,100,60),
      avatarLipSync:flag(body.avatarLipSync), avatarGestures:flag(body.avatarGestures),
      avatarOutfit:choices(body.avatarOutfit, ["adaptive","signature","casual","professional"], "adaptive"),
      avatarWalking:flag(body.avatarWalking), avatarCinematicCamera:flag(body.avatarCinematicCamera),
      enableSfx:flag(body.enableSfx), enableBgm:flag(body.enableBgm),
    };
    const {data:project,error} = await db.from("video_projects").insert({topic:topic.slice(0,200),voice_id:voiceId,aspect_ratio:aspectRatio}).select().single();
    if(error) throw error;
    projectId = String(project.id);
    // Keep all prompt text out of public GitHub workflow-dispatch inputs.
    let dispatchTopic = topic;
    {
      uploadedPath = `${projectId}/prompt.txt`;
      const {error:storageError} = await db.storage.from("video-prompts").upload(uploadedPath,bytes,{contentType:"text/plain; charset=utf-8",upsert:false});
      if(storageError) throw new Error("Could not store prompt. Apply the private video-prompts bucket migration: "+storageError.message);
      dispatchTopic = "@storage:" + uploadedPath;
    }
    const owner = process.env.GITHUB_OWNER || "shyamsharmavip-lab";
    const repo = process.env.GITHUB_REPO || "ai-explainer-studio";
    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/workflows/cloud-render.yml/dispatches`,{
      method:"POST",headers:{Authorization:`Bearer ${pat}`,Accept:"application/vnd.github+json","Content-Type":"application/json"},
      body:JSON.stringify({ref:process.env.GITHUB_RENDER_REF || "main",inputs:{
        project_id:projectId,topic:dispatchTopic,voice_id:voiceId,aspect_ratio:aspectRatio,duration,template,
        humor_mode:String(flag(body.humorMode)),include_graphs:String(flag(body.includeGraphs)),config_json:JSON.stringify(config)
      }})
    });
    if(!response.ok) throw new Error("Render dispatch failed (HTTP "+response.status+")");
    return NextResponse.json({project});
  } catch(err) {
    const message = err instanceof Error ? err.message : (typeof err === "object" && err && "message" in err ? String(err.message) : "Internal server error");
    if(projectId) await db.from("video_projects").update({status:"FAILED",error_message:message}).eq("id",projectId);
    if(uploadedPath) await db.storage.from("video-prompts").remove([uploadedPath]);
    return NextResponse.json({error:message},{status:500});
  }
}
