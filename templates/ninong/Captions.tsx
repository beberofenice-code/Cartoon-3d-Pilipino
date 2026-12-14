// One-word captions matching the Ninong references (references/NINONG_STYLE_BIBLE.md section 6, measured on
// references/ninong/img/*.jpg). Drop <Captions words={WORDS} /> as the LAST child of the composition root so it sits
// on top and never gets blurred or graded.
//
// Measured look (all values at 1080x1920; --scale handles 1440x2560):
//   - font: heavy grotesque sans = Inter Black (900) stretched to 110 % width, pure white #ffffff, normal case as
//     spoken, punctuation kept ("ni Jojo.", "Christmas!", "QR code.", "Labing-apat").
//   - outline: solid black ~5 px outside the glyph rendered via SVG strokeLinejoin="round" + paintOrder="stroke fill"
//     (zero miter spikes!), plus a hard unblurred black drop shadow offset +3.5/+4.5 px down-right.
//   - size: cap height 2.4 % of the frame height (46 px at 1920) -> font-size 64 px
//   - position: horizontally centred, BASELINE at 71.5 % of the height (y = 1373 at 1920), identical for every word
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
  outline: 5,            // px outside the glyph (smooth rounded stroke-linejoin)
  shadow: [3.5, 4.5] as [number, number], // hard unblurred black drop shadow offset (px)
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
  const est = card.text.length * 0.62 * fs * st.stretch;
  const size = Math.min(fs, (st.maxWidth * width) / Math.max(est / fs, 1));
  const strokeW = 2 * st.outline * k;      // SVG stroke is centred on edge, so 2x = outline px outside glyph
  const [sx, sy] = st.shadow.map((v) => v * k);
  const cx = width / 2;
  const by = st.baselineY * height;
  const ff = `${fontFamily}, "Arial Black", Arial, Helvetica, sans-serif`;
  const textProps: React.SVGProps<SVGTextElement> = {
    x: 0, y: 0, textAnchor: "middle", dominantBaseline: "alphabetic",
    fontFamily: ff, fontWeight: st.weight, fontSize: size,
    strokeLinejoin: "round", strokeLinecap: "round",
  };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* Hard unblurred drop shadow layer */}
        <g transform={`translate(${cx + sx}, ${by + sy}) scale(${st.stretch}, 1)`}>
          <text {...textProps} fill="#000000" stroke="#000000" strokeWidth={strokeW} paintOrder="stroke fill">{card.text}</text>
        </g>
        {/* Crisp rounded black outline + pure white fill */}
        <g transform={`translate(${cx}, ${by}) scale(${st.stretch}, 1)`}>
          <text {...textProps} fill="#ffffff" stroke="#000000" strokeWidth={strokeW} paintOrder="stroke fill">{card.text}</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
