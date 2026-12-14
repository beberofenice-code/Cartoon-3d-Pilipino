// One-word captions matching the Ninong references (references/NINONG_STYLE_BIBLE.md section 6, measured on
// references/ninong/img/*.jpg). Drop <Captions words={WORDS} /> as the LAST child of the composition root in
// Bridge.tsx (after the ThreeCanvas layers and the flash), so it sits on top and never gets blurred or graded.
//
// Measured look (all values at the 1080x1920 composition size; --scale handles 1440x2560):
//   - font: heavy grotesque sans = Inter Black (900) stretched to 110 % width (matched on 'Labing-apat': same
//     width, height and baseline as references/ninong/img/env1.jpg within 2 px), white #ffffff, normal case as spoken, punctuation kept
//     ("ni Jojo.", "Christmas!", "QR code.")
//   - outline: solid black, ~4 px outside the glyph; a hard black drop shadow offset +3/+4 px down-right, no blur
//   - size: cap height 2.4 % of the frame height (46 px at 1920) -> font-size 64 px
//   - position: horizontally centred, BASELINE at 71.5 % of the height (y = 1373), the same for every word
//   - timing: hard swap on each word (no pop, fade or bounce). Short particles (ni, si, ang, na, sa, ng, po, oo...)
//     share the card with the next word: at most 2 words per card.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
// npm i @remotion/google-fonts   (Inter Black is the closest free match; Arial Black is the fallback)
import { loadFont } from "@remotion/google-fonts/Inter";

const { fontFamily } = loadFont("normal", { weights: ["800", "900"], subsets: ["latin"] });

/** words.json entry: the word text + start/end seconds (same file mix.py reads: keys s/e). */
export type Word = { w?: string; word?: string; text?: string; s: number; e: number };

export const CAPTION_STYLE = {
  fontSize: 64,          // px at 1920 high
  weight: 900,
  stretch: 1.1,          // horizontal scale of the glyphs (the reference face is wider than Inter)
  baselineY: 0.715,      // fraction of the frame height
  outline: 4,            // px outside the glyph
  shadow: [3, 4] as [number, number], // hard drop shadow offset (px)
  maxWidth: 0.9,         // fraction of the frame width; longer cards shrink to fit
  particleMax: 3,        // words of <= this many letters join the next word
  joinGap: 0.25,         // ...if the next word starts within this many seconds
  holdGap: 0.8,          // a card stays up through silences shorter than this (s), else it clears
};

type Card = { text: string; s: number; e: number };

const clean = (x: Word) => (x.w ?? x.word ?? x.text ?? "").trim();
const letters = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, "").length;
const endsSentence = (t: string) => /[.!?…]$/.test(t);

/** Groups words into caption cards the way the references do (max 2 words, particles join the next word). */
export function buildCards(words: Word[], st = CAPTION_STYLE): Card[] {
  const cards: Card[] = [];
  for (let i = 0; i < words.length; i++) {
    const t = clean(words[i]);
    if (!t) continue;
    const next = words[i + 1];
    const join = next && letters(t) <= st.particleMax && !endsSentence(t) && next.s - words[i].e <= st.joinGap && clean(next);
    if (join) { cards.push({ text: `${t} ${clean(next!)}`, s: words[i].s, e: next!.e }); i++; }
    else cards.push({ text: t, s: words[i].s, e: words[i].e });
  }
  // hard swaps: each card holds until the next one starts, unless the silence is long
  for (let k = 0; k < cards.length; k++) {
    const nx = cards[k + 1];
    cards[k].e = nx && nx.s - cards[k].e < st.holdGap ? nx.s : cards[k].e + 0.15;
  }
  return cards;
}

export const Captions: React.FC<{ words: Word[]; offsetSec?: number; style?: Partial<typeof CAPTION_STYLE> }> = ({ words, offsetSec = 0, style }) => {
  const st = { ...CAPTION_STYLE, ...style };
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const cards = React.useMemo(() => buildCards(words, st), [words]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = f / fps + offsetSec;
  const card = cards.find((c) => t >= c.s && t < c.e);
  if (!card) return null;

  const k = height / 1920;
  const fs = st.fontSize * k;
  // shrink very long cards so they stay inside maxWidth (rough width: 0.62 em per character for Inter Black)
  const est = card.text.length * 0.62 * fs * st.stretch;
  const size = Math.min(fs, (st.maxWidth * width) / Math.max(est / fs, 1));
  const o = st.outline * k, [sx, sy] = st.shadow.map((v) => v * k);
  const common: React.CSSProperties = {
    position: "absolute", left: 0, right: 0, textAlign: "center", whiteSpace: "nowrap",
    fontFamily: `${fontFamily}, "Arial Black", Arial, Helvetica, sans-serif`, fontWeight: st.weight,
    fontSize: size, lineHeight: 1, letterSpacing: 0,
    // baseline on baselineY (verified in Chromium: white glyph rows 1324-1385 vs reference 1326-1384 at 1920)
    top: st.baselineY * height - 0.85 * size,
  };
  const wide: React.CSSProperties = { display: "inline-block", transform: `scaleX(${st.stretch})` };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* shadow + outline layer (stroke is centred on the glyph edge, so 2x width = outline outside) */}
      <div style={{ ...common, color: "#000", WebkitTextStroke: `${2 * o}px #000`, transform: `translate(${sx}px, ${sy}px)` }}><span style={wide}>{card.text}</span></div>
      <div style={{ ...common, color: "#000", WebkitTextStroke: `${2 * o}px #000` }}><span style={wide}>{card.text}</span></div>
      <div style={{ ...common, color: "#ffffff" }}><span style={wide}>{card.text}</span></div>
    </AbsoluteFill>
  );
};
