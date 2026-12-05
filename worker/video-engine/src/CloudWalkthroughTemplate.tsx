import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export interface UIField {
  label: string;
  value: string;
  callout_step: number;
  callout_text: string;
}

export interface Beat {
  id: string;
  narrative_phase?: string;
  step_badge: string;
  title_dark: string;
  title_blue: string;
  window_app_name: string;
  window_tabs: string[];
  active_tab_index: number;
  card_heading: string;
  card_subheading: string;
  action_button: string;
  form_title: string;
  fields: UIField[];
  takeaway: string;
  stepper_index: number;
  narration: string;
  audioFile: string;
  durationInFrames: number;
  words: { word: string; startFrame: number; endFrame: number }[];
}

export interface VideoPlan {
  platform_slug?: string;
  brand_cloud_text?: string;
  lesson_duration_tag?: string;
  stepper_labels?: string[];
  footer_cta?: string;
  aspect_ratio: string;
  beats: Beat[];
}

interface NicheTheme {
  primaryBlue: string;
  gradientTop: string;
  gradientMid: string;
  gradientBottom: string;
  hillLight: string;
  hillMid: string;
  hillDark: string;
  pineLight: string;
  pineDark: string;
  deepNavy: string;
  actionBlue: string;
  white: string;
  tealAccent: string;
  badgeIcon: string;
}

/**
 * Niche-Matched 60-30-10 Color Theme System
 * 60% Primary Atmosphere | 30% Crisp White Interface | 10% High-Contrast Accent
 */
const NICHE_THEMES: Record<string, NicheTheme> = {
  salesforce_agentforce: {
    primaryBlue: "#00A1E0",
    gradientTop: "#E8F6FE",
    gradientMid: "#BCE3FA",
    gradientBottom: "#0077B6",
    hillLight: "#6EC2EE",
    hillMid: "#2A8FD4",
    hillDark: "#0F5C99",
    pineLight: "#134E7A",
    pineDark: "#0D3C61",
    deepNavy: "#032D60",
    actionBlue: "#0176D3",
    white: "#FFFFFF",
    tealAccent: "#2EC4B6",
    badgeIcon: "☁",
  },
  microsoft: {
    primaryBlue: "#0078D4",
    gradientTop: "#EBF5FF",
    gradientMid: "#C7E0F4",
    gradientBottom: "#004578",
    hillLight: "#71AFE5",
    hillMid: "#2B88D8",
    hillDark: "#106EBE",
    pineLight: "#005A9E",
    pineDark: "#004578",
    deepNavy: "#102A43",
    actionBlue: "#005A9E",
    white: "#FFFFFF",
    tealAccent: "#00B7C3",
    badgeIcon: "⊞",
  },
  ai_llm_ml: {
    primaryBlue: "#6366F1",
    gradientTop: "#EEF2FF",
    gradientMid: "#C7D2FE",
    gradientBottom: "#3730A3",
    hillLight: "#A5B4FC",
    hillMid: "#6366F1",
    hillDark: "#4338CA",
    pineLight: "#3730A3",
    pineDark: "#312E81",
    deepNavy: "#1E1B4B",
    actionBlue: "#4F46E5",
    white: "#FFFFFF",
    tealAccent: "#10B981",
    badgeIcon: "🧠",
  },
  claude_agents: {
    primaryBlue: "#D97757",
    gradientTop: "#FDF4F0",
    gradientMid: "#F7D9CC",
    gradientBottom: "#9A3412",
    hillLight: "#FDBA74",
    hillMid: "#EA580C",
    hillDark: "#C2410C",
    pineLight: "#9A3412",
    pineDark: "#7C2D12",
    deepNavy: "#291D18",
    actionBlue: "#C25938",
    white: "#FFFFFF",
    tealAccent: "#F59E0B",
    badgeIcon: "✦",
  },
  dev_math: {
    primaryBlue: "#0284C7",
    gradientTop: "#F0F9FF",
    gradientMid: "#BAE6FD",
    gradientBottom: "#075985",
    hillLight: "#7DD3FC",
    hillMid: "#0EA5E9",
    hillDark: "#0369A1",
    pineLight: "#075985",
    pineDark: "#0C4A6E",
    deepNavy: "#0F172A",
    actionBlue: "#0369A1",
    white: "#FFFFFF",
    tealAccent: "#38BDF8",
    badgeIcon: "∑",
  },
  fresher_guide: {
    primaryBlue: "#059669",
    gradientTop: "#ECFDF5",
    gradientMid: "#A7F3D0",
    gradientBottom: "#065F46",
    hillLight: "#6EE7B7",
    hillMid: "#10B981",
    hillDark: "#047857",
    pineLight: "#065F46",
    pineDark: "#064E3B",
    deepNavy: "#064E3B",
    actionBlue: "#047857",
    white: "#FFFFFF",
    tealAccent: "#FBBF24",
    badgeIcon: "🚀",
  },
};

