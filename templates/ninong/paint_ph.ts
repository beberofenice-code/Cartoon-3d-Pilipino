// Hand-painted Canvas2D textures for the Pinoy cartoon world (references/NINONG_STYLE_BIBLE.md sections 1 and 4):
// bright, airy, pastel-saturated surfaces with gentle painted warmth gradients, subtle hand-drawn seams/speckles/cracks,
// crisp white architectural trim, sky-blue window glass, two-tone wall dados, pale concrete stepping slabs, and
// biome-specific textures (sea water, rice paddies, sawali bamboo, adobe stone, chalkboard, jeepney art, fiesta cloth).
// All textures are cached by key. Colours are calibrated to the measured luminance/saturation of references/ninong/img/*.jpg.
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

function grunge(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, col = "rgba(80,55,30,", n = 24, maxA = 0.06) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = (0.03 + r() * 0.11) * w;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col + (maxA * r()).toFixed(3) + ")"); gr.addColorStop(1, col + "0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

/** painted hollow-block (CHB) wall, one texture = 2 m wide x 2 m high (matches main1/main3/sup2 bright clean CHB!) */
export const hollowBlock = (color: string, stains = true, dado?: string) => ctex("chb2" + color + stains + (dado ?? ""), 512, 512, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, mix(color, "#ffffff", 0.10)); grad.addColorStop(1, shade(color, 0.94));
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = shade(color, 0.88); g.lineWidth = 2;
  for (let row = 0; row < 10; row++) {
    const y = row * 51.2; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
    for (let c = 0; c < 6; c++) { const x = c * 102.4 + (row % 2 ? 51.2 : 0); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 51.2); g.stroke(); }
  }
  // tiny painted plaster speckles + fine hairline cracks (seen on main1/main4/sup1 walls!)
  g.fillStyle = shade(color, 0.78);
  for (let i = 0; i < 34; i++) { g.globalAlpha = 0.25 + r() * 0.25; g.fillRect(r() * 512, r() * 512, 3 + r() * 3, 3 + r() * 3); }
  g.globalAlpha = 0.28; g.strokeStyle = shade(color, 0.65); g.lineWidth = 1.5;
  for (let i = 0; i < 2; i++) {
    let cx = r() * 440 + 36, cy = r() * 300 + 40; g.beginPath(); g.moveTo(cx, cy);
    for (let k = 0; k < 5; k++) { cx += (r() - 0.5) * 26; cy += 12 + r() * 24; g.lineTo(cx, cy); }
    g.stroke();
  }
  g.globalAlpha = 1;
  grunge(g, r, 512, 512, "rgba(255,255,255,", 14, 0.08);
  if (dado) {
    g.fillStyle = dado; g.fillRect(0, 358, 512, 154);
    g.fillStyle = "#fff8eb"; g.fillRect(0, 348, 512, 12);
  }
  if (stains) {
    for (let i = 0; i < 7; i++) {
      const x = r() * 512, w = 28 + r() * 72, hh = 32 + r() * 68;
      const gr = g.createLinearGradient(0, 512, 0, 512 - hh);
      gr.addColorStop(0, "rgba(85,70,40,0.12)"); gr.addColorStop(1, "rgba(85,70,40,0)");
      g.fillStyle = gr; g.fillRect(x, 512 - hh, w, hh);
    }
  }
});

/** smooth cheerful tropical painted plaster with subtle warmth gradient, speckles, and optional two-tone dado */
export const plaster = (color: string, dado?: string) => ctex("plaster2" + color + (dado ?? ""), 512, 512, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, mix(color, "#ffffff", 0.12)); grad.addColorStop(1, shade(color, 0.94));
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  grunge(g, r, 512, 512, "rgba(255,255,255,", 12, 0.07);
  grunge(g, r, 512, 512, "rgba(80,60,40,", 10, 0.045);
  g.fillStyle = mix(color, "#fff8eb", 0.55);
  for (let i = 0; i < 6; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.ellipse(x, y, 5 + r() * 8, 3 + r() * 5, r() * 3, 0, 7); g.fill(); }
  if (dado) {
    g.fillStyle = dado; g.fillRect(0, 350, 512, 162);
    g.fillStyle = "#fff8eb"; g.fillRect(0, 340, 512, 12);
  }
});

