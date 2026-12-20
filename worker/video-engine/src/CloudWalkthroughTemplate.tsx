import React from "react";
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

export interface FlowNode {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
}

export interface ChartBar {
  label: string;
  value: number;
  unit: string;
  color: string;
}

export interface MetricItem {
  label: string;
  value: string;
  delta: string;
  is_positive: boolean;
}

export interface UIField {
  label: string;
  value: string;
  is_success?: boolean;
  is_code?: boolean;
}

export interface ComparisonSide {
  heading: string;
  badge: string;
  points: string[];
  accent_color: string;
}

export interface Beat {
  id: string;
  narrative_phase: string;
  hero_emoji?: string;
  title_dark: string;
  title_blue: string;
  topic_tags?: string[];
  visual_type?:
    | "flow_diagram"
    | "bar_chart"
    | "metric_grid"
    | "code_block"
    | "comparison"
    | "console_card"
    | string;
  motion_style?: string;
  visual_heading?: string;
  flow_nodes?: FlowNode[];
  chart_bars?: ChartBar[];
  metrics?: MetricItem[];
  code_language?: string;
  code_lines?: string[];
  comparison_left?: ComparisonSide;
  comparison_right?: ComparisonSide;
  breadcrumb_path?: string;
  fields?: UIField[];
  takeaway_emoji?: string;
  takeaway: string;
  audioFile: string;
  durationInFrames: number;
}

export interface VideoPlan {
  platform_slug?: string;
  brand_cloud_text?: string;
  lesson_duration_tag?: string;
  footer_cta?: string;
  aspect_ratio?: string;
  template_id?: string;
  include_graphs?: boolean;
  beats: Beat[];
}

