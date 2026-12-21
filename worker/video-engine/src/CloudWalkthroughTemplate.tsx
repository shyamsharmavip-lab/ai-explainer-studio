import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from "remotion";
import manifest from "./manifest.json";
import type {AdventurePhase} from "./universe/adventure.mjs";
import type {UniverseConfig,UniverseShot} from "./universe/UniverseBackdrop";
import {CinematicScene} from "./CinematicScene";
import {adventurePresenceWindows} from "./avatar/chase";
import {avatarWindows, type AvatarConfig} from "./avatar/logic";
import {StoryboardScene,STORYBOARD_IDS} from "./StoryboardScene";

export interface WordTiming {
  word: string;
  startFrame: number;
  endFrame: number;
}

export interface DiagramNode {
  id: string;
  label: string;
  sublabel: string;
  icon: string;
  color: string;
  key_badge?: string;
}

export interface DiagramEdge {
  from_id: string;
  to_id: string;
  label?: string;
}

export interface ChartBar {
  label: string;
  value: number;
  unit: string;
  color: string;
}

export interface Scene {
  id: string;
  phase?: string;
  camera?: string;
  visual_focus?: string;
  universe_style?: string;
  adventure_phase?: AdventurePhase;
  scene_template: string;
  accent_color?: string;
  secondary_color?: string;
  eyebrow?: string;
  headline_top: string;
  headline_accent: string;
  hero_icon?: string;
  code_language?: string;
  code_lines?: string[];
  code_error_line?: number;
  code_before_lines?: string[];
  code_after_lines?: string[];
  terminal_output?: string[];
  is_simulated_output?: boolean;
  nodes?: DiagramNode[];
  edges?: DiagramEdge[];
  chart_bars?: ChartBar[];
  is_illustrative_data?: boolean;
  compare_bad_title?: string;
  compare_bad_stat?: string;
  compare_good_title?: string;
  compare_good_stat?: string;
  kinetic_words?: string[];
  sfx_cue?: string;
  audioFile: string;
  durationInFrames: number;
  words?: WordTiming[];
  visemes?: {phone:string;startFrame:number;endFrame:number}[];
  speech_envelope?: number[];
  speech_sample_hz?: number;
}

export interface VideoPlan {
  brand_cloud_text?: string;
  lesson_duration_tag?: string;
  aspect_ratio?: string;
  width?: number;
  height?: number;
  fps?: number;
  theme?: string;
  video_speed?: number;
  engine?: string;
  render_backend?: string;
  demo?: boolean;
  avatar?: AvatarConfig;
  universe?: UniverseConfig;
  sound_assets?: boolean;
  enable_sfx?: boolean;
  enable_bgm?: boolean;
  scenes?: Scene[];
  beats?: Scene[];
}

const PALETTE = {
  bg: "#050810",
  bg2: "#101827",
  text: "#F5F7FA",
  cyan: "#00D9FF",
  violet: "#8B5CF6",
  success: "#22C55E",
  error: "#FF4757",
};

