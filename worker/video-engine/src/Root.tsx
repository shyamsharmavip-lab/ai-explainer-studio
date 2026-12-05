import React from "react";
import { Composition } from "remotion";
import manifest from "./manifest.json";
import { CloudWalkthroughComposition, VideoPlan } from "./CloudWalkthroughTemplate";

const plan = manifest as unknown as VideoPlan;

export const RemotionRoot: React.FC = () => {
  const isPortrait = plan.aspect_ratio === "9:16";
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
      width={isPortrait ? 1080 : 1920}
      height={isPortrait ? 1920 : 1080}
      defaultProps={{ plan }}
    />
  );
};