/** warm sunny golden-cream barangay dirt with pale beveled concrete stepping slabs, hairline cracks, & grass tufts */
export const dirt = (base = "#f9d682", slabs = true, grass = true) => ctex("dirt2" + base + slabs + grass, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  grunge(g, r, 1024, 1024, "rgba(215,155,65,", 32, 0.11);
  grunge(g, r, 1024, 1024, "rgba(255,248,220,", 24, 0.14);
  // subtle speckles / tiny pebbles (matches env3.jpg ground!)
  for (let i = 0; i < 70; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(180,130,60,0.28)" : "rgba(255,245,215,0.35)";
    g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill();
  }
  // delicate soft grass tufts (matches env2/sup2/sup6)
  if (grass) {
    for (let i = 0; i < 16; i++) {
      const gx = r() * 1024, gy = r() * 1024;
      const mg = g.createRadialGradient(gx, gy, 2, gx, gy, 42);
      mg.addColorStop(0, "rgba(110,185,78,0.16)"); mg.addColorStop(1, "rgba(110,185,78,0)");
      g.fillStyle = mg; g.fillRect(gx - 42, gy - 42, 84, 84);
      g.strokeStyle = "rgba(86,162,60,0.45)"; g.lineWidth = 3; g.lineCap = "round";
      for (let b = 0; b < 3; b++) {
        g.beginPath(); g.moveTo(gx + (b - 1) * 8, gy + 4); g.lineTo(gx + (b - 1) * 12 + (r() - 0.5) * 8, gy - 10 - r() * 8); g.stroke();
      }
    }
  }
  if (slabs) for (let i = 0; i < 4; i++) {
    const x = 110 + (i % 2) * 510 + r() * 55, y = 90 + Math.floor(i / 2) * 510 + r() * 55;
    g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.22);
    // crisp pale creamy concrete stepping slab with subtle bevel & fine crack (matches env2/env3/main3)
    g.fillStyle = "rgba(155,115,65,0.22)"; g.fillRect(6, 7, 238, 182);
    g.fillStyle = "#f5e8cc"; g.fillRect(0, 0, 236, 180);
    g.strokeStyle = "#d4be96"; g.lineWidth = 4; g.strokeRect(2, 2, 232, 176);
    g.strokeStyle = "rgba(150,130,100,0.45)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(38, 28); g.lineTo(96, 84); g.lineTo(148, 76); g.lineTo(176, 112); g.stroke();
    g.restore();
  }
});

/** clean bright warm Filipino concrete road / pavement with neat expansion joints (matches mov3/sup4) */
export const concrete = (base = "#ece4d4") => ctex("concrete2" + base, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  grunge(g, r, 1024, 1024, "rgba(130,115,95,", 26, 0.06);
  grunge(g, r, 1024, 1024, "rgba(255,252,244,", 18, 0.08);
  g.strokeStyle = shade(base, 0.80); g.lineWidth = 4;
  for (const p of [0, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(1024, p); g.stroke(); }
  g.strokeStyle = shade(base, 0.74); g.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 85; y += (r() - 0.5) * 85; g.lineTo(x, y); }
    g.stroke();
  }
});

/** bright glazed Pinoy tiles (matches env1/sup1 kitchen counter & clean shop floors) */
export const tiles = (base = "#fff0cf", grout = "#7dd494", accent = "#28b262", motif: "leaf" | "star" | "check" | "none" = "leaf") => ctex(`tiles2${base}${grout}${accent}${motif}`, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) {
    const cx = i % 4, cy = Math.floor(i / 4), x = cx * 128, y = cy * 128;
    if (motif === "check" && (cx + cy) % 2 === 1) { g.fillStyle = accent; g.fillRect(x, y, 128, 128); }
    const gr = g.createLinearGradient(x, y, x + 128, y + 128);
    gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(1, "rgba(0,0,0,0.03)");
    g.fillStyle = gr; g.fillRect(x, y, 128, 128);
  }
  g.strokeStyle = grout; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  if (motif === "none" || motif === "check") return;
  for (let i = 0; i < 16; i++) {
    if (r() < 0.42) continue;
    const x = (i % 4) * 128 + 64, y = Math.floor(i / 4) * 128 + 64;
    g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.6);
    if (motif === "leaf") {
      g.fillStyle = accent; g.beginPath(); g.ellipse(0, -10, 12, 26, 0.25, 0, 7); g.fill();
      g.beginPath(); g.ellipse(0, 12, 12, 24, -0.25, 0, 7); g.fill();
      g.fillStyle = "#ffd644"; g.beginPath(); g.arc(0, 2, 7, 0, 7); g.fill();
    } else {
      g.beginPath();
      for (let k = 0; k < 10; k++) { const rr = k % 2 ? 11 : 26, a = (k / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      g.closePath(); g.fillStyle = "#ffd038"; g.fill();
    }
    g.restore();
  }
});

