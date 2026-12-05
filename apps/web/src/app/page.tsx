"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

interface VideoProject {
  id: string;
  topic: string;
  voice_id: string;
  aspect_ratio: string;
  status: string;
  progress: number;
  video_url?: string | null;
  error_message?: string | null;
  created_at: string;
}

interface SurveyItem {
  title: string;
  source: "LIVE TREND" | "CURATED 60s";
}

interface SurveyNiche {
  slug: string;
  label: string;
  badgeIcon: string;
  accentHex: string;
  items: SurveyItem[];
}

const VOICES = [
  { id: "en-US-AndrewNeural", label: "Andrew (US Male — Clear & Engaging)" },
  { id: "en-US-AriaNeural", label: "Aria (US Female — Crisp Tech)" },
  { id: "en-US-GuyNeural", label: "Guy (US Male — Energetic)" },
  { id: "en-IN-PrabhatNeural", label: "Prabhat (Indian Male — Natural)" },
  { id: "en-IN-NeerjaNeural", label: "Neerja (Indian Female — Natural)" },
  { id: "en-GB-RyanNeural", label: "Ryan (UK Male — Studio)" },
];

export default function Home() {
  const [topic, setTopic] = useState("");
  const [voiceId, setVoiceId] = useState("en-US-AndrewNeural");
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "16:9">("9:16");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [surveyNiches, setSurveyNiches] = useState<SurveyNiche[]>([]);
  const [activeNicheSlug, setActiveNicheSlug] = useState("salesforce_agentforce");
  const [loadingSurvey, setLoadingSurvey] = useState(true);
  const [triggeringTitle, setTriggeringTitle] = useState<string | null>(null);

  const fetchProjects = async () => {
    if (!supabase) {
      setLoadingProjects(false);
      return;
    }
    const { data, error } = await supabase
      .from("video_projects")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);

    if (!error && data) {
      setProjects(data as VideoProject[]);
    }
    setLoadingProjects(false);
  };

  const loadTrendingSurvey = async () => {
    setLoadingSurvey(true);
    try {
      const res = await fetch("/api/trending");
      const data = await res.json();
      if (data?.niches) {
        setSurveyNiches(data.niches);
      }
    } catch (err) {
      console.error("Failed to load trending survey:", err);
    } finally {
      setLoadingSurvey(false);
    }
  };

  useEffect(() => {
    fetchProjects();
    loadTrendingSurvey();

    if (!supabase) return;

    const channel = supabase
      .channel("video_projects_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "video_projects" },
        () => {
          fetchProjects();
        }
      )
      .subscribe();

    const pollInterval = setInterval(fetchProjects, 8000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          voiceId,
          aspectRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to dispatch video render");
      }
      setTopic("");
      await fetchProjects();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const triggerTrendingShort = async (selectedTitle: string) => {
    setTriggeringTitle(selectedTitle);
    setTopic(selectedTitle);
    setAspectRatio("9:16");
    setSubmitError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: selectedTitle,
          voiceId,
          aspectRatio: "9:16",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to dispatch video render");
      }
      await fetchProjects();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Dispatch failed");
    } finally {
      setTriggeringTitle(null);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* TOP HEADER */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/10 border border-sky-500/30 px-3 py-1 text-xs font-extrabold text-sky-400 tracking-wide mb-2">
              <span>☁ CLOUD &amp; CODE 60</span>
              <span>•</span>
              <span>60FPS AI STUDIO</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              AI Explainer Video Studio
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Turn any Salesforce, Microsoft, AI/LLM, Claude, Math, or Career topic into a 60fps UI walkthrough.
            </p>
          </div>
        </header>

        {/* GENERATOR FORM CARD */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6 shadow-xl">
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Video Topic or Question
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., How Agentforce Reasoning Engine chooses Apex Actions"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Narrator Voice
                </label>
                <select
                  value={voiceId}
                  onChange={(e) => setVoiceId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Format &amp; Aspect Ratio
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAspectRatio("9:16")}
                    className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                      aspectRatio === "9:16"
                        ? "border-sky-500 bg-sky-500/20 text-sky-300"
                        : "border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600"
                    }`}
                  >
                    📱 9:16 Reels / Shorts
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio("16:9")}
                    className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                      aspectRatio === "16:9"
                        ? "border-sky-500 bg-sky-500/20 text-sky-300"
                        : "border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600"
                    }`}
                  >
                    🖥️ 16:9 YouTube
                  </button>
                </div>
              </div>
            </div>

            {submitError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !topic.trim()}
              className="w-full rounded-xl bg-sky-500 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-sky-500/20 hover:bg-sky-400 disabled:opacity-50 transition"
            >
              {submitting ? "Dispatching to Cloud Worker..." : "⚡ Generate Explainer Video"}
            </button>
          </form>
        </section>

        {/* SMART TRENDING SURVEY EXPLORER */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 shadow-xl backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-teal-400 animate-pulse" />
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Smart Trending Niche Survey
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Live developer trends &amp; curated 60s lessons — one-tap to render in niche-matched 9:16 templates
              </p>
            </div>

            <button
              type="button"
              onClick={loadTrendingSurvey}
              disabled={loadingSurvey}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
            >
              {loadingSurvey ? "Scanning..." : "↻ Refresh Survey"}
            </button>
          </div>

          {/* Niche Selector Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
            {surveyNiches.map((niche) => {
              const isSelected = niche.slug === activeNicheSlug;
              return (
                <button
                  key={niche.slug}
                  type="button"
                  onClick={() => setActiveNicheSlug(niche.slug)}
                  style={
                    isSelected
                      ? { backgroundColor: niche.accentHex, borderColor: niche.accentHex }
                      : undefined
                  }
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    isSelected
                      ? "text-white shadow-md"
                      : "border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <span className="mr-1.5">{niche.badgeIcon}</span>
                  {niche.label}
                </button>
              );
            })}
          </div>

          {/* Topic Cards for Selected Niche */}
          {loadingSurvey ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-24 animate-pulse rounded-xl bg-slate-800/60" />
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {(surveyNiches.find((n) => n.slug === activeNicheSlug)?.items || []).map(
                (item, idx) => {
                  const alreadyRendered = projects.some(
                    (p) => p.topic?.toLowerCase().trim() === item.title.toLowerCase().trim()
                  );
                  const isTriggering = triggeringTitle === item.title;

                  return (
                    <div
                      key={idx}
                      className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4 hover:border-slate-700 transition"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wider ${
                              item.source === "LIVE TREND"
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                : "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                            }`}
                          >
                            {item.source}
                          </span>

                          {alreadyRendered && (
                            <span className="text-[10px] font-bold text-amber-400">
                              ✓ Already Rendered
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-semibold text-slate-100 leading-snug">
                          {item.title}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => triggerTrendingShort(item.title)}
                          disabled={isTriggering}
                          className="flex-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400 disabled:opacity-50 transition"
                        >
                          {isTriggering ? "Dispatching..." : "⚡ Render 9:16 Short"}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setTopic(item.title);
                            setAspectRatio("9:16");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </section>

        {/* RENDER QUEUE & VIDEO GALLERY */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Recent Renders</h2>
            <span className="text-xs text-slate-400">{projects.length} videos</span>
          </div>

          {loadingProjects ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
              Loading studio queue...
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
              No renders yet. Pick any trending topic above or type your own to start!
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {projects.map((proj) => {
                const isCompleted = proj.status === "COMPLETED" && proj.video_url;
                const isFailed = proj.status === "FAILED";

                return (
                  <div
                    key={proj.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[11px] font-bold text-slate-400">
                          {proj.aspect_ratio} •{" "}
                          <span
                            className={
                              isCompleted
                                ? "text-emerald-400"
                                : isFailed
                                ? "text-red-400"
                                : "text-sky-400"
                            }
                          >
                            {proj.status}
                          </span>
                        </span>
                        <span className="text-xs font-extrabold text-slate-300">
                          {proj.progress ?? 0}%
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-white leading-snug">
                        {proj.topic}
                      </h3>

                      {!isCompleted && !isFailed && (
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-sky-500 transition-all duration-500"
                            style={{ width: `${Math.max(5, proj.progress || 0)}%` }}
                          />
                        </div>
                      )}

                      {isFailed && proj.error_message && (
                        <p className="mt-2 rounded-lg bg-red-500/10 border border-red-500/30 p-2 text-[11px] text-red-300 line-clamp-3">
                          {proj.error_message}
                        </p>
                      )}
                    </div>

                    {isCompleted && proj.video_url && (
                      <div className="space-y-2 pt-1">
                        <video
                          src={proj.video_url}
                          controls
                          playsInline
                          className="w-full max-h-80 rounded-xl bg-black object-contain border border-slate-800"
                        />
                        <a
                          href={proj.video_url}
                          download
                          target="_blank"
                          rel="noreferrer"
                          className="block w-full rounded-lg border border-slate-700 bg-slate-800 py-2 text-center text-xs font-bold text-white hover:bg-slate-700 transition"
                        >
                          ⬇ Download 60fps MP4
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}