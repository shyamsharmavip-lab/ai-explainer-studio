"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Zap,
  Sparkles,
  MonitorPlay,
  Smartphone,
  Mic,
  Clock,
  Palette,
  Layers,
  TrendingUp,
  CheckCircle2,
  Loader2,
  Download,
  Play,
  AlertCircle,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const TEMPLATES = [
  { id: "cloud-walkthrough", name: "Cloud Walkthrough", colors: "from-[#00A1E0] to-[#2EC4B6]" },
  { id: "chaos-clarity", name: "Chaos to Clarity", colors: "from-amber-500 to-pink-500" },
  { id: "glass-card", name: "Floating Glass", colors: "from-violet-500 to-cyan-400" },
  { id: "node-outcome", name: "Node Architecture", colors: "from-emerald-400 to-teal-600" },
];

const FALLBACK_TRENDS: Record<string, string[]> = {
  Salesforce: [
    "Custom Metadata Types vs Custom Settings in 60 Seconds",
    "How Agentforce Reasoning Engine Orchestrates Apex Actions",
    "LWC Wire Service Lifecycle Explained Visually",
  ],
  "Claude & AI": [
    "How Claude Model Context Protocol (MCP) Connects Any External Tool",
    "Cosine Similarity Explained Visually for Vector Databases",
    "Why Multi-Agent Routers Beat Single LLM Prompts",
  ],
  "System Design": [
    "How Java Spring Boot Microservices Communicate via Kafka",
    "Consistent Hashing & Load Balancing Visualized",
    "Redis Caching Strategies: Cache-Aside vs Write-Through",
  ],
};

