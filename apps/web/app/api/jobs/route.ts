import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json({ error: "Missing Supabase credentials" }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const {
      topic,
      voiceId = "en-IN-PrabhatNeural",
      aspectRatio = "9:16",
      duration = "60s",
      template = "ai-automatic",
      theme = "cinematic-tech",
      language = "hinglish",
      audienceLevel = "intermediate",
      voiceSpeed = 1.05,
      videoSpeed = 1.0,
      humorMode = true,
      includeGraphs = true,
      enableSfx = true,
      enableBgm = true,
    } = await req.json();

    if (!topic || !topic.trim()) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const { data: project, error } = await supabase
      .from("video_projects")
      .insert({
        topic: topic.trim().slice(0, 200),
        voice_id: voiceId,
        aspect_ratio: aspectRatio,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const owner = process.env.GITHUB_OWNER || "shyamsharmavip-lab";
    const repo = process.env.GITHUB_REPO || "ai-explainer-studio";
    const pat = process.env.GITHUB_PAT;
    if (!pat) {
      return NextResponse.json({ error: "Missing GITHUB_PAT" }, { status: 500 });
    }

    const enrichedPrompt = `[CONFIG: theme=${theme} | lang=${language} | audience=${audienceLevel} | voice_speed=${voiceSpeed} | video_speed=${videoSpeed} | sfx=${enableSfx} | bgm=${enableBgm}]\n${topic.trim()}`;

    const ghRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/workflows/cloud-render.yml/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${pat}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ref: "main",
          inputs: {
            project_id: String(project.id),
            topic: enrichedPrompt.slice(0, 60000),
            voice_id: voiceId,
            aspect_ratio: aspectRatio,
            duration,
            template,
            humor_mode: String(humorMode),
            include_graphs: String(includeGraphs),
          },
        }),
      }
    );

    if (!ghRes.ok) {
      const ghErr = await ghRes.text();
      return NextResponse.json({ error: `Dispatch failed (${ghRes.status}): ${ghErr}` }, { status: 502 });
    }

    return NextResponse.json({ project });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}