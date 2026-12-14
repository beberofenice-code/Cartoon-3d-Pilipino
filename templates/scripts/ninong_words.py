# Word timings for a Ninong short: every spoken word with its time, shot, line and speaker (words.json).
# The pipeline (templates/ninong/Ninong.tsx) times everything from this file: shots, talking mouths, camera moves,
# captions.
#
#   python scripts/ninong_words.py story.json -o words.json                 # draft timings (no voice yet): ~3.4 words/s
#   python scripts/ninong_words.py story.json --stt stt.json -o words.json  # real timings from a speech-to-text of voice.wav
#
# stt.json: any word-level STT output as a list of {word|w|text, start|s, end|e} (e.g. whisper --word_timestamps,
# flattened). The script's own spelling is kept (captions read correctly); only the times come from the STT. Words
# the STT missed get times interpolated from their neighbours. Prints a report of unmatched words.
import argparse, json, re, sys
from difflib import SequenceMatcher

def toks(text):
    return [t for t in re.split(r"\s+", text.strip()) if t]

def norm(t):
    return re.sub(r"[^\w']", "", t.lower().replace("-", ""))

def script_words(story):
    out = []
    for si, shot in enumerate(story["shots"]):
        for li, line in enumerate(shot["lines"]):
            for w in toks(line["text"]):
                out.append({"w": w, "shot": si, "line": li, "who": line.get("who", "narrator")})
    return out

def draft_times(words, rate_narr=3.4, rate_char=3.1):
    t, prev = 0.35, None
    for w in words:
        if prev is not None:
            if w["shot"] != prev["shot"]: t += 0.55
            elif w["line"] != prev["line"]: t += 0.3
            elif re.search(r"[,;:]$", prev["w"]): t += 0.18
            elif re.search(r"[.!?…]$", prev["w"]): t += 0.3
        n = max(1, len(norm(w["w"])))
        dur = (1.0 / (rate_narr if w["who"] == "narrator" else rate_char)) * (0.55 + 0.09 * min(n, 10))
        w["s"], w["e"] = round(t, 3), round(t + dur * 0.92, 3)
        t += dur
        prev = w
    return words

def stt_times(words, stt):
    def g(d, *ks):
        for k in ks:
            if k in d: return d[k]
    st = [{"w": str(g(d, "word", "w", "text")).strip(), "s": float(g(d, "start", "s")), "e": float(g(d, "end", "e"))} for d in stt]
    a = [norm(w["w"]) for w in words]; b = [norm(w["w"]) for w in st]
    sm = SequenceMatcher(a=a, b=b, autojunk=False)
    hit = 0
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            words[blk.a + k]["s"], words[blk.a + k]["e"] = st[blk.b + k]["s"], st[blk.b + k]["e"]; hit += 1
    # interpolate the gaps
    known = [i for i, w in enumerate(words) if "s" in w]
    if not known: sys.exit("no word of the script matched the STT")
    for i, w in enumerate(words):
        if "s" in w: continue
        lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
        if lo is None: w["s"] = max(0.0, words[hi]["s"] - 0.3 * (hi - i)); w["e"] = w["s"] + 0.25
        elif hi is None: w["s"] = words[lo]["e"] + 0.3 * (i - lo - 1) + 0.05; w["e"] = w["s"] + 0.25
        else:
            t0, t1 = words[lo]["e"], words[hi]["s"]; k = (i - lo) / (hi - lo)
            w["s"] = t0 + (t1 - t0) * (k - 0.5 / (hi - lo)); w["e"] = t0 + (t1 - t0) * (k + 0.4 / (hi - lo))
    print(f"matched {hit}/{len(words)} script words to the STT ({len(st)} STT words)", file=sys.stderr)
    return words

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("story"); ap.add_argument("--stt"); ap.add_argument("-o", "--out", default="words.json")
    a = ap.parse_args()
    story = json.load(open(a.story, encoding="utf-8"))
    ws = script_words(story)
    ws = stt_times(ws, json.load(open(a.stt, encoding="utf-8"))) if a.stt else draft_times(ws)
    for w in ws: w["s"], w["e"] = round(w["s"], 3), round(w["e"], 3)
    json.dump(ws, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"{a.out}: {len(ws)} words, {ws[-1]['e']:.1f} s, {len(story['shots'])} shots", file=sys.stderr)
