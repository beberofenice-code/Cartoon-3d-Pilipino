// Remotion composition for a Ninong short: story.json + words.json in, finished picture + captions (+ voice) out.
// Register it in src/Root.tsx (see Root_ninong.tsx). Everything is driven by the two JSON files; to make a new
// video, write a new story.json (from the script) and make words.json with scripts/ninong_words.py.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { NinongEngine } from "./engine";
import { Captions } from "./Captions";
import { timeline, type Story, type StoryWord } from "./director";

export type NinongProps = { story: Story; words: StoryWord[] };

/** frames needed for a story (use in calculateMetadata / durationInFrames) */
export const ninongFrames = (story: Story, words: StoryWord[], fps = 30) => timeline(story, words, fps).total;

export const Ninong: React.FC<NinongProps> = ({ story, words }) => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const host = useRef<HTMLDivElement>(null);
  const engine = useMemo(() => new NinongEngine(story, words, width, height, fps), [story, words, width, height, fps]);
  useLayoutEffect(() => {
    const el = host.current!;
    if (!el.contains(engine.A.canvas)) el.append(engine.A.canvas, engine.B.canvas);
    engine.render(f);
  }, [engine, f]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      {story.voice ? <Audio src={staticFile(story.voice)} /> : null}
      <Captions words={words} />
    </AbsoluteFill>
  );
};
