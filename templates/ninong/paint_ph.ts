// Hand-painted Canvas2D textures for the Pinoy barangay world (references/NINONG_STYLE_BIBLE.md sections 1 and 4):
// flat colours with a soft painted gradient, grunge (water stains at the foot of walls, chipped paint), seams painted
// in as darker tints, never photographic. All textures are cached by key. Colours are on-screen targets.
import * as THREE from "three";

export const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cache = new Map<string, THREE.CanvasTexture>();

export function ctex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, repeat = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const g = cv.getContext("2d")!;
  let seed = 0; for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  draw(g, rng(seed));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
}

/** a texture repeated x by y times (clones share the image) */
export const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };

const shade = (hex: string, k: number) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

function grunge(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, col = "rgba(60,40,20,", n = 30, maxA = 0.08) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = (0.03 + r() * 0.12) * w;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col + (maxA * r()).toFixed(3) + ")"); gr.addColorStop(1, col + "0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

/** painted hollow-block (CHB) wall, one texture = 2 m wide x 2 m high (blocks 0.4 x 0.2 m) */
export const hollowBlock = (color: string, stains = true) => ctex("chb" + color + stains, 512, 512, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, mix(color, "#ffffff", 0.06)); grad.addColorStop(1, shade(color, 0.94));
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = shade(color, 0.86); g.lineWidth = 2;
  for (let row = 0; row < 10; row++) {
    const y = row * 51.2; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
    for (let c = 0; c < 6; c++) { const x = c * 102.4 + (row % 2 ? 51.2 : 0); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 51.2); g.stroke(); }
  }
  grunge(g, r, 512, 512, "rgba(255,255,255,", 12, 0.07);
  if (stains) { // water stains rising from the foot of the wall
    for (let i = 0; i < 9; i++) { const x = r() * 512, w = 30 + r() * 80, hh = 40 + r() * 90; const gr = g.createLinearGradient(0, 512, 0, 512 - hh); gr.addColorStop(0, "rgba(70,60,40,0.18)"); gr.addColorStop(1, "rgba(70,60,40,0)"); g.fillStyle = gr; g.fillRect(x, 512 - hh, w, hh); }
  }
});

/** smooth painted plaster with a soft gradient and chipped paint */
export const plaster = (color: string) => ctex("plaster" + color, 512, 512, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, mix(color, "#ffffff", 0.08)); grad.addColorStop(1, shade(color, 0.93));
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  grunge(g, r, 512, 512, "rgba(80,60,40,", 14, 0.06);
  g.fillStyle = mix(color, "#f4ead8", 0.6);
  for (let i = 0; i < 6; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.ellipse(x, y, 6 + r() * 10, 3 + r() * 6, r() * 3, 0, 7); g.fill(); }
});

/** sandy barangay ground with cracks and pale concrete stepping slabs (one texture = 4 x 4 m) */
export const dirt = (base = "#f3cc74", slabs = true) => ctex("dirt" + base + slabs, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  grunge(g, r, 1024, 1024, "rgba(170,120,50,", 40, 0.12);
  grunge(g, r, 1024, 1024, "rgba(255,240,200,", 20, 0.12);
  g.strokeStyle = shade(base, 0.72); g.lineWidth = 2;
  for (let i = 0; i < 10; i++) { let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  if (slabs) for (let i = 0; i < 4; i++) {
    const x = 120 + (i % 2) * 520 + r() * 60, y = 80 + Math.floor(i / 2) * 520 + r() * 60;
    g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.3);
    g.fillStyle = "#f3e6c8"; g.fillRect(0, 0, 230, 170); g.strokeStyle = "#cdb88f"; g.lineWidth = 4; g.strokeRect(0, 0, 230, 170);
    g.strokeStyle = "#d8c6a0"; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 30); g.lineTo(110, 90); g.lineTo(150, 80); g.stroke();
    g.restore();
  }
});

