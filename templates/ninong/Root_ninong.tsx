// Example src/Root.tsx entry for a Ninong short (merge into your Root next to the other compositions).
// Layout in the Remotion project: src/videos/<name>/ holds every templates/ninong/*.ts(x) file plus
// templates/bridge/ink.ts and templates/bridge/lights.ts, and the video's story.json + words.json.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Ninong, ninongFrames } from "./Ninong";
import type { Story, StoryWord } from "./director";
import story from "./example/story.json";
import words from "./example/words.json";

const S = story as unknown as Story, Wd = words as unknown as StoryWord[];

export const RemotionRoot: React.FC = () => (
  <Composition id="NinongShort" component={Ninong} durationInFrames={ninongFrames(S, Wd)} fps={30} width={1080} height={1920}
    defaultProps={{ story: S, words: Wd }} />
);
registerRoot(RemotionRoot);
