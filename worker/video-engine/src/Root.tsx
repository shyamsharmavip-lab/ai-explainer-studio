import React from "react";
import { Composition } from "remotion";
import manifest from "./manifest.json";
import { CloudWalkthroughComposition, VideoPlan } from "./CloudWalkthroughTemplate";

const plan = manifest as unknown as VideoPlan;

export const RemotionRoot: React.FC = () => {
  const ratio = (plan.aspect_ratio || "9:16").trim();
  const isPortrait = ratio === "9:16";
  const isSquare = ratio === "1:1";
  const isFourFive = ratio === "4:5";

  const width = isPortrait ? 1080 : isSquare ? 1080 : isFourFive ? 1080 : 1920;
  const height = isPortrait ? 1920 : isSquare ? 1080 : isFourFive ? 1350 : 1080;

  const totalFrames = Math.max(
    180,
    (plan.beats || []).reduce((acc, b) => acc + (b.durationInFrames || 180), 0)
  );

  return (
    <Composition
      id="ExplainerVideo"
      component={CloudWalkthroughComposition}
      durationInFrames={totalFrames}
      fps={60}
      width={width}
      height={height}
      defaultProps={{ plan }}
    />
  );
};