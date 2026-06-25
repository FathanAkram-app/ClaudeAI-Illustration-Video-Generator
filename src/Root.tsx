import { Composition } from "remotion";
import { GeneratedVideo, videoConfig } from "./GeneratedVideo";

/**
 * The Remotion root. It registers a single composition, "GeneratedVideo",
 * whose component and configuration come from src/GeneratedVideo.tsx.
 *
 * The generator (generate.mjs) overwrites src/GeneratedVideo.tsx on each run,
 * so you never need to touch this file.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="GeneratedVideo"
      component={GeneratedVideo}
      durationInFrames={videoConfig.durationInFrames}
      fps={videoConfig.fps}
      width={videoConfig.width}
      height={videoConfig.height}
    />
  );
};