export default function StudioPage() {
  const [topic, setTopic] = useState("");
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16">("16:9");
  const [voiceId, setVoiceId] = useState("en-US-AndrewNeural");
  const [duration, setDuration] = useState<"30s" | "60s" | "3m">("60s");
  const [template, setTemplate] = useState("cloud-walkthrough");
  const [humorMode, setHumorMode] = useState(true);
  const [includeGraphs, setIncludeGraphs] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState("Salesforce");
  const [trendingTopics, setTrendingTopics] = useState<Record<string, string[]>>(FALLBACK_TRENDS);

  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // 1. Load projects & subscribe to Supabase Realtime updates
  useEffect(() => {
    supabase
      .from("video_projects")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErrorMsg(`Supabase read error: ${error.message}`);
        if (data) setProjects(data);
      });

    const channel = supabase
      .channel("video_projects_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "video_projects" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setProjects((prev) => [payload.new, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setProjects((prev) =>
              prev.map((item) => (item.id === payload.new.id ? payload.new : item))
            );
          }
        }
      )
      .subscribe();

    // Fetch live topics from /api/trending and map niches -> Record<label, titles[]>
    fetch("/api/trending")
      .then(async (res) => {
        const text = await res.text();
        try {
          return res.ok ? JSON.parse(text) : null;
        } catch {
          return null;
        }
      })
      .then((data) => {
        if (data?.topics) {
          setTrendingTopics(data.topics);
        } else if (Array.isArray(data?.niches) && data.niches.length > 0) {
          const mapped: Record<string, string[]> = {};
          for (const niche of data.niches) {
            mapped[niche.label] = (niche.items || []).map((i: { title: string }) => i.title);
          }
          setTrendingTopics(mapped);
          setSelectedCategory(data.niches[0].label);
        }
      })
      .catch(() => {});

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // 2. Submit new render job to /api/jobs with safe JSON parsing
  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          aspectRatio,
          voiceId,
          duration,
          template,
          humorMode,
          includeGraphs,
        }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          `Server returned HTTP ${res.status} (HTML instead of JSON). Check /api/jobs route.`
        );
      }

      if (!res.ok) {
        throw new Error(data.error || `Failed to queue video job (HTTP ${res.status})`);
      }

      setTopic("");
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-100 relative overflow-hidden font-sans">
      {/* Ambient Aurora Mesh Glows */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-[#00A1E0]/25 blur-[130px]" />
      <div className="pointer-events-none absolute top-40 right-0 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-[140px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#2EC4B6]/20 blur-[130px]" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-pink-500 flex items-center justify-center shadow-lg shadow-orange-500/30">
              <Zap className="h-6 w-6 text-slate-950 fill-slate-950" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-amber-300 via-cyan-300 to-[#2EC4B6] bg-clip-text text-transparent">
                EXPLAINER STUDIO
              </h1>
              <p className="text-xs text-slate-400">
                Cloud AI Renderer • Remotion 60fps + Edge-TTS Pipeline
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Cloud AI Renderer Online
          </span>
        </header>

        {/* Error Banner */}
        {errorMsg && (
          <div className="mt-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Main 2-Column Workspace */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
          {/* LEFT: Studio Controls (7 cols) */}
          <section className="lg:col-span-7 space-y-6">
            {/* Trending Topic Quick-Fill */}
            <div className="rounded-3xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
                  <TrendingUp className="h-4 w-4 text-amber-400" />
                  Trending Niche Topics
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.keys(trendingTopics).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                        selectedCategory === cat
                          ? "bg-gradient-to-r from-[#00A1E0] to-[#2EC4B6] text-slate-950 font-bold"
                          : "bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(trendingTopics[selectedCategory] || []).map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setTopic(idea)}
                    className="text-left text-xs px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-gradient-to-r hover:from-[#00A1E0]/20 hover:to-fuchsia-500/20 border border-white/10 hover:border-cyan-400/50 text-slate-200 transition"
                  >
                    + {idea}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt & Config Card */}
            <div className="rounded-3xl bg-gradient-to-b from-white/[0.07] to-white/[0.03] backdrop-blur-xl border border-white/15 p-6 shadow-2xl space-y-6">
              <div>
                <label className="flex items-center justify-between text-sm font-semibold text-slate-200 mb-2">
                  <span>Video Topic or Technical Notes</span>
                  <span className="text-xs text-cyan-400 font-normal">
                    Titles, architecture notes, or code concepts
                  </span>
                </label>
                <textarea
                  rows={4}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., How Java Spring Boot Microservices Communicate..."
                  className="w-full rounded-2xl bg-slate-950/80 border border-white/15 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 p-4 text-sm text-white placeholder-slate-500 outline-none transition"
                />
              </div>

              {/* Format + Duration */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Format
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-950/80 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setAspectRatio("16:9")}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition ${
                        aspectRatio === "16:9"
                          ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <MonitorPlay className="h-4 w-4" /> 16:9 YouTube
                    </button>
                    <button
                      type="button"
                      onClick={() => setAspectRatio("9:16")}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition ${
                        aspectRatio === "9:16"
                          ? "bg-gradient-to-r from-[#00A1E0] to-[#2EC4B6] text-slate-950 shadow-md"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Smartphone className="h-4 w-4" /> 9:16 Reels/Shorts
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Target Duration
                  </label>
                  <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-950/80 border border-white/10">
                    {(["30s", "60s", "3m"] as const).map((len) => (
                      <button
                        key={len}
                        type="button"
                        onClick={() => setDuration(len)}
                        className={`flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs font-bold transition ${
                          duration === len
                            ? "bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white shadow-md"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" /> {len}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Visual Template Selector */}
              <div>
                <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  <Palette className="h-3.5 w-3.5 text-cyan-400" /> Visual UI Template
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {TEMPLATES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTemplate(item.id)}
                      className={`p-3 rounded-2xl border text-left transition ${
                        template === item.id
                          ? "border-cyan-400 bg-white/10 shadow-lg shadow-cyan-500/10"
                          : "border-white/10 bg-slate-950/60 hover:border-white/25"
                      }`}
                    >
                      <div className={`h-2.5 w-full rounded-full bg-gradient-to-r ${item.colors} mb-2`} />
                      <div className="text-xs font-bold text-white">{item.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Narrator + Style Toggles */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    <Mic className="h-3.5 w-3.5 text-amber-400" /> AI Narrator
                  </label>
                  <select
                    value={voiceId}
                    onChange={(e) => setVoiceId(e.target.value)}
                    className="w-full rounded-2xl bg-slate-950/90 border border-white/15 px-3.5 py-2.5 text-xs font-medium text-white outline-none focus:border-cyan-400"
                  >
                    <option value="en-US-AndrewNeural">Andrew (Tech Explainer)</option>
                    <option value="en-IN-PrabhatNeural">Prabhat (Indian Tech Accent)</option>
                    <option value="en-IN-NeerjaNeural">Neerja (Indian English)</option>
                    <option value="en-GB-RyanNeural">Ryan (UK Deep Dive)</option>
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setHumorMode(!humorMode)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition ${
                      humorMode
                        ? "bg-amber-400/15 border-amber-400/50 text-amber-300"
                        : "bg-slate-950/60 border-white/10 text-slate-400"
                    }`}
                  >
                    {humorMode ? "✓ Witty Humor" : "+ Witty Humor"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludeGraphs(!includeGraphs)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition ${
                      includeGraphs
                        ? "bg-cyan-400/15 border-cyan-400/50 text-cyan-300"
                        : "bg-slate-950/60 border-white/10 text-slate-400"
                    }`}
                  >
                    {includeGraphs ? "✓ Vectors & Graphs" : "+ Vectors & Graphs"}
                  </button>
                </div>
              </div>

              {/* Generate Button */}
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading || !topic.trim()}
                className="w-full py-4 rounded-2xl font-extrabold text-sm text-slate-950 bg-gradient-to-r from-amber-400 via-[#2EC4B6] to-[#00A1E0] hover:brightness-110 disabled:opacity-40 transition shadow-xl shadow-cyan-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="h-5 w-5" />
                {loading ? "Queueing Cloud Render..." : "Generate Explainer Video"}
              </button>
            </div>
          </section>

          {/* RIGHT: Supabase Realtime Cloud Videos (5 cols) */}
          <section className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#2EC4B6]" />
                Your Cloud Videos
              </h2>
              <span className="text-xs text-slate-400">{projects.length} total</span>
            </div>

            <div className="space-y-4">
              {projects.map((proj) => {
                const status = (proj.status || "QUEUED").toUpperCase();
                const progress = proj.progress ?? (status === "COMPLETED" ? 100 : 5);
                const isDone = status === "COMPLETED";

                return (
                  <div
                    key={proj.id}
                    className="rounded-3xl bg-white/[0.05] backdrop-blur-xl border border-white/10 p-5 space-y-3.5 hover:border-white/25 transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-bold text-white leading-snug">
                        {proj.topic || proj.title}
                      </h3>
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider ${
                          isDone
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                            : status === "FAILED"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                            : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span className="px-2 py-0.5 rounded-md bg-white/5 text-cyan-300 font-semibold">
                        {proj.aspect_ratio || "16:9"}
                      </span>
                      {proj.voice_id && (
                        <>
                          <span>•</span>
                          <span>{proj.voice_id}</span>
                        </>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-300 flex items-center gap-1.5">
                          {isDone ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Loader2 className="h-3.5 w-3.5 text-amber-400 animate-spin" />
                          )}
                          {proj.status_message || (isDone ? "Render Complete" : "Processing in Cloud...")}
                        </span>
                        <span className="font-bold text-cyan-300">{progress}%</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-950 overflow-hidden p-0.5">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${
                            isDone
                              ? "from-[#00A1E0] to-[#2EC4B6]"
                              : "from-amber-400 via-orange-500 to-pink-500"
                          } transition-all duration-500`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Video Player / Download when completed */}
                    {isDone && proj.video_url && (
                      <div className="pt-2 space-y-3">
                        <video
                          src={proj.video_url}
                          controls
                          className="w-full rounded-2xl border border-white/10 max-h-60 bg-black"
                        />
                        <div className="flex items-center gap-2">
                          <a
                            href={proj.video_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 py-2 rounded-xl bg-gradient-to-r from-[#00A1E0] to-[#2EC4B6] text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 transition"
                          >
                            <Play className="h-3.5 w-3.5 fill-slate-950" /> Open Video
                          </a>
                          <a
                            href={proj.video_url}
                            download
                            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 transition"
                          >
                            <Download className="h-3.5 w-3.5" /> Download MP4
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}