/** concrete road / floor with expansion joints */
export const concrete = (base = "#e4dccb") => ctex("concrete" + base, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  grunge(g, r, 1024, 1024, "rgba(90,80,70,", 30, 0.08);
  g.strokeStyle = shade(base, 0.8); g.lineWidth = 3;
  for (const p of [0, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(1024, p); g.stroke(); }
  g.lineWidth = 2; for (let i = 0; i < 6; i++) { let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
});

/** glazed tiles: cream with leaf / star accents like a Pinoy counter or floor (one texture = 4 x 4 tiles) */
export const tiles = (base = "#fee2b3", grout = "#9ad39a", accent = "#29a35a", motif: "leaf" | "star" | "none" = "leaf") => ctex(`tiles${base}${grout}${accent}${motif}`, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) { const x = (i % 4) * 128, y = Math.floor(i / 4) * 128; const gr = g.createLinearGradient(x, y, x + 128, y + 128); gr.addColorStop(0, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(0,0,0,0.04)"); g.fillStyle = gr; g.fillRect(x, y, 128, 128); }
  g.strokeStyle = grout; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  if (motif === "none") return;
  g.fillStyle = accent;
  for (let i = 0; i < 16; i++) {
    if (r() < 0.45) continue;
    const x = (i % 4) * 128 + 64, y = Math.floor(i / 4) * 128 + 64;
    g.save(); g.translate(x, y); g.rotate(r() * 6);
    if (motif === "leaf") { g.beginPath(); g.ellipse(0, 0, 14, 34, 0, 0, 7); g.fill(); }
    else { g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 10 : 24, a = (k / 10) * Math.PI * 2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = "#f2c23a"; g.fill(); g.fillStyle = accent; }
    g.restore();
  }
});

/** corrugated GI roof sheet painted a colour (ridges along v) */
export const corrugated = (color: string) => ctex("corr" + color, 256, 256, (g, r) => {
  for (let x = 0; x < 256; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, shade(color, 0.82)); gr.addColorStop(0.5, mix(color, "#ffffff", 0.12)); gr.addColorStop(1, shade(color, 0.82)); g.fillStyle = gr; g.fillRect(x, 0, 16, 256); }
  grunge(g, r, 256, 256, "rgba(90,50,30,", 8, 0.12);
});

/** wood planks / boards */
export const wood = (color = "#9b6a3c", vertical = false) => ctex("wood" + color + vertical, 512, 512, (g, r) => {
  g.fillStyle = color; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    const p = i * 64;
    g.fillStyle = i % 2 ? shade(color, 1.05) : shade(color, 0.96);
    if (vertical) g.fillRect(p, 0, 64, 512); else g.fillRect(0, p, 512, 64);
    g.strokeStyle = shade(color, 0.7); g.lineWidth = 3;
    g.beginPath(); if (vertical) { g.moveTo(p, 0); g.lineTo(p, 512); } else { g.moveTo(0, p); g.lineTo(512, p); } g.stroke();
    g.strokeStyle = shade(color, 0.86); g.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) { g.beginPath(); const o = p + 10 + r() * 44; if (vertical) { g.moveTo(o, 0); g.bezierCurveTo(o + 6, 170, o - 6, 340, o, 512); } else { g.moveTo(0, o); g.bezierCurveTo(170, o + 6, 340, o - 6, 512, o); } g.stroke(); }
  }
});

