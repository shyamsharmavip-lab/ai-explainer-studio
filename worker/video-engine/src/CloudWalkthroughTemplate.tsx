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

interface UIField {
  label: string;
  value: string;
  is_success?: boolean;
  is_code?: boolean;
}

interface Beat {
  id: string;
  narrative_phase: string;
  hero_emoji?: string;
  title_dark: string;
  title_blue: string;
  topic_tags?: string[];
  breadcrumb_path?: string;
  card_heading: string;
  card_badge_type?: "alert" | "button" | string;
  card_badge_text?: string;
  section_title?: string;
  fields: UIField[];
  takeaway_emoji?: string;
  takeaway: string;
  audioFile: string;
  durationInFrames: number;
}

const BeatScene: React.FC<{
  beat: Beat;
  brandText: string;
  durationTag: string;
  isVertical: boolean;
}> = ({ beat, brandText, durationTag, isVertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerEnter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const titleEnter = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 15, stiffness: 110 } });
  const cardEnter = spring({ frame: Math.max(0, frame - 9), fps, config: { damping: 16, stiffness: 105 } });
  const takeawayEnter = spring({ frame: Math.max(0, frame - 15), fps, config: { damping: 16, stiffness: 110 } });

  const titleTranslateY = interpolate(titleEnter, [0, 1], [24, 0]);
  const cardScale = interpolate(cardEnter, [0, 1], [0.94, 1]);
  const cardTranslateY = interpolate(cardEnter, [0, 1], [32, 0]);
  const takeawayTranslateY = interpolate(takeawayEnter, [0, 1], [20, 0]);

  const tags = beat.topic_tags && beat.topic_tags.length > 0 ? beat.topic_tags : ["Cloud", "Best Practices"];
  const isAlert = beat.card_badge_type === "alert";

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #EAF6FF 0%, #BFE3FF 36%, #6BB9F0 72%, #2980B9 100%)",
        fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
        overflow: "hidden",
      }}
    >
      {beat.audioFile && <Audio src={staticFile(beat.audioFile)} />}

      {/* Soft Sky Clouds */}
      <div
        style={{
          position: "absolute",
          top: isVertical ? 220 : 120,
          left: -60,
          width: 340,
          height: 110,
          borderRadius: 999,
          background: "rgba(255, 255, 255, 0.55)",
          filter: "blur(6px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: isVertical ? 360 : 190,
          right: -50,
          width: 380,
          height: 120,
          borderRadius: 999,
          background: "rgba(255, 255, 255, 0.5)",
          filter: "blur(6px)",
        }}
      />

      {/* Bottom Mountain & Pine Landscape SVG */}
      <svg
        viewBox="0 0 1080 420"
        preserveAspectRatio="none"
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: "100%",
          height: isVertical ? 410 : 250,
          pointerEvents: "none",
        }}
      >
        {/* Distant Mountain Range */}
        <path
          d="M0,250 L180,110 L360,220 L560,85 L780,210 L950,120 L1080,210 L1080,420 L0,420 Z"
          fill="#5DA9E9"
          opacity="0.7"
        />
        {/* Mid-ground Hills */}
        <path
          d="M0,290 Q280,210 560,280 T1080,250 L1080,420 L0,420 Z"
          fill="#3498DB"
        />
        {/* Foreground Meadow */}
        <path
          d="M0,330 Q360,280 720,335 T1080,310 L1080,420 L0,420 Z"
          fill="#2ECC71"
        />
        <path
          d="M0,355 Q420,310 780,360 T1080,340 L1080,420 L0,420 Z"
          fill="#27AE60"
        />
        {/* Winding Trail */}
        <path
          d="M490,420 C510,375 610,365 585,332 C565,308 495,305 515,285 C530,270 575,268 565,255"
          fill="none"
          stroke="#F4D03F"
          strokeWidth="22"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Left Pine Trees */}
        <polygon points="75,245 35,365 115,365" fill="#145A32" />
        <polygon points="75,215 42,315 108,315" fill="#196F3D" />
        <polygon points="155,275 122,380 188,380" fill="#1E8449" />
        <polygon points="225,295 198,385 252,385" fill="#145A32" />
        {/* Right Pine Trees */}
        <polygon points="1005,235 960,365 1050,365" fill="#145A32" />
        <polygon points="1005,205 968,315 1042,315" fill="#196F3D" />
        <polygon points="920,275 885,380 955,380" fill="#1E8449" />
        <polygon points="845,295 815,385 875,385" fill="#145A32" />
      </svg>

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
        {/* ZONE 1: TOP HEADER BAR */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: headerEnter,
          }}
        >
          {/* Left CloudAndCode60 Pill */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 14,
              background: "linear-gradient(135deg, #00A1E0 0%, #0077B6 100%)",
              color: "#FFFFFF",
              padding: "14px 28px",
              borderRadius: 999,
              boxShadow: "0 10px 25px rgba(0, 119, 182, 0.32)",
              border: "2px solid rgba(255, 255, 255, 0.45)",
            }}
          >
            <span style={{ fontSize: 28 }}>☁️</span>
            <span
              style={{
                fontSize: 28,
                fontWeight: 900,
                letterSpacing: "-0.02em",
              }}
            >
              {brandText || "CloudAndCode60"}
            </span>
          </div>

          {/* Right Duration Lesson Pill */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              background: "#FFFFFF",
              color: "#0F172A",
              padding: "14px 26px",
              borderRadius: 999,
              boxShadow: "0 8px 20px rgba(15, 23, 42, 0.1)",
              border: "2px solid #E2E8F0",
            }}
          >
            <span style={{ fontSize: 24 }}>⏱️</span>
            <span
              style={{
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.04em",
              }}
            >
              {durationTag || "60-SECOND LESSON"}
            </span>
          </div>
        </div>

        {/* ZONE 2: HERO ICON + TWO-LINE TITLE + TOPIC TAG PILLS */}
        <div
          style={{
            opacity: titleEnter,
            transform: `translateY(${titleTranslateY}px)`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 24,
            marginTop: isVertical ? -10 : 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 26,
            }}
          >
            {/* 3D-Style Hero Badge Icon */}
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: 30,
                background: "linear-gradient(145deg, #FFFFFF 0%, #E0F2FE 100%)",
                boxShadow: "0 16px 32px rgba(2, 132, 199, 0.22), inset 0 2px 4px #FFFFFF",
                border: "3px solid #BAE6FD",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 58,
                flexShrink: 0,
              }}
            >
              {beat.hero_emoji || "⚡"}
            </div>

            {/* Two-Line Headline */}
            <div style={{ display: "flex", flexDirection: "column", textAlign: "left" }}>
              <div
                style={{
                  fontSize: isVertical ? 58 : 48,
                  fontWeight: 900,
                  color: "#0F172A",
                  lineHeight: 1.08,
                  letterSpacing: "-0.03em",
                }}
              >
                {beat.title_dark}
              </div>
              <div
                style={{
                  fontSize: isVertical ? 48 : 40,
                  fontWeight: 800,
                  color: "#0284C7",
                  lineHeight: 1.12,
                  letterSpacing: "-0.02em",
                  marginTop: 4,
                }}
              >
                {beat.title_blue}
              </div>
            </div>
          </div>

          {/* Topic Pill Badges */}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
            {tags.map((tag, i) => {
              const tagIcons = ["⚡", "🏷️", "✨"];
              return (
                <div
                  key={i}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    background: "#FFFFFF",
                    color: "#0F172A",
                    padding: "10px 24px",
                    borderRadius: 999,
                    fontSize: 23,
                    fontWeight: 800,
                    boxShadow: "0 6px 16px rgba(15, 23, 42, 0.08)",
                    border: "2px solid #CBD5E1",
                  }}
                >
                  <span>{tagIcons[i % tagIcons.length]}</span>
                  <span>{tag}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ZONE 3: MAIN BREADCRUMB CONSOLE CARD */}
        <div
          style={{
            opacity: cardEnter,
            transform: `translateY(${cardTranslateY}px) scale(${cardScale})`,
            background: "#FFFFFF",
            borderRadius: 32,
            boxShadow: "0 28px 60px rgba(15, 23, 42, 0.24)",
            border: "3px solid rgba(255, 255, 255, 0.9)",
            overflow: "hidden",
            width: "100%",
          }}
        >
          {/* Blue Top Breadcrumb Bar */}
          <div
            style={{
              background: "linear-gradient(90deg, #0077B6 0%, #00A1E0 100%)",
              padding: "18px 28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              color: "#FFFFFF",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 23, fontWeight: 700 }}>
              <span>🏠</span>
              <span>{beat.breadcrumb_path || "Developer Console  >  Execution Log"}</span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <span style={{ width: 12, height: 12, borderRadius: 999, background: "rgba(255,255,255,0.5)" }} />
              <span style={{ width: 12, height: 12, borderRadius: 999, background: "rgba(255,255,255,0.5)" }} />
            </div>
          </div>

          {/* Card Sub-Header Row */}
          <div
            style={{
              padding: "24px 32px 18px",
              borderBottom: "2px solid #F1F5F9",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 32 }}>{isAlert ? "⚠️" : "✅"}</span>
              <span style={{ fontSize: 32, fontWeight: 900, color: "#0F172A", letterSpacing: "-0.02em" }}>
                {beat.card_heading}
              </span>
            </div>

            {isAlert ? (
              <div
                style={{
                  background: "#FEE2E2",
                  color: "#DC2626",
                  border: "2px solid #FCA5A5",
                  padding: "10px 20px",
                  borderRadius: 12,
                  fontSize: 21,
                  fontWeight: 900,
                  letterSpacing: "0.03em",
                }}
              >
                ▲ {beat.card_badge_text || "LIMIT EXCEEDED"}
              </div>
            ) : (
              <div
                style={{
                  background: "#0284C7",
                  color: "#FFFFFF",
                  padding: "10px 24px",
                  borderRadius: 12,
                  fontSize: 22,
                  fontWeight: 800,
                  boxShadow: "0 4px 12px rgba(2, 132, 199, 0.3)",
                }}
              >
                {beat.card_badge_text || "Execute ▾"}
              </div>
            )}
          </div>

          {/* Card Body: Section Title & Structured Rows */}
          <div style={{ padding: "22px 32px 26px" }}>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                color: "#334155",
                marginBottom: 16,
              }}
            >
              {beat.section_title || "Execution Details"}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {(beat.fields || []).map((field, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 18,
                    background: "#F8FAFC",
                    border: "2px solid #E2E8F0",
                    borderRadius: 16,
                    padding: "14px 20px",
                  }}
                >
                  <span
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      color: field.is_code ? "#0369A1" : "#475569",
                      fontFamily: field.is_code ? "'Fira Code', 'Consolas', monospace" : "inherit",
                      minWidth: "34%",
                    }}
                  >
                    {field.label}
                  </span>

                  {field.is_success ? (
                    <span
                      style={{
                        background: "#DCFCE7",
                        color: "#15803D",
                        border: "2px solid #86EFAC",
                        padding: "6px 22px",
                        borderRadius: 999,
                        fontSize: 23,
                        fontWeight: 900,
                        letterSpacing: "0.04em",
                      }}
                    >
                      {field.value}
                    </span>
                  ) : (
                    <div
                      style={{
                        flex: 1,
                        background: "#FFFFFF",
                        border: "2px solid #CBD5E1",
                        borderRadius: 12,
                        padding: "10px 18px",
                        fontSize: 24,
                        fontWeight: 800,
                        color: "#0F172A",
                        fontFamily: field.is_code ? "'Fira Code', 'Consolas', monospace" : "inherit",
                      }}
                    >
                      {field.value}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Bottom Console Action Buttons */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 14,
                marginTop: 22,
              }}
            >
              <div
                style={{
                  padding: "10px 26px",
                  borderRadius: 12,
                  border: "2px solid #CBD5E1",
                  background: "#FFFFFF",
                  color: "#475569",
                  fontSize: 21,
                  fontWeight: 800,
                }}
              >
                CLOSE
              </div>
              <div
                style={{
                  padding: "10px 28px",
                  borderRadius: 12,
                  background: "#0284C7",
                  color: "#FFFFFF",
                  fontSize: 21,
                  fontWeight: 800,
                }}
              >
                SAVE
              </div>
            </div>
          </div>
        </div>

        {/* ZONE 4: DARK NAVY TAKEAWAY PILL */}
        <div
          style={{
            opacity: takeawayEnter,
            transform: `translateY(${takeawayTranslateY}px)`,
            background: "linear-gradient(90deg, #091E3A 0%, #0F294A 100%)",
            borderRadius: 28,
            padding: "20px 30px",
            display: "flex",
            alignItems: "center",
            gap: 20,
            boxShadow: "0 18px 36px rgba(9, 30, 58, 0.35)",
            border: "2px solid rgba(56, 189, 248, 0.35)",
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 999,
              background: "rgba(255, 255, 255, 0.14)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 36,
              flexShrink: 0,
            }}
          >
            {beat.takeaway_emoji || "🎯"}
          </div>
          <div
            style={{
              fontSize: isVertical ? 32 : 28,
              fontWeight: 800,
              color: "#FFFFFF",
              lineHeight: 1.25,
              letterSpacing: "-0.01em",
            }}
          >
            {beat.takeaway}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CloudWalkthroughTemplate: React.FC = () => {
  const beats: Beat[] = (manifest as any).beats || [];
  const brandText: string = (manifest as any).brand_cloud_text || "CloudAndCode60";
  const durationTag: string = (manifest as any).lesson_duration_tag || "60-SECOND LESSON";
  const isVertical = ((manifest as any).aspect_ratio || "9:16") === "9:16";

  let currentStartFrame = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0F172A" }}>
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

export default CloudWalkthroughTemplate;