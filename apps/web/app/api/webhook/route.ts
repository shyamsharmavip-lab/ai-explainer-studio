import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const headerSecret =
      req.headers.get("x-webhook-secret") ||
      (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const expectedSecret = process.env.WEBHOOK_SECRET;

    if (!expectedSecret || headerSecret !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: "Missing Supabase credentials" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const body = await req.json();

    const projectId = body.projectId ?? body.project_id;
    const status = body.status;
    const progress = body.progress;
    const videoUrl = body.videoUrl ?? body.video_url;
    const errorMessage = body.errorMessage ?? body.error_message;

    if (!projectId) {
      return NextResponse.json({ error: "projectId is required" }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (status !== undefined) updatePayload.status = status;
    if (progress !== undefined) updatePayload.progress = progress;
    if (videoUrl !== undefined && videoUrl !== null) updatePayload.video_url = videoUrl;
    if (errorMessage !== undefined && errorMessage !== null) updatePayload.error_message = errorMessage;
    else if (status !== undefined && status !== "FAILED") updatePayload.error_message = null;

    const { data, error } = await supabase
      .from("video_projects")
      .update(updatePayload)
      .eq("id", projectId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ project: data });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}