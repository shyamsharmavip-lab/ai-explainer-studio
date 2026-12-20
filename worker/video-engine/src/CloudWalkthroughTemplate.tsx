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

export interface WordTiming {
  word: string;
  startFrame: number;
  endFrame: number;
}

export interface SceneNode {
  label: string;
  sublabel: string;
  icon: string;
  color: string;
}

export interface Scene {
  id: string;
  scene_template:
    | "floating_3d"
    | "kinetic_type"
    | "floating_code"
    | "connected_arch"
    | "exploded_3d"
    | "dynamic_compare"
    | "orbital"
    | "cinematic_flow"
    | string;
  accent_color?: string;
  secondary_color?: string;
  eyebrow?: string;
  headline_top: string;
  headline_accent: string;
  hero_icon?: string;
  nodes?: SceneNode[];
  code_lines?: string[];
  code_language?: string;
  compare_bad_title?: string;
  compare_bad_stat?: string;
  compare_good_title?: string;
  compare_good_stat?: string;
  kinetic_words?: string[];
  audioFile: string;
  durationInFrames: number;
  words?: WordTiming[];
}

export interface VideoPlan {
  brand_cloud_text?: string;
  lesson_duration_tag?: string;
  aspect_ratio?: string;
  fps?: number;
  animation_speed?: number;
  scenes?: Scene[];
  // Backwards compatibility if older manifest uses `beats`
  beats?: Scene[];
}