/** a house front: plaster wall + windows with diamond-lattice grills + a door (wm x hm metres) */
export const facadePH = (key: string, wm: number, hm: number, o: { wall: string; trim: string; door: string; windows: number; storeys: number; grill?: string; sign?: string }) =>
  ctex("facade" + key, Math.round(wm * 128), Math.round(hm * 128), (g, r) => {
    const W = Math.round(wm * 128), H = Math.round(hm * 128), px = 128;
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, mix(o.wall, "#ffffff", 0.07)); grad.addColorStop(1, shade(o.wall, 0.92));
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    grunge(g, r, W, H, "rgba(80,60,40,", 10, 0.06);
    g.fillStyle = o.trim; g.fillRect(0, H - 0.35 * px, W, 0.35 * px);             // plinth
    const storeyH = H / o.storeys;
    for (let s = 0; s < o.storeys; s++) {
      const y0 = H - (s + 1) * storeyH;
      const doorX = s === 0 ? W * (0.18 + r() * 0.1) : -1;
      if (s === 0) { // door with frame
        g.fillStyle = o.trim; g.fillRect(doorX - 8, H - 2.25 * px, 0.95 * px + 16, 2.25 * px);
        g.fillStyle = o.door; g.fillRect(doorX, H - 2.15 * px, 0.95 * px, 2.15 * px);
        g.strokeStyle = shade(o.door, 0.7); g.lineWidth = 3; g.strokeRect(doorX + 14, H - 2.0 * px, 0.95 * px - 28, 0.8 * px); g.strokeRect(doorX + 14, H - 1.1 * px, 0.95 * px - 28, 0.8 * px);
        g.fillStyle = "#e0b23a"; g.beginPath(); g.arc(doorX + 0.8 * px, H - 1.1 * px, 5, 0, 7); g.fill();
      }
      const n = Math.max(1, o.windows - (s === 0 ? 1 : 0));
      for (let i = 0; i < n; i++) {
        const ww = 1.1 * px, wh = 1.0 * px;
        const x = s === 0 ? W * 0.45 + i * (ww + 0.4 * px) : W * 0.12 + i * (ww + 0.5 * px);
        if (x + ww > W - 10) break;
        const y = y0 + storeyH * 0.3;
        g.fillStyle = o.trim; g.fillRect(x - 8, y - 8, ww + 16, wh + 16);
        g.fillStyle = "#2f5f78"; g.fillRect(x, y, ww, wh);                          // dark glass / louvres
        g.fillStyle = "rgba(255,255,255,0.25)"; for (let k = 0; k < 6; k++) g.fillRect(x, y + k * (wh / 6), ww, 4);
        g.strokeStyle = o.grill ?? "#2a2420"; g.lineWidth = 4;                     // diamond-lattice grill
        g.save(); g.beginPath(); g.rect(x, y, ww, wh); g.clip();
        for (let d = -wh; d < ww + wh; d += 28) { g.beginPath(); g.moveTo(x + d, y); g.lineTo(x + d + wh, y + wh); g.stroke(); g.beginPath(); g.moveTo(x + d, y + wh); g.lineTo(x + d + wh, y); g.stroke(); }
        g.restore(); g.strokeRect(x, y, ww, wh);
        g.fillStyle = shade(o.trim, 0.85); g.fillRect(x - 12, y + wh + 6, ww + 24, 10);   // sill
      }
    }
    if (o.sign) { // painted store sign
      g.fillStyle = "#fff6df"; g.fillRect(W * 0.1, 0.15 * px, W * 0.8, 0.55 * px); g.strokeStyle = "#2a2420"; g.lineWidth = 4; g.strokeRect(W * 0.1, 0.15 * px, W * 0.8, 0.55 * px);
      g.fillStyle = "#d8382e"; g.font = `bold ${Math.round(0.4 * px)}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.sign, W / 2, 0.43 * px);
    }
  }, false);

/** a hand-lettered sign (own text only, never a real brand) */
export const signTex = (text: string, bg = "#fff6df", fg = "#d8382e", wpx = 512, hpx = 160) => ctex(`sign${text}${bg}${fg}${wpx}`, wpx, hpx, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, wpx, hpx); g.strokeStyle = "#2a2420"; g.lineWidth = 8; g.strokeRect(4, 4, wpx - 8, hpx - 8);
  g.fillStyle = fg; let fs = Math.round(hpx * 0.55); g.font = `bold ${fs}px Arial`;
  while (g.measureText(text).width > wpx * 0.88 && fs > 10) { fs -= 2; g.font = `bold ${fs}px Arial`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, wpx / 2, hpx / 2 + 4);
}, false);

/** basketball court floor with lines (one texture = the whole half court, 15 x 14 m) */
export const courtFloor = (base = "#3e8f6a", key = "#2f6fae") => ctex("court" + base + key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  grunge(g, r, 1024, 1024, "rgba(0,0,0,", 25, 0.07);
  g.fillStyle = key; g.fillRect(512 - 84, 0, 168, 400);
  g.strokeStyle = "#ffffff"; g.lineWidth = 7;
  g.strokeRect(10, 10, 1004, 1004);
  g.strokeRect(512 - 84, 0, 168, 400);
  g.beginPath(); g.arc(512, 400, 84, 0, Math.PI); g.stroke();
  g.beginPath(); g.arc(512, 60, 460, 0.06, Math.PI - 0.06); g.stroke();
  g.beginPath(); g.arc(512, 1014, 120, Math.PI, 0); g.stroke();
}, false);

/** fabric / tablecloth / tarp */
export const cloth = (base: string, accent: string, kind: "stripes" | "check" | "leaves" | "plain" = "plain") => ctex(`cloth${base}${accent}${kind}`, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = accent;
  if (kind === "stripes") for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 28, 256);
  if (kind === "check") { g.globalAlpha = 0.5; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 256); for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 32); g.globalAlpha = 1; }
  if (kind === "leaves") for (let i = 0; i < 10; i++) { g.save(); g.translate(r() * 256, r() * 256); g.rotate(r() * 6); g.beginPath(); g.ellipse(0, 0, 7, 18, 0, 0, 7); g.fill(); g.restore(); }
});

/** sky gradient for the dome: canvas top = zenith */
export const skyTex = (stops: string[]) => ctex("sky" + stops.join(), 8, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  g.fillStyle = gr; g.fillRect(0, 0, 8, 512);
}, false);
