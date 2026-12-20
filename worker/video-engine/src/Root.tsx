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

  const width = plan.width || (isPortrait ? 1080 : isSquare ? 1080 : isFourFive ? 1080 : 1920);
  const height = plan.height || (isPortrait ? 1920 : isSquare ? 1080 : isFourFive ? 1350 : 1080);
  const fps = plan.fps === 60 ? 60 : 30;

  const list = plan.scenes || plan.beats || [];
  const totalFrames = Math.max(
    fps * 3,
    list.reduce((acc, s) => acc + (s.durationInFrames || fps * 3), 0)
  );

  return (
    <Composition
      id="ExplainerVideo"
      component={CloudWalkthroughComposition}
      durationInFrames={totalFrames}
      fps={fps}
      width={width}
      height={height}
      defaultProps={{ plan }}
      calculateMetadata={({props})=>{const p=(props.plan||plan) as VideoPlan;const sizes:Record<string,[number,number]>={"9:16":[1080,1920],"16:9":[1920,1080],"1:1":[1080,1080],"4:5":[1080,1350]};const [w,h]=sizes[p.aspect_ratio||"9:16"]||sizes["9:16"];const f=p.fps===60?60:30; return {width:p.width||w,height:p.height||h,fps:f,durationInFrames:Math.max(1,(p.scenes||p.beats||[]).reduce((a,s)=>a+(s.durationInFrames||f*3),0))};}}
    />
  );
};