/* ---------- BACKGROUND LAYER: MOVING GRADIENT MESH + PARTICLES ---------- */
const AmbientSpace: React.FC<{
  frame: number;
  accent: string;
  secondary: string;
}> = ({ frame, accent, secondary }) => {
  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        x: (i * 37.3) % 100,
        y: (i * 61.7) % 100,
        size: 3 + (i % 5) * 2,
        speed: 0.15 + (i % 6) * 0.06,
        opacity: 0.25 + (i % 4) * 0.18,
      })),
    []
  );

  const drift1X = Math.sin(frame / 45) * 140;
  const drift1Y = Math.cos(frame / 55) * 110;
  const drift2X = Math.cos(frame / 42) * 150;
  const drift2Y = Math.sin(frame / 50) * 120;

  return (
    <AbsoluteFill
      style={{
        background: "#03050D",
        overflow: "hidden",
      }}
    >
      {/* Moving Mesh Glow 1 */}
      <div
        style={{
          position: "absolute",
          top: -180 + drift1Y,
          left: -160 + drift1X,
          width: 780,
          height: 780,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${accent}55 0%, transparent 68%)`,
          filter: "blur(70px)",
        }}
      />
      {/* Moving Mesh Glow 2 */}
      <div
        style={{
          position: "absolute",
          bottom: -200 + drift2Y,
          right: -180 + drift2X,
          width: 820,
          height: 820,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${secondary}50 0%, transparent 68%)`,
          filter: "blur(75px)",
        }}
      />
      {/* Floating Depth Particles */}
      {particles.map((p, idx) => {
        const py = (p.y - frame * p.speed * 0.4 + 200) % 100;
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: `${p.x}%`,
              top: `${py}%`,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              background: idx % 2 === 0 ? accent : "#FFFFFF",
              opacity: p.opacity,
              boxShadow: `0 0 ${p.size * 3}px ${accent}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- WORD-BY-WORD SYNCED CAPTIONS (CARDLESS, MOBILE-SAFE) ---------- */
const WordCaptions: React.FC<{
  words: WordTiming[];
  rawFrame: number;
  accent: string;
}> = ({ words, rawFrame, accent }) => {
  if (!words || words.length === 0) return null;
  const activeIdx = words.findIndex((w) => rawFrame >= w.startFrame && rawFrame <= w.endFrame + 8);
  const currentIdx = activeIdx >= 0 ? activeIdx : Math.max(0, words.length - 1);
  const chunkStart = Math.floor(currentIdx / 4) * 4;
  const visible = words.slice(chunkStart, chunkStart + 4);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 140,
        left: 60,
        right: 60,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "10px 16px",
        zIndex: 40,
        pointerEvents: "none",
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
              color: isCurrent ? accent : "#FFFFFF",
              textTransform: "uppercase",
              letterSpacing: "-0.02em",
              textShadow: isCurrent
                ? `0 0 28px ${accent}, 0 6px 20px rgba(0,0,0,0.9)`
                : "0 6px 18px rgba(0,0,0,0.92)",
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

/* ---------- 8 CARDLESS MOTION TEMPLATES ---------- */
const SceneStage: React.FC<{
  scene: Scene;
  frame: number;
  fps: number;
  accent: string;
  secondary: string;
}> = ({ scene, frame, fps, accent, secondary }) => {
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const floatY = Math.sin(frame / 18) * 14;
  const nodes = scene.nodes && scene.nodes.length > 0 ? scene.nodes : [];

  switch (scene.scene_template) {
    /* 1. FLOATING 3D OBJECTS */
    case "floating_3d": {
      const rotY = Math.sin(frame / 26) * 18;
      const rotX = Math.cos(frame / 30) * 10;
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 44,
            perspective: 1200,
          }}
        >
          <div style={{ position: "relative", width: 420, height: 420, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                border: `3px dashed ${accent}88`,
                transform: `rotate(${frame * 0.8}deg)`,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 38,
                borderRadius: "50%",
                border: `2px solid ${secondary}AA`,
                boxShadow: `0 0 60px ${accent}55`,
                transform: `rotate(-${frame * 1.1}deg)`,
              }}
            />
            <div
              style={{
                fontSize: 165,
                transform: `translateY(${floatY}px) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${interpolate(enter, [0, 1], [0.5, 1])})`,
                filter: `drop-shadow(0 0 55px ${accent})`,
              }}
            >
              {scene.hero_icon || "☁️"}
            </div>
          </div>
          <div style={{ textAlign: "center", opacity: enter, transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px)` }}>
            <div style={{ fontSize: 82, fontWeight: 900, color: "#FFFFFF", lineHeight: 1.02, letterSpacing: "-0.03em", textShadow: "0 10px 30px rgba(0,0,0,0.8)" }}>
              {scene.headline_top}
            </div>
            <div style={{ fontSize: 74, fontWeight: 900, background: `linear-gradient(90deg, ${accent}, ${secondary})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", lineHeight: 1.08 }}>
              {scene.headline_accent}
            </div>
          </div>
        </div>
      );
    }

    /* 2. KINETIC TYPOGRAPHY */
    case "kinetic_type": {
      const words = scene.kinetic_words && scene.kinetic_words.length > 0
        ? scene.kinetic_words
        : [scene.headline_top, scene.headline_accent];
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, width: "100%" }}>
          {words.map((word, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 6), fps, config: { damping: 12, stiffness: 150 } });
            const tilt = idx % 2 === 0 ? -4 : 4;
            return (
              <div
                key={idx}
                style={{
                  fontSize: idx === 1 ? 118 : 96,
                  fontWeight: 900,
                  textTransform: "uppercase",
                  lineHeight: 0.96,
                  letterSpacing: "-0.04em",
                  color: idx % 2 === 1 ? accent : "#FFFFFF",
                  transform: `scale(${interpolate(p, [0, 1], [1.8, 1])}) rotate(${tilt}deg) translateX(${interpolate(p, [0, 1], [idx % 2 === 0 ? -120 : 120, 0])}px)`,
                  opacity: p,
                  textShadow: `0 0 40px ${idx % 2 === 1 ? accent : secondary}99, 0 12px 30px rgba(0,0,0,0.85)`,
                }}
              >
                {word}
              </div>
            );
          })}
        </div>
      );
    }

    /* 3. FLOATING CODE (LIVE TYPING, NO BOX) */
    case "floating_code": {
      const lines = scene.code_lines && scene.code_lines.length > 0
        ? scene.code_lines
        : ["Set<Id> ids = new Set<Id>();", "for (Account a : Trigger.new)", "  ids.add(a.Id);", "List<Contact> c = [SELECT Id FROM Contact WHERE AccountId IN :ids];"];
      const charsPerFrame = 1.6;
      const totalChars = Math.floor(frame * charsPerFrame);
      let consumed = 0;

      return (
        <div style={{ width: "100%", padding: "0 48px", boxSizing: "border-box" }}>
          <div style={{ fontSize: 28, fontWeight: 900, color: accent, letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 24, opacity: enter }}>
            // {scene.code_language || "CODE"} • {scene.headline_top}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20, fontFamily: "'Fira Code', 'Consolas', monospace" }}>
            {lines.map((line, idx) => {
              const visibleCount = Math.max(0, Math.min(line.length, totalChars - consumed));
              consumed += line.length;
              const shown = line.slice(0, visibleCount);
              return (
                <div
                  key={idx}
                  style={{
                    fontSize: 38,
                    fontWeight: 700,
                    lineHeight: 1.35,
                    color: idx % 2 === 0 ? "#E2E8F0" : accent,
                    textShadow: `0 0 22px ${accent}66, 0 6px 18px rgba(0,0,0,0.95)`,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {shown}
                  {visibleCount < line.length && visibleCount > 0 && (
                    <span style={{ color: secondary }}>▌</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    /* 4. CONNECTED ARCHITECTURE (ANIMATED SVG LINES) */
    case "connected_arch": {
      const displayNodes = nodes.slice(0, 4);
      return (
        <div style={{ position: "relative", width: "100%", height: 920, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "30px 0" }}>
          <svg
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
            viewBox="0 0 1080 920"
          >
            <line
              x1="540"
              y1="90"
              x2="540"
              y2={interpolate(enter, [0, 1], [90, 830])}
              stroke={accent}
              strokeWidth="6"
              strokeDasharray="16 14"
              strokeDashoffset={-frame * 4}
            />
          </svg>
          {displayNodes.map((node, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 8), fps, config: { damping: 14, stiffness: 120 } });
            const offset = idx % 2 === 0 ? -90 : 90;
            return (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 28,
                  transform: `translateX(${offset}px) scale(${p}) translateY(${Math.sin((frame + idx * 15) / 20) * 6}px)`,
                  opacity: p,
                }}
              >
                <div style={{ fontSize: 82, filter: `drop-shadow(0 0 32px ${node.color || accent})` }}>
                  {node.icon || "⚡"}
                </div>
                <div>
                  <div style={{ fontSize: 48, fontWeight: 900, color: "#FFFFFF", textShadow: "0 8px 24px rgba(0,0,0,0.9)" }}>
                    {node.label}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: node.color || accent }}>
                    {node.sublabel}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    /* 5. EXPLODED 3D VIEW */
    case "exploded_3d": {
      const spread = interpolate(spring({ frame, fps, config: { damping: 18, stiffness: 70 } }), [0, 1], [0, 175]);
      const layers = nodes.slice(0, 3);
      return (
        <div style={{ position: "relative", width: "100%", height: 760, display: "flex", alignItems: "center", justifyContent: "center", perspective: 1200 }}>
          {layers.map((layer, idx) => {
            const yShift = (idx - 1) * spread + Math.sin((frame + idx * 20) / 20) * 10;
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  display: "flex",
                  alignItems: "center",
                  gap: 24,
                  transform: `translateY(${yShift}px) rotateX(22deg) scale(${1 - idx * 0.04})`,
                  filter: `drop-shadow(0 20px 35px ${layer.color || accent}66)`,
                }}
              >
                <span style={{ fontSize: 96 }}>{layer.icon || "🔷"}</span>
                <div>
                  <div style={{ fontSize: 52, fontWeight: 900, color: "#FFFFFF" }}>{layer.label}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: layer.color || accent }}>{layer.sublabel}</div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    /* 6. DYNAMIC COMPARISON (GIANT ❌ vs ✅) */
    case "dynamic_compare": {
      const leftP = spring({ frame, fps, config: { damping: 13, stiffness: 120 } });
      const rightP = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 13, stiffness: 120 } });
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70, width: "100%" }}>
          <div style={{ textAlign: "center", opacity: leftP, transform: `translateX(${interpolate(leftP, [0, 1], [-180, 0])}px)` }}>
            <div style={{ fontSize: 110, filter: "drop-shadow(0 0 40px #EF4444)" }}>❌</div>
            <div style={{ fontSize: 54, fontWeight: 900, color: "#FCA5A5" }}>{scene.compare_bad_title || "Before"}</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: "#FFFFFF" }}>{scene.compare_bad_stat || "Slow & Error-Prone"}</div>
          </div>
          <div style={{ width: 220, height: 4, background: `linear-gradient(90deg, #EF4444, ${accent}, #10B981)`, borderRadius: 999 }} />
          <div style={{ textAlign: "center", opacity: rightP, transform: `translateX(${interpolate(rightP, [0, 1], [180, 0])}px)` }}>
            <div style={{ fontSize: 110, filter: "drop-shadow(0 0 40px #10B981)" }}>✅</div>
            <div style={{ fontSize: 54, fontWeight: 900, color: "#6EE7B7" }}>{scene.compare_good_title || "After"}</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: "#FFFFFF" }}>{scene.compare_good_stat || "Fast & Scalable"}</div>
          </div>
        </div>
      );
    }

    /* 7. ORBITAL ANIMATION */
    case "orbital": {
      const orbitNodes = nodes.slice(0, 4);
      const radius = 290;
      return (
        <div style={{ position: "relative", width: 720, height: 720, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", width: radius * 2, height: radius * 2, borderRadius: "50%", border: `2px dashed ${accent}66` }} />
          <div style={{ fontSize: 145, filter: `drop-shadow(0 0 55px ${accent})`, transform: `scale(${enter})` }}>
            {scene.hero_icon || "⚡"}
          </div>
          {orbitNodes.map((n, idx) => {
            const angle = (frame * 0.032) + (idx * Math.PI * 2) / Math.max(1, orbitNodes.length);
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  transform: `translate(${x}px, ${y}px)`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 66, filter: `drop-shadow(0 0 24px ${n.color || secondary})` }}>
                  {n.icon || "🔹"}
                </span>
                <span style={{ fontSize: 24, fontWeight: 900, color: "#FFFFFF", textShadow: "0 4px 14px rgba(0,0,0,0.9)" }}>
                  {n.label}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    /* 8. CINEMATIC FLOW */
    case "cinematic_flow":
    default: {
      const ribbonShift = Math.sin(frame / 18) * 35;
      return (
        <div style={{ position: "relative", width: "100%", height: 780, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <svg
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.55 }}
            viewBox="0 0 1080 780"
          >
            <path
              d={`M-100,${220 + ribbonShift} Q280,${40 - ribbonShift} 540,${380 + ribbonShift} T1180,${200 - ribbonShift}`}
              fill="none"
              stroke={accent}
              strokeWidth="44"
              strokeLinecap="round"
              filter="blur(10px)"
            />
            <path
              d={`M-100,${540 - ribbonShift} Q340,${700 + ribbonShift} 620,${360 - ribbonShift} T1180,${560 + ribbonShift}`}
              fill="none"
              stroke={secondary}
              strokeWidth="36"
              strokeLinecap="round"
              filter="blur(12px)"
            />
          </svg>
          <div style={{ position: "relative", zIndex: 10, textAlign: "center", transform: `translateY(${floatY}px) scale(${enter})` }}>
            <div style={{ fontSize: 94, fontWeight: 900, color: "#FFFFFF", lineHeight: 0.98, textShadow: "0 12px 32px rgba(0,0,0,0.9)" }}>
              {scene.headline_top}
            </div>
            <div style={{ fontSize: 82, fontWeight: 900, color: accent, lineHeight: 1.05, textShadow: `0 0 40px ${accent}` }}>
              {scene.headline_accent}
            </div>
          </div>
        </div>
      );
    }
  }
};

/* ---------- FULL SCENE WRAPPER (CAMERA ZOOM + BRANDING + CAPTIONS) ---------- */
const FullScreenScene: React.FC<{
  scene: Scene;
  brandText: string;
  animSpeed: number;
}> = ({ scene, brandText, animSpeed }) => {
  const rawFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const animFrame = rawFrame * animSpeed;

  const accent = scene.accent_color || "#38BDF8";
  const secondary = scene.secondary_color || "#A855F7";

  // Smooth continuous After-Effects style camera drift
  const camScale = interpolate(rawFrame, [0, scene.durationInFrames], [1.0, 1.07]);
  const camPanY = interpolate(rawFrame, [0, scene.durationInFrames], [0, -18]);

  return (
    <AbsoluteFill
      style={{
        fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
        overflow: "hidden",
      }}
    >
      {scene.audioFile && <Audio src={staticFile(scene.audioFile)} />}

      <AmbientSpace frame={animFrame} accent={accent} secondary={secondary} />

      {/* Camera Layer */}
      <AbsoluteFill
        style={{
          transform: `scale(${camScale}) translateY(${camPanY}px)`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "160px 64px 280px",
          boxSizing: "border-box",
        }}
      >
        <SceneStage
          scene={scene}
          frame={animFrame}
          fps={fps}
          accent={accent}
          secondary={secondary}
        />
      </AbsoluteFill>

      {/* Free-Floating Top Brand Mark (No Box / No Border) */}
      <div
        style={{
          position: "absolute",
          top: 76,
          left: 60,
          right: 60,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 30,
        }}
      >
        <span
          style={{
            fontSize: 32,
            fontWeight: 900,
            color: "#FFFFFF",
            letterSpacing: "-0.02em",
            textShadow: `0 0 24px ${accent}`,
          }}
        >
          ☁️ {brandText || "CloudAndCode60"}
        </span>
        {scene.eyebrow && (
          <span
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: accent,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            {scene.eyebrow}
          </span>
        )}
      </div>

      {/* Synced Karaoke Captions */}
      <WordCaptions words={scene.words || []} rawFrame={rawFrame} accent={accent} />
    </AbsoluteFill>
  );
};

export const CloudWalkthroughComposition: React.FC<{ plan?: VideoPlan }> = ({ plan }) => {
  const activePlan = plan || (manifest as unknown as VideoPlan);
  const scenes: Scene[] = activePlan.scenes || activePlan.beats || [];
  const brandText = activePlan.brand_cloud_text || "CloudAndCode60";
  const animSpeed = activePlan.animation_speed || 1.0;

  let startFrame = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#03050D" }}>
      {scenes.map((scene, idx) => {
        const duration = scene.durationInFrames || 180;
        const from = startFrame;
        startFrame += duration;
        return (
          <Sequence key={scene.id || idx} from={from} durationInFrames={duration}>
            <FullScreenScene
              scene={scene}
              brandText={brandText}
              animSpeed={animSpeed}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

export const CloudWalkthroughTemplate = CloudWalkthroughComposition;
export default CloudWalkthroughComposition;