const DynamicVisualStage: React.FC<{ beat: Beat; isVertical: boolean }> = ({
  beat,
  isVertical,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vType = beat.visual_type || "console_card";

  // 1. ANIMATED FLOW DIAGRAM
  if (vType === "flow_diagram" && beat.flow_nodes && beat.flow_nodes.length > 0) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: isVertical ? "column" : "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          width: "100%",
        }}
      >
        {beat.flow_nodes.map((node, idx) => {
          const p = spring({
            frame: Math.max(0, frame - 4 - idx * 8),
            fps,
            config: { damping: 14, stiffness: 120 },
          });
          const pulse = Math.sin((frame + idx * 14) / 9) * 5;
          const accent = node.color || "#38BDF8";
          return (
            <React.Fragment key={idx}>
              <div
                style={{
                  width: isVertical ? "100%" : 220,
                  opacity: p,
                  transform: `translateY(${interpolate(p, [0, 1], [26, 0])}px) scale(${interpolate(
                    p,
                    [0, 1],
                    [0.9, 1]
                  )})`,
                  background: "rgba(15, 23, 42, 0.85)",
                  borderRadius: 22,
                  padding: "20px 24px",
                  border: `2px solid ${accent}`,
                  boxShadow: `0 0 28px ${accent}33`,
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                }}
              >
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 16,
                    background: `${accent}26`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 30,
                    flexShrink: 0,
                  }}
                >
                  {node.icon || "⚡"}
                </div>
                <div>
                  <div style={{ fontSize: 25, fontWeight: 900, color: "#F8FAFC" }}>
                    {node.title}
                  </div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 600,
                      color: "#94A3B8",
                      marginTop: 2,
                    }}
                  >
                    {node.subtitle}
                  </div>
                </div>
              </div>
              {idx < (beat.flow_nodes?.length || 0) - 1 && (
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 900,
                    color: "#38BDF8",
                    transform: isVertical
                      ? `translateY(${pulse}px)`
                      : `translateX(${pulse}px)`,
                    opacity: p,
                    textShadow: "0 0 14px rgba(56, 189, 248, 0.8)",
                  }}
                >
                  {isVertical ? "↓" : "→"}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  }

  // 2. ANIMATED GROWING BAR CHART
  if (vType === "bar_chart" && beat.chart_bars && beat.chart_bars.length > 0) {
    const maxVal = Math.max(...beat.chart_bars.map((b) => Math.max(1, b.value)));
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 24, width: "100%" }}>
        {beat.chart_bars.map((bar, idx) => {
          const grow = spring({
            frame: Math.max(0, frame - 4 - idx * 8),
            fps,
            config: { damping: 16, stiffness: 80 },
          });
          const pct = Math.min(100, (bar.value / maxVal) * 100);
          const color = bar.color || "#38BDF8";
          return (
            <div key={idx} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 25,
                  fontWeight: 800,
                  color: "#F8FAFC",
                }}
              >
                <span>{bar.label}</span>
                <span style={{ color }}>
                  {Math.round(bar.value * grow)} {bar.unit}
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: 40,
                  background: "rgba(30, 41, 59, 0.9)",
                  borderRadius: 999,
                  overflow: "hidden",
                  padding: 4,
                  border: "1px solid rgba(148, 163, 184, 0.2)",
                }}
              >
                <div
                  style={{
                    width: `${pct * grow}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${color}, #38BDF8)`,
                    boxShadow: `0 0 20px ${color}66`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 3. ANIMATED METRIC GRID
  if (vType === "metric_grid" && beat.metrics && beat.metrics.length > 0) {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, width: "100%" }}>
        {beat.metrics.map((m, idx) => {
          const p = spring({
            frame: Math.max(0, frame - 4 - idx * 6),
            fps,
            config: { damping: 14, stiffness: 120 },
          });
          const borderCol = m.is_positive
            ? "rgba(52, 211, 153, 0.5)"
            : "rgba(248, 113, 113, 0.5)";
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `scale(${interpolate(p, [0, 1], [0.88, 1])})`,
                background: "rgba(15, 23, 42, 0.9)",
                border: `2px solid ${borderCol}`,
                borderRadius: 22,
                padding: "22px 24px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ fontSize: 19, fontWeight: 700, color: "#94A3B8" }}>
                {m.label}
              </div>
              <div
                style={{
                  fontSize: 42,
                  fontWeight: 900,
                  color: "#FFFFFF",
                  lineHeight: 1.05,
                }}
              >
                {m.value}
              </div>
              <div
                style={{
                  alignSelf: "flex-start",
                  fontSize: 16,
                  fontWeight: 900,
                  padding: "4px 12px",
                  borderRadius: 999,
                  background: m.is_positive
                    ? "rgba(16, 185, 129, 0.2)"
                    : "rgba(239, 68, 68, 0.2)",
                  color: m.is_positive ? "#34D399" : "#F87171",
                }}
              >
                {m.delta}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 4. ANIMATED CODE BLOCK
  if (vType === "code_block" && beat.code_lines && beat.code_lines.length > 0) {
    return (
      <div
        style={{
          background: "#020617",
          borderRadius: 22,
          padding: "24px 28px",
          fontFamily: "'Fira Code', 'Consolas', monospace",
          border: "1px solid rgba(56, 189, 248, 0.3)",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          width: "100%",
        }}
      >
        <div
          style={{
            fontSize: 15,
            fontWeight: 800,
            color: "#38BDF8",
            textTransform: "uppercase",
            marginBottom: 4,
          }}
        >
          {beat.code_language || "CODE"}
        </div>
        {beat.code_lines.map((line, idx) => {
          const p = spring({
            frame: Math.max(0, frame - 4 - idx * 6),
            fps,
            config: { damping: 16, stiffness: 120 },
          });
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateX(${interpolate(p, [0, 1], [-18, 0])}px)`,
                fontSize: isVertical ? 23 : 20,
                color: "#E2E8F0",
                lineHeight: 1.4,
                display: "flex",
                gap: 14,
              }}
            >
              <span style={{ color: "#475569", userSelect: "none" }}>{idx + 1}</span>
              <span>{line}</span>
            </div>
          );
        })}
      </div>
    );
  }

  // 5. SIDE-BY-SIDE COMPARISON
  if (vType === "comparison" && beat.comparison_left && beat.comparison_right) {
    const sides = [beat.comparison_left, beat.comparison_right];
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isVertical ? "1fr" : "1fr 1fr",
          gap: 18,
          width: "100%",
        }}
      >
        {sides.map((side, idx) => {
          const p = spring({
            frame: Math.max(0, frame - 4 - idx * 10),
            fps,
            config: { damping: 15, stiffness: 110 },
          });
          const col = side.accent_color || "#38BDF8";
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${interpolate(p, [0, 1], [20, 0])}px)`,
                background: "rgba(15, 23, 42, 0.9)",
                border: `2px solid ${col}`,
                borderRadius: 22,
                padding: "20px 24px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 14,
                }}
              >
                <span style={{ fontSize: 23, fontWeight: 900, color: "#FFFFFF" }}>
                  {side.heading}
                </span>
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 900,
                    padding: "4px 12px",
                    borderRadius: 999,
                    background: `${col}26`,
                    color: col,
                  }}
                >
                  {side.badge}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {(side.points || []).map((pt, i) => (
                  <div
                    key={i}
                    style={{ fontSize: 20, fontWeight: 600, color: "#CBD5E1" }}
                  >
                    • {pt}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 6. MODERN GLASS CONSOLE CARD (Fallback)
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, width: "100%" }}>
      {(beat.fields || []).map((field, idx) => (
        <div
          key={idx}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 18,
            background: "rgba(15, 23, 42, 0.85)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            borderRadius: 16,
            padding: "16px 22px",
          }}
        >
          <span
            style={{
              fontSize: 23,
              fontWeight: 700,
              color: field.is_code ? "#38BDF8" : "#94A3B8",
              fontFamily: field.is_code
                ? "'Fira Code', 'Consolas', monospace"
                : "inherit",
            }}
          >
            {field.label}
          </span>
          {field.is_success ? (
            <span
              style={{
                background: "rgba(16, 185, 129, 0.2)",
                color: "#34D399",
                border: "1px solid rgba(52, 211, 153, 0.5)",
                padding: "6px 20px",
                borderRadius: 999,
                fontSize: 21,
                fontWeight: 900,
              }}
            >
              {field.value}
            </span>
          ) : (
            <span
              style={{
                background: "rgba(30, 41, 59, 0.9)",
                border: "1px solid rgba(148, 163, 184, 0.3)",
                borderRadius: 12,
                padding: "8px 18px",
                fontSize: 22,
                fontWeight: 800,
                color: "#F8FAFC",
              }}
            >
              {field.value}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};

const BeatScene: React.FC<{
  beat: Beat;
  brandText: string;
  durationTag: string;
  isVertical: boolean;
}> = ({ beat, brandText, durationTag, isVertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Fast crisp entrances so frame 0 never looks blank
  const titleEnter = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });
  const cardEnter = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: { damping: 15, stiffness: 120 },
  });
  const takeawayEnter = spring({
    frame: Math.max(0, frame - 7),
    fps,
    config: { damping: 15, stiffness: 120 },
  });

  // Continuous ambient motion
  const orb1X = Math.sin(frame / 40) * 60;
  const orb1Y = Math.cos(frame / 50) * 40;
  const orb2X = Math.cos(frame / 38) * 70;
  const orb2Y = Math.sin(frame / 46) * 50;
  const gridShift = (frame * 1.2) % 64;

  const tags =
    beat.topic_tags && beat.topic_tags.length > 0
      ? beat.topic_tags
      : ["Cloud", "Motion"];

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 20% 15%, #0F172A 0%, #050816 55%, #020617 100%)",
        fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
        overflow: "hidden",
      }}
    >
      {beat.audioFile && <Audio src={staticFile(beat.audioFile)} />}

      {/* Animated Tech Grid */}
      <div
        style={{
          position: "absolute",
          inset: -64,
          backgroundImage:
            "linear-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.08) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          transform: `translate(${gridShift}px, ${gridShift}px)`,
        }}
      />

      {/* Drifting Aurora Glow Orbs */}
      <div
        style={{
          position: "absolute",
          top: isVertical ? 140 + orb1Y : -80 + orb1Y,
          left: -100 + orb1X,
          width: 560,
          height: 560,
          borderRadius: 999,
          background:
            "radial-gradient(circle, rgba(139, 92, 246, 0.35) 0%, transparent 70%)",
          filter: "blur(50px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -120 + orb2Y,
          right: -120 + orb2X,
          width: 620,
          height: 620,
          borderRadius: 999,
          background:
            "radial-gradient(circle, rgba(6, 182, 212, 0.32) 0%, transparent 70%)",
          filter: "blur(55px)",
        }}
      />

      {/* Main Content Container */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          height: "100%",
          padding: isVertical ? "68px 54px 86px" : "40px 80px 48px",
          boxSizing: "border-box",
        }}
      >
        {/* Top Header Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              background: "linear-gradient(135deg, #00A1E0 0%, #6366F1 100%)",
              color: "#FFFFFF",
              padding: "12px 26px",
              borderRadius: 999,
              boxShadow: "0 0 28px rgba(0, 161, 224, 0.45)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
            }}
          >
            <span style={{ fontSize: 26 }}>☁️</span>
            <span style={{ fontSize: 26, fontWeight: 900 }}>
              {brandText || "CloudAndCode60"}
            </span>
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              background: "rgba(15, 23, 42, 0.85)",
              color: "#E2E8F0",
              padding: "12px 24px",
              borderRadius: 999,
              border: "1px solid rgba(148, 163, 184, 0.3)",
            }}
          >
            <span style={{ fontSize: 22 }}>⏱️</span>
            <span style={{ fontSize: 20, fontWeight: 800 }}>
              {durationTag || "60-SECOND LESSON"}
            </span>
          </div>
        </div>

        {/* Hero Headline */}
        <div
          style={{
            opacity: titleEnter,
            transform: `translateY(${interpolate(titleEnter, [0, 1], [18, 0])}px)`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div
              style={{
                width: 102,
                height: 102,
                borderRadius: 28,
                background:
                  "linear-gradient(145deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95))",
                border: "2px solid rgba(56, 189, 248, 0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 52,
                boxShadow: "0 0 32px rgba(56, 189, 248, 0.25)",
              }}
            >
              {beat.hero_emoji || "⚡"}
            </div>
            <div>
              <div
                style={{
                  fontSize: isVertical ? 54 : 46,
                  fontWeight: 900,
                  color: "#FFFFFF",
                  lineHeight: 1.08,
                }}
              >
                {beat.title_dark}
              </div>
              <div
                style={{
                  fontSize: isVertical ? 44 : 38,
                  fontWeight: 800,
                  background: "linear-gradient(90deg, #38BDF8, #A78BFA)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  lineHeight: 1.12,
                }}
              >
                {beat.title_blue}
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            {tags.map((t, i) => (
              <span
                key={i}
                style={{
                  background: "rgba(30, 41, 59, 0.8)",
                  color: "#BAE6FD",
                  padding: "8px 22px",
                  borderRadius: 999,
                  fontSize: 21,
                  fontWeight: 700,
                  border: "1px solid rgba(56, 189, 248, 0.35)",
                }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Dynamic Glass Stage */}
        <div
          style={{
            opacity: cardEnter,
            transform: `translateY(${interpolate(cardEnter, [0, 1], [24, 0])}px) scale(${interpolate(
              cardEnter,
              [0, 1],
              [0.95, 1]
            )})`,
            background: "rgba(15, 23, 42, 0.72)",
            backdropFilter: "blur(20px)",
            borderRadius: 32,
            boxShadow: "0 30px 70px rgba(0, 0, 0, 0.55)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            overflow: "hidden",
            width: "100%",
          }}
        >
          <div
            style={{
              background:
                "linear-gradient(90deg, rgba(14, 165, 233, 0.25), rgba(139, 92, 246, 0.25))",
              borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
              padding: "16px 28px",
              color: "#E2E8F0",
              fontSize: 21,
              fontWeight: 800,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>
              {beat.visual_heading ||
                beat.breadcrumb_path ||
                "CloudAndCode60  >  Visual Flow"}
            </span>
            <span
              style={{
                fontSize: 15,
                color: "#38BDF8",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              {(beat.visual_type || "card").replace("_", " ")}
            </span>
          </div>
          <div style={{ padding: "28px 30px" }}>
            <DynamicVisualStage beat={beat} isVertical={isVertical} />
          </div>
        </div>

        {/* Bottom Takeaway Pill */}
        <div
          style={{
            opacity: takeawayEnter,
            transform: `translateY(${interpolate(takeawayEnter, [0, 1], [16, 0])}px)`,
            background:
              "linear-gradient(90deg, rgba(14, 165, 233, 0.18), rgba(139, 92, 246, 0.18))",
            borderRadius: 26,
            padding: "20px 30px",
            display: "flex",
            alignItems: "center",
            gap: 20,
            border: "1px solid rgba(56, 189, 248, 0.4)",
            boxShadow: "0 0 28px rgba(14, 165, 233, 0.18)",
          }}
        >
          <span style={{ fontSize: 38 }}>{beat.takeaway_emoji || "🎯"}</span>
          <span
            style={{
              fontSize: isVertical ? 31 : 27,
              fontWeight: 800,
              color: "#FFFFFF",
            }}
          >
            {beat.takeaway}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CloudWalkthroughComposition: React.FC<{ plan?: VideoPlan }> = ({
  plan,
}) => {
  const activePlan = plan || (manifest as unknown as VideoPlan);
  const beats: Beat[] = activePlan.beats || [];
  const brandText: string = activePlan.brand_cloud_text || "CloudAndCode60";
  const durationTag: string =
    activePlan.lesson_duration_tag || "60-SECOND LESSON";
  const isVertical = (activePlan.aspect_ratio || "9:16") === "9:16";

  let currentStartFrame = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#050816" }}>
      {beats.map((beat, idx) => {
        const duration = beat.durationInFrames || 180;
        const from = currentStartFrame;
        currentStartFrame += duration;

        return (
          <Sequence key={beat.id || idx} from={from} durationInFrames={duration}>
            <BeatScene
              beat={beat}
              brandText={brandText}
              durationTag={durationTag}
              isVertical={isVertical}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

export const CloudWalkthroughTemplate = CloudWalkthroughComposition;
export default CloudWalkthroughComposition;