/** crisp bright corrugated GI roof sheet */
export const corrugated = (color: string) => ctex("corr2" + color, 256, 256, (g, r) => {
  for (let x = 0; x < 256; x += 16) {
    const gr = g.createLinearGradient(x, 0, x + 16, 0);
    gr.addColorStop(0, shade(color, 0.86)); gr.addColorStop(0.5, mix(color, "#ffffff", 0.18)); gr.addColorStop(1, shade(color, 0.86));
    g.fillStyle = gr; g.fillRect(x, 0, 16, 256);
  }
  grunge(g, r, 256, 256, "rgba(255,255,255,", 8, 0.08);
});

/** warm cheerful painted wood planks */
export const wood = (color = "#a87240", vertical = false) => ctex("wood2" + color + vertical, 512, 512, (g, r) => {
  g.fillStyle = color; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    const p = i * 64;
    g.fillStyle = i % 2 ? mix(color, "#ffffff", 0.06) : shade(color, 0.96);
    if (vertical) g.fillRect(p, 0, 64, 512); else g.fillRect(0, p, 512, 64);
    g.strokeStyle = shade(color, 0.74); g.lineWidth = 3;
    g.beginPath(); if (vertical) { g.moveTo(p, 0); g.lineTo(p, 512); } else { g.moveTo(0, p); g.lineTo(512, p); } g.stroke();
    g.strokeStyle = shade(color, 0.86); g.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) {
      g.beginPath(); const o = p + 10 + r() * 44;
      if (vertical) { g.moveTo(o, 0); g.bezierCurveTo(o + 6, 170, o - 6, 340, o, 512); }
      else { g.moveTo(0, o); g.bezierCurveTo(170, o + 6, 340, o - 6, 512, o); }
      g.stroke();
    }
  }
});

/** woven bamboo / sawali texture (bahay kubo, nipa cottages, resorts) */
export const sawali = (base = "#e2c07a") => ctex("sawali" + base, 256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const dark = shade(base, 0.84), light = mix(base, "#ffffff", 0.14);
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) {
    g.fillStyle = ((x + y) / 32) % 2 === 0 ? light : dark;
    g.fillRect(x, y, 32, 32);
    g.strokeStyle = shade(base, 0.72); g.lineWidth = 2; g.strokeRect(x, y, 32, 32);
  }
});

/** weathered warm adobe / coral-stone blocks (simbahan church, heritage plaza) */
export const adobeStone = (base = "#d8be92") => ctex("adobe" + base, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    for (let c = 0; c < 5; c++) {
      const x = c * 128 + (row % 2 ? -64 : 0);
      g.fillStyle = mix(base, r() < 0.5 ? "#ffffff" : "#8c7254", r() * 0.16);
      g.fillRect(x + 2, y + 2, 124, 60);
      g.strokeStyle = shade(base, 0.76); g.lineWidth = 3; g.strokeRect(x + 1, y + 1, 126, 62);
    }
  }
  grunge(g, r, 512, 512, "rgba(95,85,60,", 18, 0.08);
});

/** vibrant tropical ocean / river water with stylized white wave sparkles */
export const waterTex = (shallow = "#2dc2d4", deep = "#1d8ec8") => ctex("water" + shallow + deep, 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, deep); gr.addColorStop(1, shallow);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.42)"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i < 36; i++) {
    const x = r() * 440, y = r() * 512, len = 28 + r() * 48;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y - 6, x + len, y); g.stroke();
  }
});

/** lush green rice paddy field with sparkling water reflection lines */
export const ricePaddy = (base = "#72cb56") => ctex("paddy" + base, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 12; y < 512; y += 22) {
    g.strokeStyle = y % 44 === 0 ? mix(base, "#d8ff90", 0.25) : shade(base, 0.88);
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
  }
  for (let i = 0; i < 24; i++) {
    g.fillStyle = "rgba(180,235,255,0.22)";
    g.fillRect(r() * 460, r() * 500, 30 + r() * 50, 6);
  }
});

