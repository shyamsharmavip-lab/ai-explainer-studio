import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const {
    topic,
    voiceId,
    aspectRatio,
    duration = "60s",
    template = "cloud-walkthrough",
    humorMode = true,
    includeGraphs = true,
  } = await req.json();

  const { data: project, error } = await supabase
    .from("video_projects")
    .insert({
      topic,
      voice_id: voiceId,
      aspect_ratio: aspectRatio,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const ghRes = await fetch(
    `https://api.github.com/repos/${process.env.GITHUB_OWNER}/${process.env.GITHUB_REPO}/actions/workflows/cloud-render.yml/dispatches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GITHUB_PAT}`,
        Accept: "application/vnd.github+json",
      },
      body: JSON.stringify({
        ref: "main",
        inputs: {
          project_id: String(project.id),
          topic,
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
      { error: `Failed to trigger cloud render: ${ghErr}` },
      { status: 502 }
    );
  }

  return NextResponse.json({ project });
}