const AmbientBackdrop: React.FC<{ frame: number; accent: string; secondary: string }> = ({
  frame,
  accent,
  secondary,
}) => {
  const particles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        x: (i * 41.7) % 100,
        y: (i * 53.3) % 100,
        size: 3 + (i % 4) * 2,
        speed: 0.14 + (i % 5) * 0.05,
      })),
    []
  );
  const dx = Math.sin(frame / 42) * 110;
  const dy = Math.cos(frame / 50) * 90;

  return (
    <AbsoluteFill style={{ background: PALETTE.bg, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          top: -160 + dy,
          left: -140 + dx,
          width: 720,
          height: 720,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${accent}42 0%, transparent 68%)`,
          filter: "blur(70px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -180 - dy,
          right: -140 - dx,
          width: 760,
          height: 760,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${secondary}3E 0%, transparent 68%)`,
          filter: "blur(75px)",
        }}
      />
      {particles.map((p, idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${(p.y - frame * p.speed + 200) % 100}%`,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            background: idx % 2 === 0 ? accent : PALETTE.text,
            opacity: 0.25 + (idx % 3) * 0.15,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

const HinglishCaptions: React.FC<{
  words: WordTiming[];
  frame: number;
  accent: string;
}> = ({ words, frame, accent }) => {
  if (!words || words.length === 0) return null;
  const activeIdx = words.findIndex((w) => frame >= w.startFrame && frame < w.endFrame);
  if (activeIdx < 0) return null;
  const currentIdx = activeIdx;
  const chunkStart = Math.floor(currentIdx / 4) * 4;
  const visible = words.slice(chunkStart, chunkStart + 4);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 130,
        left: 56,
        right: 56,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "10px 16px",
        zIndex: 40,
        pointerEvents: "none",
        fontFamily: "'Noto Sans Devanagari', 'Inter', 'Segoe UI', sans-serif",
      }}
    >
      {visible.map((w, i) => {
        const isCurrent = chunkStart + i === activeIdx;
        return (
          <span
            key={chunkStart + i}
            style={{
              fontSize: isCurrent ? 50 : 42,
              fontWeight: 900,
              color: isCurrent ? accent : PALETTE.text,
              textShadow: isCurrent
                ? `0 0 26px ${accent}, 0 6px 20px rgba(0,0,0,0.95)`
                : "0 6px 18px rgba(0,0,0,0.95)",
              transform: isCurrent ? "scale(1.08)" : "scale(1)",
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

const SceneVisual: React.FC<{ scene: Scene; frame: number; fps: number }> = ({
  scene,
  frame,
  fps,
}) => {
  const accent = scene.accent_color || PALETTE.cyan;
  const secondary = scene.secondary_color || PALETTE.violet;
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const floatY = Math.sin(frame / 16) * 10;

  if (scene.scene_template === "floating_code" || scene.scene_template === "code_diff") {
    const lines =
      scene.scene_template === "code_diff" && scene.code_after_lines?.length
        ? scene.code_after_lines
        : scene.code_lines || ["// Apex / Code example"];
    const totalChars = Math.floor(frame * 2.1);
    let consumed = 0;

    return (
      <div style={{ width: "100%", padding: "0 48px", boxSizing: "border-box" }}>
        <div
          style={{
            fontSize: 24,
            fontWeight: 900,
            color: accent,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            marginBottom: 20,
          }}
        >
          // {scene.code_language || "CODE"} • {scene.headline_top}
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', 'Fira Code', monospace", display: "flex", flexDirection: "column", gap: 14 }}>
          {lines.map((line, idx) => {
            const visibleCount = Math.max(0, Math.min(line.length, totalChars - consumed));
            consumed += line.length;
            const isErr = scene.code_error_line === idx + 1;
            return (
              <div
                key={idx}
                style={{
                  display: "flex",
                  gap: 18,
                  fontSize: 32,
                  lineHeight: 1.35,
                  color: isErr ? PALETTE.error : PALETTE.text,
                  textDecoration: isErr ? "underline wavy #FF4757" : "none",
                  textShadow: "0 4px 16px rgba(0,0,0,0.95)",
                  whiteSpace: "pre-wrap",
                }}
              >
                <span style={{ color: "#64748B", minWidth: 36 }}>{idx + 1}</span>
                <span>
                  {line.slice(0, visibleCount)}
                  {visibleCount < line.length && visibleCount > 0 && (
                    <span style={{ color: accent }}>▌</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        {scene.terminal_output && scene.terminal_output.length > 0 && (
          <div style={{ marginTop: 32, fontFamily: "'JetBrains Mono', monospace", fontSize: 24, color: PALETTE.success }}>
            {scene.is_simulated_output && (
              <div style={{ fontSize: 16, color: "#94A3B8", marginBottom: 6 }}>
                [SIMULATED OUTPUT]
              </div>
            )}
            {scene.terminal_output.map((t, i) => (
              <div key={i}>{`> ${t}`}</div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (scene.scene_template === "connected_arch" || scene.scene_template === "er_diagram") {
    const nodes = (scene.nodes || []).slice(0, 4);
    const stepY = nodes.length > 1 ? 660 / (nodes.length - 1) : 0;

    return (
      <div style={{ position: "relative", width: 920, height: 840 }}>
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} viewBox="0 0 920 840">
          {nodes.slice(0, -1).map((_, idx) => {
            const y1 = 100 + idx * stepY;
            const y2 = 100 + (idx + 1) * stepY;
            const edge = (scene.edges || [])[idx];
            return (
              <g key={idx}>
                <line
                  x1={460}
                  y1={y1}
                  x2={460}
                  y2={interpolate(enter, [0, 1], [y1, y2])}
                  stroke={accent}
                  strokeWidth={5}
                  strokeDasharray="14 10"
                  strokeDashoffset={-frame * 4}
                />
                {edge?.label && (
                  <text
                    x={485}
                    y={(y1 + y2) / 2}
                    fill={PALETTE.text}
                    fontSize={22}
                    fontWeight={800}
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {nodes.map((n, idx) => {
          const p = spring({ frame: Math.max(0, frame - idx * 8), fps, config: { damping: 14, stiffness: 120 } });
          return (
            <div
              key={n.id || idx}
              style={{
                position: "absolute",
                top: 52 + idx * stepY,
                left: "50%",
                transform: `translateX(-50%) scale(${p})`,
                display: "flex",
                alignItems: "center",
                gap: 24,
              }}
            >
              <span style={{ fontSize: 66, filter: `drop-shadow(0 0 28px ${n.color || accent})` }}>
                {n.icon || "⚡"}
              </span>
              <div>
                <div style={{ fontSize: 42, fontWeight: 900, color: PALETTE.text }}>
                  {n.label}
                  {n.key_badge && (
                    <span style={{ marginLeft: 12, fontSize: 20, color: accent }}>[{n.key_badge}]</span>
                  )}
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: n.color || accent }}>{n.sublabel}</div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (scene.scene_template === "bar_chart" && scene.chart_bars && scene.chart_bars.length > 0) {
    const maxVal = Math.max(...scene.chart_bars.map((b) => Math.max(1, b.value)));
    return (
      <div style={{ width: "100%", padding: "0 56px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 30 }}>
        {scene.is_illustrative_data && (
          <div style={{ fontSize: 18, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            * Illustrative Data
          </div>
        )}
        {scene.chart_bars.map((bar, idx) => {
          const grow = spring({ frame: Math.max(0, frame - idx * 8), fps, config: { damping: 16, stiffness: 80 } });
          return (
            <div key={idx} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 900, color: PALETTE.text }}>
                <span>{bar.label}</span>
                <span style={{ color: bar.color || accent }}>
                  {Math.round(bar.value * grow)} {bar.unit}
                </span>
              </div>
              <div style={{ width: "100%", height: 34, background: "rgba(255,255,255,0.1)", borderRadius: 999, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${(bar.value / maxVal) * 100 * grow}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${bar.color || accent}, ${secondary})`,
                    boxShadow: `0 0 24px ${bar.color || accent}`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (scene.scene_template === "dynamic_compare") {
    const p1 = spring({ frame, fps, config: { damping: 13, stiffness: 120 } });
    const p2 = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 13, stiffness: 120 } });
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <div style={{ textAlign: "center", opacity: p1, transform: `translateX(${interpolate(p1, [0, 1], [-140, 0])}px)` }}>
          <div style={{ fontSize: 96, filter: `drop-shadow(0 0 36px ${PALETTE.error})` }}>❌</div>
          <div style={{ fontSize: 50, fontWeight: 900, color: PALETTE.error }}>{scene.compare_bad_title || "Before"}</div>
          <div style={{ fontSize: 34, fontWeight: 800, color: PALETTE.text }}>{scene.compare_bad_stat}</div>
        </div>
        <div style={{ textAlign: "center", opacity: p2, transform: `translateX(${interpolate(p2, [0, 1], [140, 0])}px)` }}>
          <div style={{ fontSize: 96, filter: `drop-shadow(0 0 36px ${PALETTE.success})` }}>✅</div>
          <div style={{ fontSize: 50, fontWeight: 900, color: PALETTE.success }}>{scene.compare_good_title || "After"}</div>
          <div style={{ fontSize: 34, fontWeight: 800, color: PALETTE.text }}>{scene.compare_good_stat}</div>
        </div>
      </div>
    );
  }

  if (scene.scene_template === "orbital" && scene.nodes && scene.nodes.length > 0) {
    const radius = 260;
    return (
      <div style={{ position: "relative", width: 660, height: 660, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", width: radius * 2, height: radius * 2, borderRadius: "50%", border: `2px dashed ${accent}66` }} />
        <div style={{ fontSize: 132, filter: `drop-shadow(0 0 48px ${accent})` }}>{scene.hero_icon || "⚡"}</div>
        {scene.nodes.slice(0, 4).map((n, idx) => {
          const a = frame * 0.03 + (idx * Math.PI * 2) / Math.max(1, scene.nodes!.slice(0, 4).length);
          return (
            <div
              key={idx}
              style={{
                position: "absolute",
                transform: `translate(${Math.cos(a) * radius}px, ${Math.sin(a) * radius}px)`,
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 58 }}>{n.icon || "🔹"}</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: PALETTE.text }}>{n.label}</div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div style={{ textAlign: "center", padding: "0 48px", transform: `translateY(${floatY}px) scale(${enter})` }}>
      <div style={{ fontSize: 118, marginBottom: 28, filter: `drop-shadow(0 0 48px ${accent})` }}>
        {scene.hero_icon || "⚡"}
      </div>
      <div style={{ fontSize: 88, fontWeight: 900, color: PALETTE.text, lineHeight: 0.98, letterSpacing: "-0.03em" }}>
        {scene.headline_top}
      </div>
      <div
        style={{
          fontSize: 78,
          fontWeight: 900,
          background: `linear-gradient(90deg, ${accent}, ${secondary})`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          lineHeight: 1.06,
          marginTop: 10,
        }}
      >
        {scene.headline_accent}
      </div>
    </div>
  );
};

const FullScreenScene: React.FC<{ scene: Scene; brandText: string }> = ({ scene, brandText }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = scene.accent_color || PALETTE.cyan;
  const secondary = scene.secondary_color || PALETTE.violet;
  const camScale = interpolate(frame, [0, scene.durationInFrames], [1.0, 1.06]);

  return (
    <AbsoluteFill style={{ fontFamily: "'Noto Sans Devanagari', 'Inter', sans-serif", overflow: "hidden" }}>

      <AmbientBackdrop frame={frame} accent={accent} secondary={secondary} />

      <AbsoluteFill
        style={{
          transform: `scale(${camScale})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "160px 48px 260px",
          boxSizing: "border-box",
        }}
      >
        <SceneVisual scene={scene} frame={frame} fps={fps} />
      </AbsoluteFill>

      <div
        style={{
          position: "absolute",
          top: 72,
          left: 56,
          right: 56,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 30,
        }}
      >
        <span style={{ fontSize: 32, fontWeight: 900, color: PALETTE.text, textShadow: `0 0 22px ${accent}` }}>
          ☁️ {brandText || "CloudAndCode60"}
        </span>
        {scene.eyebrow && (
          <span style={{ fontSize: 22, fontWeight: 800, color: accent, letterSpacing: "0.14em" }}>
            {scene.eyebrow}
          </span>
        )}
      </div>

      <HinglishCaptions words={scene.words || []} frame={frame} accent={accent} />
    </AbsoluteFill>
  );
};

export const CloudWalkthroughComposition: React.FC<{ plan?: VideoPlan }> = ({ plan }) => {
  const activePlan = plan || (manifest as unknown as VideoPlan);
  const scenes: Scene[] = (activePlan.scenes || activePlan.beats || []).map((s:any)=>({...s,scene_template:s.scene_template||"kinetic_type",headline_top:s.headline_top||s.headline||"",headline_accent:s.headline_accent||""}));
  const brandText = activePlan.brand_cloud_text || "CloudAndCode60";

  const actionScenes=scenes.map(s=>({...s,universe_style:s.universe_style||activePlan.universe?.style}));
  const presenterWindows=activePlan.avatar?.style==="immersive"&&actionScenes.some(s=>s.universe_style==="detective-bug-hunter")?
    adventurePresenceWindows(actionScenes,activePlan.avatar,s=>STORYBOARD_IDS.has(s.scene_template)):
    avatarWindows(scenes,activePlan.avatar,s=>STORYBOARD_IDS.has(s.scene_template));
  let start = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.bg }}>
      {activePlan.enable_bgm && activePlan.sound_assets && <Audio src={staticFile("sound/ambient.wav")} volume={0.13} loop />}
      {scenes.map((scene, idx) => {
        const dur = scene.durationInFrames || 90;
        const from = start;
        start += dur;
        const universe:UniverseShot|undefined=activePlan.universe&&activePlan.universe.style!=="off" ? {style:scene.universe_style||activePlan.universe.style,previous:idx>0?(scenes[idx-1].universe_style||activePlan.universe.style):undefined,start:from,config:activePlan.universe,phase:scene.adventure_phase,previousPhase:idx>0?scenes[idx-1].adventure_phase:undefined,duration:dur}:undefined;
        const directed=universe&&universe.config.camera===false?{...scene,camera:"static"}:scene;
        return (
          <Sequence key={scene.id || idx} from={from} durationInFrames={dur}>
            {scene.audioFile && <Audio src={staticFile(scene.audioFile)} playbackRate={activePlan.video_speed || 1} />}
            {activePlan.enable_sfx && activePlan.sound_assets && scene.sfx_cue && <Audio src={staticFile("sound/cue.wav")} volume={0.18} />}
            {activePlan.engine==="legacy-2d" || !activePlan.engine ? <FullScreenScene scene={scene} brandText={brandText}/> : STORYBOARD_IDS.has(scene.scene_template) ? <StoryboardScene scene={directed} universe={universe} brand={brandText} demo={activePlan.demo} backend={activePlan.render_backend} avatar={activePlan.avatar} windows={presenterWindows.filter(w=>w.sceneIndex===idx)} index={idx} speed={activePlan.video_speed||1}/> : <CinematicScene scene={directed} universe={universe} brand={brandText} demo={activePlan.demo} backend={activePlan.render_backend}/>}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

export const CloudWalkthroughTemplate = CloudWalkthroughComposition;
export default CloudWalkthroughComposition;