/** bright clean Filipino house front matching env2/sup2/sup4/sup7/sup8 (white window frames, sky-blue panes, crisp door!) */
export const facadePH = (
  key: string, wm: number, hm: number,
  o: { wall: string; trim?: string; door: string; windows: number; storeys: number; grill?: "blue" | "lattice"; dado?: string; sign?: string }
) =>
  ctex("facade2" + key, Math.round(wm * 128), Math.round(hm * 128), (g, r) => {
    const W = Math.round(wm * 128), H = Math.round(hm * 128), px = 128;
    const trim = o.trim ?? "#ffffff";
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, mix(o.wall, "#ffffff", 0.10)); grad.addColorStop(1, shade(o.wall, 0.94));
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    // subtle hollow-block lines + bright plaster speckles
    g.strokeStyle = shade(o.wall, 0.91); g.lineWidth = 1.5;
    for (let y = 0; y < H; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    grunge(g, r, W, H, "rgba(255,255,255,", 10, 0.08);
    // crisp two-tone lower dado / plinth (seen on every house in env2/env3/sup4!)
    const dadoCol = o.dado ?? mix(o.wall, "#ffffff", 0.35);
    g.fillStyle = dadoCol; g.fillRect(0, H - 0.52 * px, W, 0.52 * px);
    g.fillStyle = trim; g.fillRect(0, H - 0.58 * px, W, 0.07 * px);
    g.fillStyle = trim; g.fillRect(0, 0, W, 0.14 * px);                           // clean top cornice strip

    const storeyH = H / o.storeys;
    for (let s = 0; s < o.storeys; s++) {
      const y0 = H - (s + 1) * storeyH;
      const doorX = s === 0 ? W * (0.20 + r() * 0.08) : -1;
      if (s === 0) {
        const dw = 0.96 * px, dh = 2.12 * px;
        g.fillStyle = trim; g.fillRect(doorX - 10, H - dh - 10, dw + 20, dh + 10);
        g.fillStyle = o.door; g.fillRect(doorX, H - dh, dw, dh);
        g.strokeStyle = shade(o.door, 0.72); g.lineWidth = 4;
        g.strokeRect(doorX + 14, H - dh + 16, dw - 28, dh * 0.40);
        g.strokeRect(doorX + 14, H - dh * 0.46, dw - 28, dh * 0.38);
        g.fillStyle = "#f4ca44"; g.beginPath(); g.arc(doorX + dw - 18, H - dh * 0.48, 7, 0, 7); g.fill();
      }
      const n = Math.max(1, o.windows - (s === 0 ? 1 : 0));
      for (let i = 0; i < n; i++) {
        const ww = 1.18 * px, wh = 1.02 * px;
        const x = s === 0 ? W * 0.48 + i * (ww + 0.36 * px) : W * 0.14 + i * (ww + 0.46 * px);
        if (x + ww > W - 14) break;
        const y = y0 + storeyH * 0.28;
        // crisp white window frame (env2/sup4/sup7 signature!)
        g.fillStyle = trim; g.fillRect(x - 9, y - 9, ww + 18, wh + 18);
        if (o.grill === "lattice") {
          // warm sunlit cream slatted louvres + clean dark diamond grill (main1/env1 signature!)
          g.fillStyle = "#faedd6"; g.fillRect(x, y, ww, wh);
          g.fillStyle = "#e6cfa8"; for (let k = 0; k < 8; k++) g.fillRect(x, y + k * (wh / 8), ww, 5);
          g.strokeStyle = "#282022"; g.lineWidth = 3.5;
          g.save(); g.beginPath(); g.rect(x, y, ww, wh); g.clip();
          for (let d = -wh; d < ww + wh; d += 32) {
            g.beginPath(); g.moveTo(x + d, y); g.lineTo(x + d + wh, y + wh); g.stroke();
            g.beginPath(); g.moveTo(x + d, y + wh); g.lineTo(x + d + wh, y); g.stroke();
          }
          g.restore();
        } else {
          // bright sky-blue glass panes with crisp white horizontal louvres + vertical mullion (env2/sup4/sup7/sup8!)
          const wg = g.createLinearGradient(x, y, x, y + wh);
          wg.addColorStop(0, "#2f86b8"); wg.addColorStop(1, "#4ca4d4");
          g.fillStyle = wg; g.fillRect(x, y, ww, wh);
          g.fillStyle = "#ffffff";
          for (let k = 1; k < 5; k++) g.fillRect(x, y + k * (wh / 5) - 2, ww, 4.5);
          g.fillRect(x + ww / 2 - 2.5, y, 5, wh);
        }
        g.fillStyle = trim; g.fillRect(x - 13, y + wh + 6, ww + 26, 10);
      }
    }
    if (o.sign) {
      g.fillStyle = "#fff9e8"; g.fillRect(W * 0.08, 0.18 * px, W * 0.84, 0.56 * px);
      g.strokeStyle = "#3a2e2c"; g.lineWidth = 4; g.strokeRect(W * 0.08, 0.18 * px, W * 0.84, 0.56 * px);
      g.fillStyle = "#d83428"; g.font = `900 ${Math.round(0.38 * px)}px "Arial Black", Arial, sans-serif`;
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.sign, W / 2, 0.47 * px);
    }
  }, false);

