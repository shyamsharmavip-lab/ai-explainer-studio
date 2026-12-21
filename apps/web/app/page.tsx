"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {UniverseSettings} from "./universe/UniverseSettings";
import {defaultUniverse} from "./universe/config";
import { createClient } from "@supabase/supabase-js";
import {
  Zap,
  Sparkles,
  Copy,
  Trash2,
  Maximize2,
  Minimize2,
  Upload,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  Loader2,
  Download,
  Play,
  AlertCircle,
  Layers,
  Mic,
  Gauge,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const MAX_WORDS = 100000;
const DRAFT_KEY = "cloudandcode60_prompt_draft_v2";
const DRAFT_MODE_KEY = "cloudandcode60_script_mode_v1";

const ASPECT_RATIOS = [
  { id: "9:16" as const, label: "9:16", sub: "Shorts", w: 18, h: 30 },
  { id: "16:9" as const, label: "16:9", sub: "YouTube", w: 30, h: 18 },
  { id: "1:1" as const, label: "1:1", sub: "Square", w: 22, h: 22 },
  { id: "4:5" as const, label: "4:5", sub: "Social", w: 20, h: 25 },
];

const DURATIONS = ["15s", "30s", "45s", "60s", "90s", "3m", "5m", "Auto"] as const;

const VISUAL_STYLES = [
  { id: "ai-automatic", label: "AI Automatic" },
  { id: "cloud-walkthrough", label: "Cloud Walkthrough" },
  { id: "motion-graphics", label: "Motion Graphics" },
  { id: "code-walkthrough", label: "Code Walkthrough" },
  { id: "chaos-clarity", label: "Chaos to Clarity (legacy preference)" },
  { id: "dark-dev", label: "Dark Developer" },
  { id: "bug_explosion", label: "Bug Explosion" },
  { id: "floating_code_studio", label: "Floating Code Studio" },
  { id: "exploded_architecture", label: "Exploded Architecture" },
  { id: "data_flow_journey", label: "Data Flow Journey" },
  { id: "chaos_to_clarity", label: "Chaos to Clarity" },
  { id: "live_execution", label: "Live Execution" },
  { id: "ai_agent_universe", label: "AI Agent Universe" },
  { id: "technical_showdown", label: "Technical Showdown" },
  { id: "macro_discovery", label: "Macro Discovery" },
  { id: "database_universe", label: "Database Universe" },
  { id: "performance_analytics", label: "Performance Analytics" },
  { id: "developer_walkthrough", label: "Developer Walkthrough" },
  { id: "legacy-2d", label: "Legacy 2D (compatibility)" },
];

const PACING_MODES = [
  { id: "slow", label: "Slow" },
  { id: "normal", label: "Normal" },
  { id: "fast", label: "Fast" },
  { id: "ultra-fast", label: "Ultra-Fast" },
  { id: "cinematic", label: "Cinematic" },
  { id: "adaptive", label: "AI Adaptive" },
];

const PROMPT_EXAMPLES = [
  {
    label: "Apex bulkification",
    text: "Explain Salesforce Bulkification vs SOQL inside loops in 60s. Beat 1: glowing animated flow diagram (Trigger -> Set<Id> -> Single SOQL). Beat 2: growing bar chart comparing 101 queries vs 1 query. Beat 3: Apex code diff card + green SUCCESS metric grid.",
  },
  {
    label: "Claude MCP flow",
    text: "Explain how Claude Model Context Protocol (MCP) connects external APIs and tools. Show a 3-node architecture flow with animated connecting arrows, a monospace JSON tool-call code block, and a latency comparison metric grid.",
  },
  {
    label: "Flow vs Apex",
    text: "Compare Salesforce Flow vs Apex Triggers. Use animated side-by-side comparison cards with pros/cons badges, a bar chart showing the 70/30 recommended split, and a crisp decision takeaway.",
  },
];

const TOPIC_POOL: Record<string, string[]> = {
  "Salesforce & Agentforce": [
    "Custom Metadata Types vs Custom Settings in 60 Seconds",
    "How Agentforce Reasoning Engine Orchestrates Apex Actions",
    "LWC Wire Service Lifecycle Explained Visually",
    "Record-Triggered Flows vs Apex Triggers: when to use which",
    "SOQL vs SOSL: When to Use Which Query in Salesforce",
    "Salesforce Governor Limits Explained Without Boring Docs",
    "Platform Events vs Change Data Capture (CDC) Visualized",
    "Queueable Apex vs Batch Apex vs Future Methods",
    "How OAuth 2.0 Web Server Flow Works in Salesforce",
    "Lookup vs Master-Detail Relationship in 60 Seconds",
    "Salesforce Order of Execution Cheat Sheet",
    "How to Avoid Too Many SOQL Queries: 101 Error",
  ],
  "Claude & Agents": [
    "How Claude Model Context Protocol (MCP) Connects Any External Tool",
    "Prompt Caching in Claude: cut API latency by 80%",
    "Why Multi-Agent Routers Beat Single LLM Prompts",
    "RAG vs Fine-Tuning vs Long Context Window Explained",
    "How Function Calling / Tool Use Works Under the Hood",
    "Structured JSON Outputs with Pydantic & LLMs",
    "AI Agent Memory: Short-Term vs Long-Term Vector DBs",
    "How to Build a Zero-Cost AI Video Pipeline with GitHub Actions",
  ],
  "Fresher Tech Launchpad": [
    "How Java Spring Boot Microservices Communicate via Kafka",
    "Consistent Hashing & Load Balancing Visualized",
    "REST vs GraphQL vs gRPC: what freshers must know",
    "SQL Indexing: Why B-Trees Make Queries 100x Faster",
    "Docker Containers vs Virtual Machines in 60 Seconds",
    "How JWT Authentication Actually Works (Step-by-Step)",
    "Redis Caching Strategies: Cache-Aside vs Write-Through",
    "Git Rebase vs Git Merge: Visualized for Beginners",
  ],
};

function pickFreshBatch(pool: string[], current: string[], count = 4): string[] {
  const unseen = pool.filter((item) => !current.includes(item));
  const source = unseen.length >= count ? unseen : [...pool];
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  return source.slice(0, count);
}

const INITIAL_TRENDS: Record<string, string[]> = {
  "Salesforce & Agentforce": TOPIC_POOL["Salesforce & Agentforce"].slice(0, 4),
  "Claude & Agents": TOPIC_POOL["Claude & Agents"].slice(0, 4),
  "Fresher Tech Launchpad": TOPIC_POOL["Fresher Tech Launchpad"].slice(0, 4),
};

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export default function StudioPage() {
  const [prompt, setPrompt] = useState("");
  const [scriptMode,setScriptMode] = useState<"ai"|"manual">("ai");
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Core Video Configuration
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "16:9" | "1:1" | "4:5">("9:16");
  const [duration, setDuration] = useState<string>("60s");
  const [template, setTemplate] = useState("ai-automatic");
  const [universe,setUniverse]=useState(defaultUniverse);

  // Speed & Adaptive Pacing
  const [videoSpeed, setVideoSpeed] = useState<number>(1.0);
  const [pacingMode, setPacingMode] = useState<string>("adaptive");
  const [voiceSpeed, setVoiceSpeed] = useState<number>(1.0);

  // Collapsible Advanced Settings
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [voiceProfile,setVoiceProfile]=useState("indian-tech-mentor");
  const [voiceId, setVoiceId] = useState("en-IN-PrabhatNeural");
  const [humorMode, setHumorMode] = useState(true);
  const [includeGraphs, setIncludeGraphs] = useState(true);
  const [quality, setQuality] = useState("1080p");
  const [enableSfx, setEnableSfx] = useState(true);
  const [enableBgm, setEnableBgm] = useState(true);
  const [avatarStyle,setAvatarStyle] = useState("immersive");
  const [avatarPosition,setAvatarPosition] = useState("auto");
  const [avatarPresence,setAvatarPresence] = useState(60);
  const [avatarLipSync,setAvatarLipSync] = useState(true);
  const [avatarGestures,setAvatarGestures] = useState(true);
  const [avatarOutfit,setAvatarOutfit] = useState("adaptive");
  const [avatarWalking,setAvatarWalking] = useState(true);
  const [avatarCinematicCamera,setAvatarCinematicCamera] = useState(true);

  // Trending Topics
  const [selectedCategory, setSelectedCategory] = useState("Salesforce & Agentforce");
  const [trendingTopics, setTrendingTopics] = useState<Record<string, string[]>>(INITIAL_TRENDS);
  const [refreshingTopics, setRefreshingTopics] = useState(false);

  // Jobs & Realtime State
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const wordCount = useMemo(() => countWords(prompt), [prompt]);
  const charCount = prompt.length;
  const estimatedTokens = Math.round(wordCount * 1.35);
  const isOverLimit = wordCount > MAX_WORDS;

  // Restore saved draft from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) setPrompt(saved);
      if (localStorage.getItem(DRAFT_MODE_KEY)==="manual") setScriptMode("manual");
    } catch {
      // ignore storage errors
    }
  }, []);

  // Auto-save draft
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, prompt);
        localStorage.setItem(DRAFT_MODE_KEY, scriptMode);
      } catch {
        // ignore quota errors on huge drafts
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [prompt,scriptMode]);

  const fetchFreshTrends = useCallback(
    async (keepCurrentCategory = true) => {
      setRefreshingTopics(true);
      try {
        const res = await fetch(`/api/trending?t=${Date.now()}`, { cache: "no-store" });
        const text = await res.text();
        let data: any = null;
        try {
          data = res.ok ? JSON.parse(text) : null;
        } catch {
          data = null;
        }

        let apiUpdated = false;

        if (data?.topics && Object.keys(data.topics).length > 0) {
          setTrendingTopics((prev) => {
            const next: Record<string, string[]> = {};
            for (const cat of Object.keys(data.topics)) {
              const incoming = data.topics[cat] || [];
              const mergedPool = Array.from(new Set([...(TOPIC_POOL[cat] || []), ...incoming]));
              next[cat] = pickFreshBatch(mergedPool, prev[cat] || [], 4);
            }
            return next;
          });
          apiUpdated = true;
        } else if (Array.isArray(data?.niches) && data.niches.length > 0) {
          setTrendingTopics((prev) => {
            const mapped: Record<string, string[]> = {};
            for (const niche of data.niches) {
              const incoming = (niche.items || []).map((i: { title: string }) => i.title);
              const mergedPool = Array.from(
                new Set([...(TOPIC_POOL[niche.label] || []), ...incoming])
              );
              mapped[niche.label] = pickFreshBatch(mergedPool, prev[niche.label] || [], 4);
            }
            return mapped;
          });
          if (!keepCurrentCategory) {
            setSelectedCategory(data.niches[0].label);
          }
          apiUpdated = true;
        }

        if (!apiUpdated) {
          setTrendingTopics((prev) => {
            const next: Record<string, string[]> = {};
            for (const cat of Object.keys(TOPIC_POOL)) {
              next[cat] = pickFreshBatch(TOPIC_POOL[cat], prev[cat] || [], 4);
            }
            return next;
          });
        }
      } catch {
        setTrendingTopics((prev) => {
          const next: Record<string, string[]> = {};
          for (const cat of Object.keys(TOPIC_POOL)) {
            next[cat] = pickFreshBatch(TOPIC_POOL[cat], prev[cat] || [], 4);
          }
          return next;
        });
      } finally {
        setRefreshingTopics(false);
      }
    },
    []
  );

  // Load Supabase projects + Realtime subscription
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

    fetchFreshTrends(false);

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchFreshTrends]);

  const handleCopyPrompt = async () => {
    if (!prompt) return;
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setPrompt(content);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || isOverLimit) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: prompt.trim(),
          scriptMode,
          aspectRatio,
          voiceId,voiceProfile,
          duration,
          template,
          theme: "cinematic-tech",
          language: "hinglish",
          humorMode,
          includeGraphs,
          videoSpeed,
          pacingMode,
          voiceSpeed,
          quality,
          enableSfx,
          enableBgm,
          avatarStyle, avatarPosition, avatarPresence, avatarLipSync, avatarGestures, avatarOutfit, avatarWalking, avatarCinematicCamera,
          universe:template==="legacy-2d"?{...universe,style:"off"}:universe,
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
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 font-sans relative overflow-x-hidden">
      {/* Subtle Background Ambient Glows */}
      <div className="pointer-events-none fixed -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-violet-600/15 blur-[140px]" />
      <div className="pointer-events-none fixed top-1/3 -right-32 h-[380px] w-[380px] rounded-full bg-cyan-500/15 blur-[140px]" />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070B14]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-violet-500/25">
              <Zap className="h-5 w-5 text-white fill-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                CloudAndCode60 Studio
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Autonomous cinematic AI Explainer Engine • Remotion + Edge-TTS
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Cloud Renderer Online
          </span>
        </div>
      </header>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* LEFT COLUMN: Prompt Studio + Controls (7 cols) */}
          <section className="lg:col-span-7 space-y-5">
            {/* 1. 100,000-Word Prompt Editor */}
            <div className="rounded-3xl bg-[#0D1322] border border-white/10 p-5 sm:p-6 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-violet-400" />
                    Video generation prompt
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Supports full scripts, code snippets, diagrams &amp; custom motion rules
                  </p>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                    isOverLimit
                      ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                      : "bg-white/5 text-slate-300 border-white/10"
                  }`}
                >
                  Max {MAX_WORDS.toLocaleString()} words
                </span>
              </div>

              <div className="mb-3">
                <label htmlFor="scriptMode" className="block text-xs text-slate-300 mb-1.5">Script generation</label>
                <select id="scriptMode" value={scriptMode} onChange={e=>setScriptMode(e.target.value as "ai"|"manual")} className="w-full rounded-lg bg-[#070B14] border border-white/15 p-2 text-sm text-slate-100">
                  <option value="ai">AI automatic (configured fallback providers)</option>
                  <option value="manual">Manual script — bypass all text AI</option>
                </select>
                {scriptMode==="manual"&&<p className="mt-1.5 text-xs text-slate-400">Paste narration only, with blank lines or --- between scenes, or a JSON object containing a scenes array. Your words are preserved; the selected duration becomes a guide. Audio still uses the configured TTS service.</p>}
              </div>
              <div className="relative">
                <textarea
                  rows={isExpanded ? 16 : 6}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={scriptMode==="manual"?"Paste the exact spoken script. Separate each scene with a blank line. For custom visual fields, use the manual JSON scene format.":"Describe the video you want to create—topic, scene-by-scene flowcharts, bar charts, code blocks, narration style, pacing, and custom visual instructions..."}
                  className="w-full rounded-2xl bg-[#070B14] border border-white/10 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 p-4 text-sm text-slate-100 placeholder-slate-500 outline-none resize-y leading-relaxed transition"
                />
              </div>

              {/* Word / Char / Token Telemetry Bar */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={isOverLimit ? "text-rose-400 font-bold" : "text-slate-300"}>
                    {wordCount.toLocaleString()} / {MAX_WORDS.toLocaleString()} words
                  </span>
                  <span>•</span>
                  <span>{charCount.toLocaleString()} chars</span>
                  <span>•</span>
                  <span>~{estimatedTokens.toLocaleString()} tokens</span>
                </div>
                <span className="text-emerald-400/90">Auto-saved locally</span>
              </div>

              {/* Editor Action Toolbar */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  disabled={!prompt}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 disabled:opacity-40 transition cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition cursor-pointer"
                >
                  {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  {isExpanded ? "Collapse" : "Expand"}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" /> Import .txt/.md
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => setPrompt("")}
                  disabled={!prompt}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 text-slate-300 hover:text-rose-200 disabled:opacity-40 transition cursor-pointer ml-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>

              {/* Example Starter Chips */}
              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Try an example
                </div>
                <div className="flex flex-wrap gap-2">
                  {PROMPT_EXAMPLES.map((ex) => (
                    <button
                      key={ex.label}
                      type="button"
                      onClick={() => setPrompt(ex.text)}
                      className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-violet-500/20 border border-white/10 hover:border-violet-400/40 text-slate-300 hover:text-violet-200 transition cursor-pointer"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Video Configuration Card */}
            <div className="rounded-3xl bg-[#0D1322] border border-white/10 p-5 sm:p-6 shadow-2xl space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                Video configuration
              </h2>

              {/* Aspect Ratio Cards */}
              <div>
                <div className="text-xs text-slate-400 mb-2.5">Aspect ratio</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {ASPECT_RATIOS.map((ar) => {
                    const active = aspectRatio === ar.id;
                    return (
                      <button
                        key={ar.id}
                        type="button"
                        onClick={() => setAspectRatio(ar.id)}
                        className={`flex flex-col items-center justify-center gap-2 py-3.5 rounded-2xl border transition cursor-pointer ${
                          active
                            ? "bg-violet-500/15 border-violet-400 text-white shadow-md shadow-violet-500/15"
                            : "bg-[#070B14] border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200"
                        }`}
                      >
                        <div
                          className={`rounded-sm border-2 ${
                            active ? "border-violet-300 bg-violet-400/20" : "border-slate-500"
                          }`}
                          style={{ width: ar.w, height: ar.h }}
                        />
                        <div className="text-center leading-tight">
                          <div className="text-xs font-bold">{ar.label}</div>
                          <div className="text-[10px] opacity-75">{ar.sub}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Duration & Visual Style */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Duration</label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full rounded-xl bg-[#070B14] border border-white/15 px-3.5 py-2.5 text-xs font-medium text-white outline-none focus:border-violet-400"
                  >
                    {DURATIONS.map((d) => (
                      <option key={d} value={d}>
                        {d === "Auto" ? "AI Automatic" : d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Storyboard / visual style</label>
                  <select
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="w-full rounded-xl bg-[#070B14] border border-white/15 px-3.5 py-2.5 text-xs font-medium text-white outline-none focus:border-violet-400"
                  >
                    {VISUAL_STYLES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <UniverseSettings value={universe} onChange={setUniverse} disabled={template==="legacy-2d"}/>

              {/* Speed & Adaptive Pacing */}
              <div className="rounded-2xl bg-[#070B14] border border-white/10 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Gauge className="h-3.5 w-3.5 text-cyan-400" />
                    Speed &amp; pacing
                  </span>
                  <span className="text-xs font-extrabold text-violet-300">
                    {videoSpeed.toFixed(2)}x
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Video speed</span>
                    <span>0.5x – 2.0x</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.05}
                    value={videoSpeed}
                    onChange={(e) => setVideoSpeed(parseFloat(e.target.value))}
                    className="w-full accent-violet-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="text-[11px] text-slate-400 mb-2">Pacing mode</div>
                  <div className="flex flex-wrap gap-1.5">
                    {PACING_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPacingMode(m.id)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                          pacingMode === m.id
                            ? "bg-violet-500/20 border-violet-400 text-violet-200"
                            : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Voiceover speed</span>
                    <span className="text-cyan-300 font-semibold">{voiceSpeed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.5}
                    step={0.05}
                    value={voiceSpeed}
                    onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Collapsible Advanced Settings */}
              <div className="rounded-2xl bg-[#070B14] border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-slate-200 hover:bg-white/5 transition cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-400" />
                    Advanced settings (Voice, Humor, Graphs, Export)
                  </span>
                  {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>

                {showAdvanced && (
                  <div className="p-4 pt-2 border-t border-white/10 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-1.5">
                          <Mic className="h-3 w-3 text-amber-400" /> AI Narrator
                        </label>
                        <select aria-label="Voice delivery profile" value={voiceProfile} onChange={e=>setVoiceProfile(e.target.value)} className="w-full rounded-xl bg-[#0D1322] border border-white/15 px-3 py-2 mb-2 text-xs text-white">
                          <option value="indian-tech-mentor">Indian Tech Mentor (recommended)</option><option value="energetic-tech-creator">Energetic Tech Creator</option><option value="premium-ai-explainer">Premium AI Explainer</option>
                        </select>
                        <select
                          value={voiceId}
                          onChange={(e) => setVoiceId(e.target.value)}
                          className="w-full rounded-xl bg-[#0D1322] border border-white/15 px-3 py-2 text-xs text-white outline-none focus:border-violet-400"
                        >
                          <option value="en-IN-PrabhatNeural">Prabhat (Indian Male Hinglish)</option>
                          <option value="hi-IN-MadhurNeural">Madhur (Indian Male Hindi/Hinglish)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1.5">
                          Output quality
                        </label>
                        <select
                          value={quality}
                          onChange={(e) => setQuality(e.target.value)}
                          className="w-full rounded-xl bg-[#0D1322] border border-white/15 px-3 py-2 text-xs text-white outline-none focus:border-violet-400"
                        >
                          <option value="1080p">1080p • 30fps MP4</option>
                          <option value="1080p60">1080p • 60fps MP4</option>
                          <option value="720p">720p • Fast Render</option>
                        </select>
                      </div>
                    </div>

                    <fieldset className="rounded-xl border border-cyan-500/25 bg-[#0D1728] p-4 space-y-3">
                      <legend className="px-2 text-sm font-semibold text-cyan-200">3D Avatar Presenter</legend>
                      <label className="block text-xs text-slate-300">Presenter
                        <select value={avatarStyle} onChange={e=>setAvatarStyle(e.target.value)} className="mt-1 block w-full rounded-lg bg-[#0D1322] border border-white/15 p-2">
                          <option value="immersive">Immersive full-body tech mentor</option><option value="rigged">Original rigged 3D tech mentor</option><option value="futuristic">Legacy GIF presenter</option><option value="3d">Original 3D cartoon instructor</option><option value="none">No avatar (original storyboards)</option>
                        </select>
                      </label>
                      {avatarStyle!=="none" && <><label className="block text-xs text-slate-300">Position
                        <select value={avatarPosition} onChange={e=>setAvatarPosition(e.target.value)} className="mt-1 block w-full rounded-lg bg-[#0D1322] border border-white/15 p-2">
                          <option value="auto">Auto: hook → left → right → ending</option><option value="left">Left</option><option value="right">Right</option><option value="corner">Corner</option><option value="hook">Close-up</option>
                        </select>
                      </label>
                      <label className="block text-xs text-slate-300">Screen presence: {avatarPresence}%
                        <input type="range" min={0} max={100} step={5} value={avatarPresence} onChange={e=>setAvatarPresence(Number(e.target.value))} className="block w-full accent-cyan-400"/>
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={avatarLipSync} onChange={e=>setAvatarLipSync(e.target.checked)}/> Speech-driven facial animation</label>
                      <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={avatarGestures} onChange={e=>setAvatarGestures(e.target.checked)}/> Presenter movements</label>
                      {avatarStyle==="immersive"&&<>
                        <label className="block text-xs text-slate-300">Presenter wardrobe
                          <select value={avatarOutfit} onChange={e=>setAvatarOutfit(e.target.value)} className="mt-1 block w-full rounded-lg bg-[#0D1322] border border-white/15 p-2">
                            <option value="adaptive">Adaptive — match the universe</option><option value="signature">Signature navy</option><option value="casual">Casual denim</option><option value="professional">Smart charcoal</option>
                          </select>
                        </label>
                        <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={avatarWalking} onChange={e=>setAvatarWalking(e.target.checked)}/> Walk into position</label>
                        <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={avatarCinematicCamera} onChange={e=>setAvatarCinematicCamera(e.target.checked)}/> Cinematic presenter camera</label>
                      </>}
                      <p className="text-[11px] text-slate-400">Presence is scheduled by frame. Auto shows the opening, alternating sides, and closing when enough storyboard scenes are available. Legacy 2D is unchanged.</p></>}
                    </fieldset>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => setEnableSfx(v => !v)} className="px-3 py-2 rounded-xl border border-white/20 text-xs text-slate-200">SFX: {enableSfx ? "On" : "Off"}</button>
                      <button type="button" onClick={() => setEnableBgm(v => !v)} className="px-3 py-2 rounded-xl border border-white/20 text-xs text-slate-200">Music: {enableBgm ? "On" : "Off"}</button>
                      <button
                        type="button"
                        onClick={() => setHumorMode((v) => !v)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          humorMode
                            ? "bg-amber-400/15 border-amber-400/50 text-amber-300"
                            : "bg-[#0D1322] border-white/10 text-slate-400"
                        }`}
                      >
                        {humorMode ? "✓ Witty Humor" : "+ Witty Humor"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIncludeGraphs((v) => !v)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          includeGraphs
                            ? "bg-cyan-400/15 border-cyan-400/50 text-cyan-300"
                            : "bg-[#0D1322] border-white/10 text-slate-400"
                        }`}
                      >
                        {includeGraphs ? "✓ Vectors & Graphs" : "+ Vectors & Graphs"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Primary Generate CTA */}
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading || !prompt.trim() || isOverLimit}
                className="w-full py-3.5 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 hover:brightness-110 disabled:opacity-40 transition shadow-xl shadow-violet-600/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Queueing Cloud Render...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Generate Explainer Video
                  </>
                )}
              </button>
            </div>

            {/* 3. Trending Niche Topics + Refresh Button */}
            <div className="rounded-3xl bg-[#0D1322] border border-white/10 p-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-amber-400" />
                  Trending Niche Topics
                </span>
                <button
                  type="button"
                  onClick={() => fetchFreshTrends(true)}
                  disabled={refreshingTopics}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/5 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 disabled:opacity-50 transition cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshingTopics ? "animate-spin" : ""}`} />
                  {refreshingTopics ? "Refreshing..." : "Refresh Topics"}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {Object.keys(trendingTopics).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-gradient-to-r from-[#00A1E0] to-[#2EC4B6] text-slate-950 font-bold"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {(trendingTopics[selectedCategory] || []).map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setPrompt(idea)}
                    className="text-left text-xs px-3 py-2 rounded-xl bg-[#070B14] hover:bg-violet-500/15 border border-white/10 hover:border-violet-400/40 text-slate-200 transition cursor-pointer"
                  >
                    + {idea}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: Live Render Queue & Video Preview (5 cols) */}
          <section className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2 text-white">
                <Layers className="h-4 w-4 text-cyan-400" />
                Video Preview &amp; Queue
              </h2>
              <span className="text-xs text-slate-400">{projects.length} total</span>
            </div>

            {projects.length === 0 && (
              <div className="rounded-3xl bg-[#0D1322] border border-dashed border-white/15 p-8 text-center text-sm text-slate-400">
                No renders yet. Enter a prompt on the left and click{" "}
                <strong className="text-white">Generate Explainer Video</strong>.
              </div>
            )}

            <div className="space-y-4">
              {projects.map((proj) => {
                const status = (proj.status || "QUEUED").toUpperCase();
                const progress = proj.progress ?? (status === "COMPLETED" ? 100 : 5);
                const isDone = status === "COMPLETED";

                return (
                  <div
                    key={proj.id}
                    className="rounded-3xl bg-[#0D1322] border border-white/10 p-5 space-y-3.5 hover:border-white/20 transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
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

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="px-2 py-0.5 rounded-md bg-white/5 text-cyan-300 font-semibold">
                        {proj.aspect_ratio || "9:16"}
                      </span>
                      {proj.voice_id && <span>• {proj.voice_id}</span>}
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-300 flex items-center gap-1.5">
                          {isDone ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          ) : status==="FAILED" ? null : (
                            <Loader2 className="h-3.5 w-3.5 text-amber-400 animate-spin" />
                          )}
                          {status==="FAILED" ? "Render failed" : proj.status_message ||
                            (isDone ? "Render Complete" : "Processing in Cloud...")}
                        </span>
                        <span className="font-bold text-cyan-300">{progress}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#070B14] overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${
                            isDone
                              ? "from-emerald-400 to-cyan-400"
                              : "from-violet-500 via-indigo-400 to-cyan-400"
                          } transition-all duration-500`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {status==="FAILED" && proj.error_message && <p role="alert" className="text-xs rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-200 p-2.5 break-words">{proj.error_message}</p>}
                    {isDone && proj.video_url && (
                      <div className="pt-2 space-y-2.5">
                        <video
                          src={proj.video_url}
                          controls
                          className="w-full rounded-2xl border border-white/10 max-h-72 bg-black"
                        />
                        <div className="flex items-center gap-2">
                          <a
                            href={proj.video_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 transition"
                          >
                            <Play className="h-3.5 w-3.5 fill-white" /> Open Video
                          </a>
                          <a
                            href={proj.video_url}
                            download
                            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 transition"
                          >
                            <Download className="h-3.5 w-3.5" /> MP4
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