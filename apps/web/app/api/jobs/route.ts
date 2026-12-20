import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const {
      topic,
      voiceId = "en-US-AndrewNeural",
      aspectRatio = "9:16",
      duration = "60s",
      template = "cloud-walkthrough",
      humorMode = true,
      includeGraphs = true,
      videoSpeed = 1.0,
      pacingMode = "adaptive",
      voiceSpeed = 1.1,
      quality = "1080p",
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
      return NextResponse.json(
        { error: "Missing GITHUB_PAT in Vercel Environment Variables" },
        { status: 500 }
      );
    }

    // Embed speed/pacing metadata into the prompt header so existing workflow inputs stay compatible
    const enrichedPrompt = `[CONFIG: speed=${videoSpeed}x | pacing=${pacingMode} | voice_speed=${voiceSpeed}x | quality=${quality}]\n${topic.trim()}`;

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
      return NextResponse.json(
        { error: `Failed to trigger cloud render (${ghRes.status}): ${ghErr}` },
        { status: 502 }
      );
    }

    return NextResponse.json({ project });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}