function resolveTheme(slug?: string): NicheTheme {
  if (!slug) return NICHE_THEMES.salesforce_agentforce;
  return NICHE_THEMES[slug.toLowerCase().trim()] || NICHE_THEMES.salesforce_agentforce;
}

/**
 * LAYER 1 (Gradient Background) + LAYER 2 (Decorative Clouds & Landscape Silhouettes)
 */
const BackgroundAndCloudsLayer: React.FC<{ isPortrait: boolean; theme: NicheTheme }> = ({
  isPortrait,
  theme,
}) => {
  const frame = useCurrentFrame();
  const cloudDriftRight = interpolate(frame, [0, 360], [0, 32]);
  const cloudDriftLeft = interpolate(frame, [0, 360], [0, -26]);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${theme.gradientTop} 0%, ${theme.gradientMid} 38%, ${theme.primaryBlue} 88%, ${theme.gradientBottom} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Layer 2: Decorative Clouds + Horizon Pine Hills */}
      <svg
        viewBox={isPortrait ? "0 0 1080 1920" : "0 0 1920 1080"}
        preserveAspectRatio="xMidYMid slice"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      >
        {/* Top-Right Soft Cloud */}
        <g transform={`translate(${cloudDriftRight}, 0)`} opacity={0.55}>
          <circle cx={isPortrait ? 940 : 1720} cy="240" r="115" fill={theme.white} />
          <circle cx={isPortrait ? 1040 : 1820} cy="265" r="95" fill={theme.white} />
          <circle cx={isPortrait ? 850 : 1630} cy="280" r="78" fill={theme.white} />
        </g>

        {/* Mid-Left Soft Cloud */}
        <g transform={`translate(${cloudDriftLeft}, 0)`} opacity={0.42}>
          <circle cx="110" cy={isPortrait ? 520 : 340} r="145" fill={theme.white} />
          <circle cx="240" cy={isPortrait ? 560 : 380} r="110" fill={theme.white} />
        </g>

        {/* Bottom-Right Cloud */}
        <g transform={`translate(${cloudDriftRight * 0.6}, 0)`} opacity={0.45}>
          <circle cx={isPortrait ? 960 : 1760} cy={isPortrait ? 1480 : 880} r="150" fill={theme.white} />
          <circle cx={isPortrait ? 830 : 1630} cy={isPortrait ? 1520 : 920} r="105" fill={theme.white} />
        </g>

        {/* Distant Layered Hills & Pine Trees */}
        {isPortrait && (
          <g>
            <path
              d="M0,1520 Q320,1415 640,1510 T1080,1470 L1080,1920 L0,1920 Z"
              fill={theme.hillLight}
              opacity={0.65}
            />
            <path
              d="M0,1640 Q400,1550 780,1650 T1080,1600 L1080,1920 L0,1920 Z"
              fill={theme.hillMid}
              opacity={0.78}
            />
            <path
              d="M0,1745 Q300,1695 660,1755 T1080,1715 L1080,1920 L0,1920 Z"
              fill={theme.hillDark}
            />
            <polygon points="55,1560 18,1765 92,1765" fill={theme.pineLight} />
            <polygon points="112,1610 75,1785 148,1785" fill={theme.pineDark} />
            <polygon points="990,1530 945,1755 1035,1755" fill={theme.pineLight} />
            <polygon points="1040,1590 1005,1775 1075,1775" fill={theme.pineDark} />
          </g>
        )}
      </svg>

      {/* Subtle Brand Values Watermark */}
      {isPortrait && (
        <div
          style={{
            position: "absolute",
            right: 34,
            top: 470,
            textAlign: "center",
            color: theme.deepNavy,
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: "0.22em",
            lineHeight: 1.65,
            opacity: 0.45,
          }}
        >
          <div>PEOPLE</div>
          <div>IDEAS</div>
          <div>CUSTOMERS</div>
          <div>A BRIGHTER</div>
          <div>TOMORROW</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const BeatScene: React.FC<{
  beat: Beat;
  beatIndex: number;
  totalBeats: number;
  plan: VideoPlan;
  isPortrait: boolean;
  theme: NicheTheme;
}> = ({ beat, beatIndex, totalBeats, plan, isPortrait, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  /**
   * STEP 10: EXACT MOTION CHOREOGRAPHY (60 FPS)
   * 1. Title: Fade + Scale (0.8s = 48 frames)
   * 2. SaaS UI: Slide Up (0.6s = 36 frames)
   * 3. Callout 1: Pop Animation (0.3s = 18 frames, starts at frame 36)
   * 4. Callout 2: Pop Animation (0.3s = 18 frames, starts at frame 60)
   * 5. Progress Bar: Fill Animation (1.0s = 60 frames)
   * 6. CTA: Bounce In (0.5s = 30 frames)
   */
  const titleProgress = interpolate(frame, [0, 48], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const titleScale = interpolate(titleProgress, [0, 1], [0.92, 1]);

  const uiSlideProgress = interpolate(frame, [0, 36], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const uiTranslateY = interpolate(uiSlideProgress, [0, 1], [64, 0]);

  const callout1Pop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    durationInFrames: 18,
    config: { damping: 11, stiffness: 220 },
  });

  const callout2Pop = spring({
    frame: Math.max(0, frame - 60),
    fps,
    durationInFrames: 18,
    config: { damping: 11, stiffness: 220 },
  });

  const progressFill = interpolate(frame, [12, 72], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });

  const ctaBounce = spring({
    frame: Math.max(0, frame - 18),
    fps,
    durationInFrames: 30,
    config: { damping: 10, stiffness: 180 },
  });

  const accentPulse = 1 + 0.07 * Math.sin(frame / 6);

  const stepperLabels =
    plan.stepper_labels && plan.stepper_labels.length === 3
      ? plan.stepper_labels
      : ["Navigate", "Configure", "Deploy"];

  const field1 = beat.fields?.[0];
  const field2 = beat.fields?.[2] || beat.fields?.[1];

  const prevFraction = beatIndex / Math.max(1, totalBeats);
  const targetFraction = (beatIndex + 1) / Math.max(1, totalBeats);
  const currentFillFraction = prevFraction + (targetFraction - prevFraction) * progressFill;

  return (
    <AbsoluteFill
      style={{
        fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
        padding: isPortrait ? "0 52px" : "0 64px",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* =====================================================================
          ZONE 1: HEADER (15% Height = 288px on 1920) — Rule of Thirds Top Band
         ===================================================================== */}
      <div
        style={{
          height: "15%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingTop: isPortrait ? 24 : 8,
        }}
      >
        {/* Top-Left Rule-of-Thirds Intersection: Niche Brand Logo */}
        <div
          style={{
            background: theme.primaryBlue,
            color: theme.white,
            fontWeight: 900,
            fontStyle: "italic",
            fontSize: isPortrait ? 32 : 22,
            padding: isPortrait ? "16px 32px" : "10px 22px",
            borderRadius: 999,
            boxShadow: "0 12px 28px rgba(3, 45, 96, 0.25)",
            border: "2px solid rgba(255,255,255,0.65)",
            letterSpacing: "-0.02em",
          }}
        >
          {theme.badgeIcon} {plan.brand_cloud_text || "salesforce"}
        </div>

        {/* Top-Right Pill: 60-SECOND LESSON */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.88)",
            border: `2px solid ${theme.tealAccent}`,
            color: theme.deepNavy,
            fontWeight: 800,
            fontSize: isPortrait ? 20 : 15,
            padding: isPortrait ? "12px 24px" : "8px 18px",
            borderRadius: 999,
            letterSpacing: "0.06em",
            display: "flex",
            alignItems: "center",
            gap: 10,
            boxShadow: "0 8px 20px rgba(3, 45, 96, 0.08)",
          }}
        >
          <span style={{ color: theme.tealAccent, fontSize: isPortrait ? 24 : 18 }}>⏱</span>
          <span>{plan.lesson_duration_tag || "60-SECOND LESSON"}</span>
        </div>
      </div>

      {/* =====================================================================
          ZONE 2: TITLE (15% Height = 288px) — Layer 5 Top Priority (72-100px)
         ===================================================================== */}
      <div
        style={{
          height: "15%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          opacity: titleProgress,
          transform: `scale(${titleScale})`,
          transformOrigin: "left center",
          zIndex: 50,
        }}
      >
        <div
          style={{
            fontSize: isPortrait ? 78 : 44,
            fontWeight: 900,
            color: theme.deepNavy,
            lineHeight: 1.02,
            letterSpacing: "-0.03em",
          }}
        >
          {beat.title_dark}
        </div>
        <div
          style={{
            fontSize: isPortrait ? 58 : 34,
            fontWeight: 800,
            color: theme.actionBlue,
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
            marginTop: 4,
          }}
        >
          {beat.title_blue}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: isPortrait ? 14 : 8 }}>
          <span
            style={{
              background: theme.white,
              padding: isPortrait ? "8px 20px" : "5px 14px",
              borderRadius: 999,
              color: theme.deepNavy,
              fontWeight: 800,
              fontSize: isPortrait ? 18 : 13,
              letterSpacing: "0.08em",
              boxShadow: "0 4px 12px rgba(3,45,96,0.08)",
            }}
          >
            {beat.step_badge}
          </span>
          {beat.narrative_phase && (
            <span
              style={{
                background: theme.tealAccent,
                color: theme.deepNavy,
                padding: isPortrait ? "8px 16px" : "5px 12px",
                borderRadius: 999,
                fontWeight: 900,
                fontSize: isPortrait ? 16 : 12,
                letterSpacing: "0.1em",
              }}
            >
              {beat.narrative_phase}
            </span>
          )}
        </div>
      </div>

      {/* =====================================================================
          ZONE 3: MAIN DEMO (40% Height = 768px) — Layer 3 UI + Layer 4 Callouts
         ===================================================================== */}
      <div
        style={{
          height: "40%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          zIndex: 30,
        }}
      >
        <div
          style={{
            width: "100%",
            position: "relative",
            background: "rgba(255, 255, 255, 0.78)",
            borderRadius: 34,
            padding: 16,
            boxShadow: "0 24px 60px rgba(3, 45, 96, 0.18)",
            opacity: uiSlideProgress,
            transform: `translateY(${uiTranslateY}px)`,
          }}
        >
          {/* 30% Secondary White Interface Card */}
          <div
            style={{
              background: theme.white,
              borderRadius: 24,
              overflow: "hidden",
              border: "1px solid #E2E8F0",
            }}
          >
            {/* App Header Bar */}
            <div
              style={{
                background: theme.actionBlue,
                color: theme.white,
                padding: isPortrait ? "16px 24px" : "10px 20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span style={{ fontWeight: 800, fontSize: isPortrait ? 22 : 16 }}>
                  ⠿ {beat.window_app_name || "Console"}
                </span>
                <div style={{ display: "flex", gap: 6 }}>
                  {(beat.window_tabs || ["Home", "Objects", "Records", "Deploy"]).slice(0, 4).map((tab, i) => {
                    const active = i === (beat.active_tab_index ?? 1);
                    return (
                      <span
                        key={i}
                        style={{
                          padding: isPortrait ? "6px 14px" : "4px 10px",
                          borderRadius: 8,
                          fontSize: isPortrait ? 17 : 13,
                          fontWeight: active ? 800 : 500,
                          background: active ? "rgba(255,255,255,0.22)" : "transparent",
                          borderBottom: active ? `3px solid ${theme.tealAccent}` : "none",
                        }}
                      >
                        {tab}
                      </span>
                    );
                  })}
                </div>
              </div>
              <div style={{ fontSize: isPortrait ? 18 : 14 }}>🔍 🔔 👤</div>
            </div>

            {/* Object Subheader — Action Button aligned to Right-Third Focal Point */}
            <div
              style={{
                background: theme.white,
                padding: isPortrait ? "20px 26px" : "12px 20px",
                borderBottom: "1px solid #E2E8F0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div
                  style={{
                    width: isPortrait ? 52 : 38,
                    height: isPortrait ? 52 : 38,
                    borderRadius: 12,
                    background: theme.primaryBlue,
                    color: theme.white,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: isPortrait ? 26 : 18,
                    fontWeight: 900,
                  }}
                >
                  {theme.badgeIcon}
                </div>
                <div>
                  <div style={{ fontSize: isPortrait ? 26 : 19, fontWeight: 800, color: theme.deepNavy }}>
                    {beat.card_heading}
                  </div>
                  <div style={{ fontSize: isPortrait ? 17 : 13, color: "#475569" }}>
                    {beat.card_subheading}
                  </div>
                </div>
              </div>

              {/* Focal Action Button with 10% Accent Ring */}
              <div style={{ position: "relative" }}>
                <div
                  style={{
                    position: "absolute",
                    inset: -10,
                    borderRadius: 999,
                    border: `4px solid ${theme.tealAccent}`,
                    transform: `scale(${accentPulse})`,
                  }}
                />
                <div
                  style={{
                    background: theme.actionBlue,
                    color: theme.white,
                    fontWeight: 800,
                    fontSize: isPortrait ? 19 : 14,
                    padding: isPortrait ? "10px 28px" : "6px 18px",
                    borderRadius: 8,
                  }}
                >
                  {beat.action_button || "New"}
                </div>
              </div>
            </div>

            {/* Form / Code Body (High Contrast Dark Text on White Background) */}
            <div style={{ padding: isPortrait ? "24px 28px" : "14px 22px", background: "#F8FAFC" }}>
              <div
                style={{
                  fontSize: isPortrait ? 24 : 17,
                  fontWeight: 800,
                  color: theme.deepNavy,
                  marginBottom: isPortrait ? 16 : 10,
                }}
              >
                {beat.form_title}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: isPortrait ? 14 : 8 }}>
                {(beat.fields || []).slice(0, 3).map((field, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "185px 1fr",
                      alignItems: "center",
                      gap: 14,
                    }}
                  >
                    <span style={{ fontSize: isPortrait ? 18 : 14, fontWeight: 700, color: theme.deepNavy }}>
                      {field.label}
                    </span>
                    <div
                      style={{
                        background: theme.white,
                        border: idx === 0 ? `2px solid ${theme.tealAccent}` : "1.5px solid #CBD5E1",
                        borderRadius: 10,
                        padding: isPortrait ? "12px 16px" : "7px 12px",
                        fontSize: isPortrait ? 19 : 14,
                        fontWeight: 600,
                        color: theme.deepNavy,
                      }}
                    >
                      {field.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Save / Cancel Action Row */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 12,
                  marginTop: isPortrait ? 20 : 12,
                }}
              >
                <span
                  style={{
                    padding: isPortrait ? "9px 20px" : "5px 14px",
                    borderRadius: 8,
                    border: "1px solid #CBD5E1",
                    background: theme.white,
                    color: theme.deepNavy,
                    fontSize: isPortrait ? 17 : 13,
                    fontWeight: 600,
                  }}
                >
                  Cancel
                </span>
                <span
                  style={{
                    padding: isPortrait ? "9px 24px" : "5px 18px",
                    borderRadius: 8,
                    background: theme.actionBlue,
                    color: theme.white,
                    fontSize: isPortrait ? 17 : 13,
                    fontWeight: 800,
                    boxShadow: `0 0 0 3px ${theme.tealAccent}`,
                  }}
                >
                  Save
                </span>
              </div>
            </div>
          </div>

          {/* LAYER 4: CALLOUT 1 — Pop Animation (0.3s) with 10% Accent Circle */}
          {field1 && (
            <div
              style={{
                position: "absolute",
                left: -20,
                top: "44%",
                transform: `scale(${callout1Pop})`,
                background: theme.white,
                borderRadius: 999,
                padding: "8px 22px 8px 8px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                boxShadow: "0 14px 30px rgba(3, 45, 96, 0.2)",
                border: `2.5px solid ${theme.tealAccent}`,
                zIndex: 40,
              }}
            >
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 999,
                  background: theme.tealAccent,
                  color: theme.deepNavy,
                  fontWeight: 900,
                  fontSize: 20,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                1
              </span>
              <span style={{ fontWeight: 800, fontSize: isPortrait ? 20 : 15, color: theme.deepNavy }}>
                {field1.callout_text || "Add Details"}
              </span>
            </div>
          )}

          {/* LAYER 4: CALLOUT 2 — Pop Animation (0.3s) with 10% Accent Circle */}
          {field2 && (
            <div
              style={{
                position: "absolute",
                right: -20,
                bottom: 30,
                transform: `scale(${callout2Pop})`,
                background: theme.white,
                borderRadius: 999,
                padding: "8px 22px 8px 8px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                boxShadow: "0 14px 30px rgba(3, 45, 96, 0.2)",
                border: `2.5px solid ${theme.tealAccent}`,
                zIndex: 40,
              }}
            >
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 999,
                  background: theme.tealAccent,
                  color: theme.deepNavy,
                  fontWeight: 900,
                  fontSize: 20,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                2
              </span>
              <span style={{ fontWeight: 800, fontSize: isPortrait ? 20 : 15, color: theme.deepNavy }}>
                {field2.callout_text || "Click Save"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          ZONE 4: EXPLANATION / KEY TAKEAWAY (10% Height = 192px)
         ===================================================================== */}
      <div
        style={{
          height: "10%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 10,
        }}
      >
        <div
          style={{
            background: theme.deepNavy,
            color: theme.white,
            borderRadius: 22,
            padding: isPortrait ? "20px 28px" : "12px 22px",
            display: "flex",
            alignItems: "center",
            gap: 18,
            boxShadow: "0 14px 32px rgba(3, 45, 96, 0.28)",
          }}
        >
          <span style={{ fontSize: isPortrait ? 36 : 24 }}>💡</span>
          <span style={{ fontSize: isPortrait ? 27 : 19, fontWeight: 800 }}>
            {beat.takeaway}
          </span>
        </div>
      </div>

      {/* =====================================================================
          ZONE 5: PROGRESS INDICATOR (10% Height = 192px) — 1.0s Fill Animation
         ===================================================================== */}
      <div
        style={{
          height: "10%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 10,
        }}
      >
        {/* 3-Node Stepper + Animated Accent Fill Bar */}
        <div
          style={{
            width: "84%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            position: "relative",
          }}
        >
          {/* Track Background */}
          <div
            style={{
              position: "absolute",
              left: "10%",
              right: "10%",
              top: 15,
              height: 6,
              borderRadius: 999,
              background: "rgba(255,255,255,0.65)",
            }}
          />
          {/* Animated Accent Fill */}
          <div
            style={{
              position: "absolute",
              left: "10%",
              width: `${80 * currentFillFraction}%`,
              top: 15,
              height: 6,
              borderRadius: 999,
              background: theme.tealAccent,
            }}
          />

          {stepperLabels.map((label, idx) => {
            const active = idx === (beat.stepper_index % 3);
            const completed = idx < (beat.stepper_index % 3);
            return (
              <div
                key={idx}
                style={{
                  zIndex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    background: active || completed ? theme.tealAccent : theme.white,
                    border: `4px solid ${active ? theme.deepNavy : theme.white}`,
                    boxShadow: active ? `0 0 0 4px rgba(255, 255, 255, 0.45)` : "none",
                  }}
                />
                <span
                  style={{
                    fontSize: isPortrait ? 20 : 14,
                    fontWeight: active ? 900 : 700,
                    color: theme.deepNavy,
                  }}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Synchronized Word-by-Word Karaoke Captions */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 6,
          }}
        >
          {(beat.words || []).map((w, idx) => {
            const isSpoken = frame >= w.startFrame && frame <= w.endFrame + 8;
            return (
              <span
                key={idx}
                style={{
                  fontSize: isPortrait ? 21 : 15,
                  fontWeight: isSpoken ? 900 : 700,
                  color: theme.deepNavy,
                  background: isSpoken ? theme.tealAccent : "rgba(255,255,255,0.72)",
                  padding: "2px 8px",
                  borderRadius: 6,
                }}
              >
                {w.word}
              </span>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          ZONE 6: CTA FOOTER (10% Height = 192px) — 0.5s Bounce-In Animation
         ===================================================================== */}
      <div
        style={{
          height: "10%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          transform: `scale(${0.85 + 0.15 * ctaBounce})`,
          opacity: ctaBounce,
        }}
      >
        <div
          style={{
            background: "rgba(3, 45, 96, 0.88)",
            color: theme.white,
            padding: isPortrait ? "10px 28px" : "6px 20px",
            borderRadius: 999,
            fontSize: isPortrait ? 20 : 14,
            fontWeight: 800,
            border: `1.5px solid ${theme.tealAccent}`,
          }}
        >
          {plan.footer_cta || "Follow for more tech tutorials"}
        </div>
        <div
          style={{
            fontSize: isPortrait ? 13 : 10,
            fontWeight: 700,
            letterSpacing: "0.24em",
            color: theme.white,
            marginTop: 6,
            opacity: 0.9,
          }}
        >
          INDEPENDENT LEARNING SERIES
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CloudWalkthroughComposition: React.FC<{ plan: VideoPlan }> = ({ plan }) => {
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;
  const beats = plan.beats || [];
  const theme = resolveTheme(plan.platform_slug);
  let runningStart = 0;

  return (
    <AbsoluteFill>
      {/* Layer 1 & Layer 2 */}
      <BackgroundAndCloudsLayer isPortrait={isPortrait} theme={theme} />

      {/* Layers 3, 4, 5 sequenced per beat */}
      {beats.map((beat, idx) => {
        const from = runningStart;
        const duration = beat.durationInFrames || 180;
        runningStart += duration;
        return (
          <Sequence key={beat.id || idx} from={from} durationInFrames={duration}>
            {beat.audioFile && <Audio src={staticFile(beat.audioFile)} />}
            <BeatScene
              beat={beat}
              beatIndex={idx}
              totalBeats={beats.length}
              plan={plan}
              isPortrait={isPortrait}
              theme={theme}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};