/** vibrant cartoon sign board (crisp bright backing, clean thin frame, bold legible Filipino text) */
export const signTex = (text: string, bg = "#fff9e8", fg = "#d83428", wpx = 512, hpx = 160, border = "#322624") =>
  ctex(`sign2${text}${bg}${fg}${wpx}${hpx}`, wpx, hpx, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, wpx, hpx);
    // subtle cheerful inner stripe accent
    g.strokeStyle = mix(fg, "#ffffff", 0.55); g.lineWidth = 4; g.strokeRect(12, 12, wpx - 24, hpx - 24);
    g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(3, 3, wpx - 6, hpx - 6);
    g.fillStyle = fg; let fs = Math.round(hpx * 0.52); g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`;
    while (g.measureText(text).width > wpx * 0.86 && fs > 12) { fs -= 2; g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; }
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, wpx / 2, hpx / 2 + 3);
  }, false);

/** green classroom chalkboard with hand-drawn Filipino lesson lines */
export const chalkboardTex = () => ctex("chalkboard", 512, 256, (g) => {
  g.fillStyle = "#2b6e4e"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(16, 16, 480, 224);
  g.fillStyle = "#fffaf0"; g.font = "bold 30px Arial"; g.textAlign = "left";
  g.fillText("ARALIN 4: BAYANIHAN", 36, 62);
  g.font = "22px Arial"; g.fillStyle = "#e8f6ea";
  g.fillText("1. Magtulungan sa komunidad", 42, 112);
  g.fillText("2. Maging tapat at magalang", 42, 150);
  g.fillText("Takdang-Aralin: Pahina 42", 42, 198);
}, false);

/** basketball court floor with vibrant paint & clean white court lines */
export const courtFloor = (base = "#3fa472", key = "#3484cc") => ctex("court2" + base + key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  grunge(g, r, 1024, 1024, "rgba(255,255,255,", 18, 0.06);
  g.fillStyle = key; g.fillRect(512 - 88, 0, 176, 405);
  g.strokeStyle = "#ffffff"; g.lineWidth = 8;
  g.strokeRect(12, 12, 1000, 1000);
  g.strokeRect(512 - 88, 0, 176, 405);
  g.beginPath(); g.arc(512, 405, 88, 0, Math.PI); g.stroke();
  g.beginPath(); g.arc(512, 60, 460, 0.06, Math.PI - 0.06); g.stroke();
  g.beginPath(); g.arc(512, 1012, 120, Math.PI, 0); g.stroke();
}, false);

/** patterned fabric / festive tablecloth / market tarp */
export const cloth = (base: string, accent: string, kind: "stripes" | "check" | "leaves" | "plain" = "plain") => ctex(`cloth2${base}${accent}${kind}`, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  if (kind === "stripes") { g.fillStyle = accent; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 30, 256); }
  if (kind === "check") {
    g.globalAlpha = 0.55; g.fillStyle = accent;
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 256);
    for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 32);
    g.globalAlpha = 1;
  }
  if (kind === "leaves") {
    // cheerful Pinoy grid tablecloth with leaf & golden star accents (echoes quality of env1/env3!)
    g.strokeStyle = mix(accent, "#ffffff", 0.45); g.lineWidth = 2;
    for (let p = 0; p < 256; p += 64) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.moveTo(0, p); g.lineTo(256, p); g.stroke(); }
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(r() * 220 + 18, r() * 220 + 18); g.rotate(r() * 6);
      g.fillStyle = i % 2 ? accent : "#ffd442";
      g.beginPath(); g.ellipse(0, 0, 8, 19, 0, 0, 7); g.fill();
      g.restore();
    }
  }
});

/** sky gradient for the dome: canvas top = zenith */
export const skyTex = (stops: string[]) => ctex("sky2" + stops.join(), 8, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  g.fillStyle = gr; g.fillRect(0, 0, 8, 512);
}, false);
