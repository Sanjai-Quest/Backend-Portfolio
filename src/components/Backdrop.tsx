import React, { useEffect, useRef } from "react";

/**
 * Full-page backdrop: one fixed canvas behind every page, with a scene chosen
 * per route so each page has its own character.
 *
 *   gateway  (Home)     request packets streaming along fibre lanes; scrolling speeds the traffic up
 *   terrain  (About)    a topographic map you fly over as you scroll, with a lat/long graticule
 *   circuit  (Projects) a blueprint grid with circuit traces, pulses and a slow scan beam
 *   signal   (Contact)  radar rings, a rotating sweep and waveforms
 *   track    (REBOUND)  a race circuit at night: an F1 car laps it, braking for corners and turning with the
 *                       track, among a field of light-trail cars in team colours
 *
 * Cost control: static geometry is pre-rendered to offscreen canvases on resize and
 * blitted to a "still" canvas only when the page scrolls. A second "motion" canvas,
 * at lower pixel density, holds only the moving marks and is the only thing redrawn
 * every frame (capped at ~30 fps). The loop stops while the tab is hidden, the terrain
 * scene has no loop at all, and reduced motion draws a single still frame.
 */

export type BackdropScene = "gateway" | "terrain" | "circuit" | "signal" | "track";

type RGB = readonly [number, number, number];
const SAGE: RGB = [183, 209, 141];
const INFO: RGB = [143, 191, 232];
const ASYNC: RGB = [179, 166, 236];
const WARN: RGB = [227, 184, 96];
const rgba = (c: RGB, a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

/** Small deterministic PRNG so every visit draws the same "map". */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function offscreen(w: number, h: number, dpr: number) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * dpr);
  c.height = Math.ceil(h * dpr);
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  return { c, g };
}

interface Frame {
  t: number; // seconds
  dt: number;
  scroll: number; // px
  progress: number; // 0..1 down the page
  boost: number; // 0.. extra speed from scroll velocity
}

/**
 * Each scene paints on two stacked canvases. The still layer (grids, lanes,
 * contours) is repainted only when the page scrolls; the motion layer holds
 * just the moving marks and is the only thing redrawn every frame.
 */
interface Scene {
  /** True when the still layer moves with scroll (parallax) and must repaint then. */
  parallax: boolean;
  still(ctx: CanvasRenderingContext2D, f: Frame): void;
  motion?(ctx: CanvasRenderingContext2D, f: Frame): void;
  /** An element laid over the canvases and moved with CSS transforms (crisp at any DPR). */
  overlay?: HTMLElement;
}

/* -------------------------------------------------------------------------- */
/* gateway: lanes + packets                                                    */
/* -------------------------------------------------------------------------- */

function gateway(w: number, h: number, dpr: number): Scene {
  const r = rng(7);
  const count = Math.max(9, Math.min(22, Math.round(h / 46)));
  const lanes = Array.from({ length: count }, (_, i) => ({
    y0: ((i + 0.5) / count) * h + (r() - 0.5) * 30,
    a1: 14 + r() * 42,
    f1: (0.6 + r() * 1.4) / w * Math.PI * 2,
    p1: r() * Math.PI * 2,
    a2: 6 + r() * 14,
    f2: (2 + r() * 3) / w * Math.PI * 2,
    p2: r() * Math.PI * 2,
  }));
  const yAt = (l: (typeof lanes)[number], x: number) => l.y0 + l.a1 * Math.sin(x * l.f1 + l.p1) + l.a2 * Math.sin(x * l.f2 + l.p2);

  // Static lanes, drawn on a tile that repeats vertically for parallax.
  const tile = offscreen(w, h, dpr);
  tile.g.lineWidth = 1;
  for (const l of lanes) {
    for (const dy of [-h, 0, h]) {
      tile.g.strokeStyle = rgba(SAGE, 0.095);
      tile.g.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y = yAt(l, x) + dy;
        if (x === 0) tile.g.moveTo(x, y);
        else tile.g.lineTo(x, y);
      }
      tile.g.stroke();
    }
  }
  // A few junction nodes where lanes pass close to each other.
  for (let i = 0; i < count * 1.4; i++) {
    const l = lanes[Math.floor(r() * count)];
    const x = r() * w;
    for (const dy of [-h, 0, h]) {
      tile.g.fillStyle = rgba(SAGE, 0.26);
      tile.g.beginPath();
      tile.g.arc(x, yAt(l, x) + dy, 1.6, 0, Math.PI * 2);
      tile.g.fill();
    }
  }

  const palette = [SAGE, SAGE, SAGE, INFO, ASYNC];
  const PACKET_COLORS = [SAGE, INFO, ASYNC];
  const packets = lanes.flatMap((l, i) =>
    Array.from({ length: i % 2 === 0 ? 2 : 1 }, () => ({
      lane: l,
      x: r() * w,
      speed: 50 + r() * 130,
      len: 50 + r() * 110,
      color: palette[Math.floor(r() * palette.length)],
    })),
  );

  const offset = (f: Frame) => -((f.scroll * 0.18) % h);

  return {
    parallax: true,
    still(ctx, f) {
      const oy = offset(f);
      ctx.drawImage(tile.c, 0, oy, w, h);
      ctx.drawImage(tile.c, 0, oy + h, w, h);
    },
    motion(ctx, f) {
      const oy = offset(f);
      ctx.lineCap = "round";
      ctx.lineWidth = 1.6;
      for (const p of packets) {
        p.x += p.speed * (1 + f.boost) * f.dt;
        if (p.x - p.len > w) p.x = -10 - Math.random() * 200;
      }
      // Batch strokes: one path per colour per trail segment instead of one per packet.
      const SEGS = 6;
      for (const color of PACKET_COLORS) {
        const mine = packets.filter((p) => p.color === color);
        for (let k = 0; k < SEGS; k++) {
          ctx.strokeStyle = rgba(color, 0.55 * (1 - k / SEGS));
          ctx.beginPath();
          for (const p of mine) {
            const x0 = p.x - (p.len * (k + 1)) / SEGS;
            const x1 = p.x - (p.len * k) / SEGS;
            for (const dy of [oy, oy + h]) {
              const y1 = yAt(p.lane, x1) + dy;
              if (y1 < -20 || y1 > h + 20) continue;
              ctx.moveTo(x0, yAt(p.lane, x0) + dy);
              ctx.lineTo(x1, y1);
            }
          }
          ctx.stroke();
        }
        ctx.fillStyle = rgba(color, 0.85);
        ctx.beginPath();
        for (const p of mine) {
          for (const dy of [oy, oy + h]) {
            const hy = yAt(p.lane, p.x) + dy;
            if (hy < -10 || hy > h + 10) continue;
            ctx.moveTo(p.x + 1.7, hy);
            ctx.arc(p.x, hy, 1.7, 0, Math.PI * 2);
          }
        }
        ctx.fill();
      }
    },
  };
}

/* -------------------------------------------------------------------------- */
/* terrain: contour map you fly over                                           */
/* -------------------------------------------------------------------------- */

function valueNoise(seed: number) {
  const hash = (x: number, y: number) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = smooth(x - xi);
    const v = smooth(y - yi);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x: number, y: number) => noise(x, y) * 0.58 + noise(x * 2.1 + 17, y * 2.1 + 9) * 0.28 + noise(x * 4.3 + 41, y * 4.3 + 3) * 0.14;
}

// Marching-squares segments per case: pairs of edges (0 top, 1 right, 2 bottom, 3 left).
const MS: Record<number, [number, number][]> = {
  1: [[3, 2]], 2: [[2, 1]], 3: [[3, 1]], 4: [[0, 1]], 5: [[0, 1], [3, 2]], 6: [[0, 2]], 7: [[3, 0]],
  8: [[3, 0]], 9: [[0, 2]], 10: [[3, 0], [2, 1]], 11: [[0, 1]], 12: [[3, 1]], 13: [[2, 1]], 14: [[3, 2]],
};

function terrain(w: number, h: number, dpr: number): Scene {
  const H = Math.round(h * 2.4); // the map is taller than the viewport; scrolling flies over it
  const map = offscreen(w, H, Math.min(dpr, 1.25));
  const g = map.g;
  const fbm = valueNoise(13);
  const cell = w < 700 ? 10 : 12;
  const cols = Math.ceil(w / cell) + 1;
  const rows = Math.ceil(H / cell) + 1;
  const scale = 1 / 340;
  const v = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) v[j * cols + i] = fbm(i * cell * scale, j * cell * scale);

  const levels: number[] = [];
  for (let L = 0.2; L < 0.82; L += 0.042) levels.push(L);
  g.lineJoin = "round";
  levels.forEach((L, li) => {
    const index = li % 5 === 0;
    g.strokeStyle = index ? rgba(SAGE, 0.19) : rgba(SAGE, 0.085);
    g.lineWidth = index ? 1.1 : 0.8;
    g.beginPath();
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const a = v[j * cols + i];
        const b = v[j * cols + i + 1];
        const c = v[(j + 1) * cols + i + 1];
        const d = v[(j + 1) * cols + i];
        const k = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0);
        const segs = MS[k];
        if (!segs) continue;
        const x0 = i * cell;
        const y0 = j * cell;
        const pt = (e: number): [number, number] =>
          e === 0
            ? [x0 + (cell * (L - a)) / (b - a), y0]
            : e === 1
              ? [x0 + cell, y0 + (cell * (L - b)) / (c - b)]
              : e === 2
                ? [x0 + (cell * (L - d)) / (c - d), y0 + cell]
                : [x0, y0 + (cell * (L - a)) / (d - a)];
        for (const [e1, e2] of segs) {
          const p1 = pt(e1);
          const p2 = pt(e2);
          g.moveTo(p1[0], p1[1]);
          g.lineTo(p2[0], p2[1]);
        }
      }
    }
    g.stroke();
  });

  // Peaks: small triangles marking the highest cells, like summit markers.
  const peaks: [number, number][] = [];
  for (let j = 2; j < rows - 2; j += 3) {
    for (let i = 2; i < cols - 2; i += 3) {
      const c = v[j * cols + i];
      if (c < 0.74) continue;
      let top = true;
      for (let dj = -2; dj <= 2 && top; dj++) for (let di = -2; di <= 2; di++) if (v[(j + dj) * cols + i + di] > c) top = false;
      if (top) peaks.push([i * cell, j * cell]);
    }
  }
  g.fillStyle = rgba(WARN, 0.32);
  for (const [x, y] of peaks) {
    g.beginPath();
    g.moveTo(x, y - 4);
    g.lineTo(x + 3.5, y + 2.5);
    g.lineTo(x - 3.5, y + 2.5);
    g.closePath();
    g.fill();
  }

  // Graticule around Chennai (13°N, 80°E), with coordinates in the margins.
  const step = w < 700 ? 130 : 180;
  g.strokeStyle = rgba(INFO, 0.07);
  g.lineWidth = 1;
  g.setLineDash([2, 6]);
  g.beginPath();
  for (let x = step / 2; x < w; x += step) {
    g.moveTo(x, 0);
    g.lineTo(x, H);
  }
  for (let y = step / 2; y < H; y += step) {
    g.moveTo(0, y);
    g.lineTo(w, y);
  }
  g.stroke();
  g.setLineDash([]);
  g.font = "500 9.5px 'JetBrains Mono', monospace";
  g.fillStyle = rgba(INFO, 0.3);
  let lon = 78;
  for (let x = step / 2; x < w; x += step, lon += 1) g.fillText(`${lon}°E`, x + 4, 14);
  // Latitudes sit in the left margin, which the mobile timeline uses, so desktop only.
  let lat = 16;
  if (w >= 700) for (let y = step / 2; y < H; y += step, lat -= 0.5) g.fillText(`${lat.toFixed(1)}°N`, 6, y - 4);

  return {
    parallax: true,
    still(ctx, f) {
      const oy = -f.progress * (H - h);
      ctx.drawImage(map.c, 0, oy, w, H);
    },
  };
}

/* -------------------------------------------------------------------------- */
/* circuit: blueprint grid, traces, pulses, scan beam                           */
/* -------------------------------------------------------------------------- */

function circuit(w: number, h: number, dpr: number): Scene {
  const r = rng(29);
  const G = 32;

  // Grid pattern tile: minor lines, major lines and registration crosses.
  const MAJOR = G * 5;
  const cell = offscreen(MAJOR, MAJOR, dpr);
  cell.g.strokeStyle = rgba(INFO, 0.035);
  cell.g.lineWidth = 1;
  cell.g.beginPath();
  for (let i = 1; i < 5; i++) {
    cell.g.moveTo(i * G + 0.5, 0);
    cell.g.lineTo(i * G + 0.5, MAJOR);
    cell.g.moveTo(0, i * G + 0.5);
    cell.g.lineTo(MAJOR, i * G + 0.5);
  }
  cell.g.stroke();
  cell.g.strokeStyle = rgba(INFO, 0.075);
  cell.g.beginPath();
  cell.g.moveTo(0.5, 0);
  cell.g.lineTo(0.5, MAJOR);
  cell.g.moveTo(0, 0.5);
  cell.g.lineTo(MAJOR, 0.5);
  cell.g.stroke();
  cell.g.strokeStyle = rgba(INFO, 0.28);
  cell.g.beginPath();
  cell.g.moveTo(-5, 0.5);
  cell.g.lineTo(5, 0.5);
  cell.g.moveTo(0.5, -5);
  cell.g.lineTo(0.5, 5);
  cell.g.moveTo(MAJOR - 5, 0.5);
  cell.g.lineTo(MAJOR, 0.5);
  cell.g.moveTo(0.5, MAJOR - 5);
  cell.g.lineTo(0.5, MAJOR);
  cell.g.stroke();

  // Orthogonal traces on the grid, on a tile that repeats vertically.
  const traces: { pts: [number, number][]; len: number; speed: number; phase: number; color: RGB }[] = [];
  const n = Math.max(7, Math.round((w * h) / 70000));
  for (let i = 0; i < n; i++) {
    let x = Math.round((r() * w) / G) * G;
    let y = Math.round((r() * h) / G) * G;
    const pts: [number, number][] = [[x, y]];
    let horizontal = r() > 0.4;
    const turns = 3 + Math.floor(r() * 4);
    for (let t = 0; t < turns; t++) {
      const d = (2 + Math.floor(r() * 7)) * G * (r() > 0.5 ? 1 : -1);
      if (horizontal) x = Math.max(0, Math.min(w, x + d));
      else y += d;
      pts.push([x, y]);
      horizontal = !horizontal;
    }
    let len = 0;
    for (let k = 1; k < pts.length; k++) len += Math.abs(pts[k][0] - pts[k - 1][0]) + Math.abs(pts[k][1] - pts[k - 1][1]);
    traces.push({ pts, len, speed: 70 + r() * 90, phase: r() * 10, color: r() > 0.35 ? INFO : SAGE });
  }
  const tile = offscreen(w, h, dpr);
  for (const tr of traces) {
    for (const dy of [-h, 0, h]) {
      tile.g.strokeStyle = rgba(INFO, 0.09);
      tile.g.lineWidth = 1;
      tile.g.beginPath();
      tr.pts.forEach(([x, y], k) => (k ? tile.g.lineTo(x + 0.5, y + dy + 0.5) : tile.g.moveTo(x + 0.5, y + dy + 0.5)));
      tile.g.stroke();
      for (const [x, y] of [tr.pts[0], tr.pts[tr.pts.length - 1]]) {
        tile.g.strokeStyle = rgba(INFO, 0.3);
        tile.g.beginPath();
        tile.g.arc(x + 0.5, y + dy + 0.5, 3, 0, Math.PI * 2);
        tile.g.stroke();
      }
      for (let k = 1; k < tr.pts.length - 1; k++) {
        tile.g.fillStyle = rgba(INFO, 0.22);
        tile.g.fillRect(tr.pts[k][0] - 1, tr.pts[k][1] + dy - 1, 3, 3);
      }
    }
  }

  const at = (tr: (typeof traces)[number], d: number): [number, number] => {
    for (let k = 1; k < tr.pts.length; k++) {
      const [x0, y0] = tr.pts[k - 1];
      const [x1, y1] = tr.pts[k];
      const seg = Math.abs(x1 - x0) + Math.abs(y1 - y0);
      if (d <= seg) {
        const t = seg ? d / seg : 0;
        return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
      }
      d -= seg;
    }
    return tr.pts[tr.pts.length - 1];
  };

  let pattern: CanvasPattern | null = null;

  const offset = (f: Frame) => -((f.scroll * 0.14) % h);

  return {
    parallax: true,
    still(ctx, f) {
      // Grid (pattern in CSS pixels).
      pattern ??= ctx.createPattern(cell.c, "repeat");
      if (pattern) {
        const gy = -((f.scroll * 0.3) % MAJOR);
        pattern.setTransform(new DOMMatrix([1 / dpr, 0, 0, 1 / dpr, 0, gy]));
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
      }
      const oy = offset(f);
      ctx.drawImage(tile.c, 0, oy, w, h);
      ctx.drawImage(tile.c, 0, oy + h, w, h);
    },
    motion(ctx, f) {
      const oy = offset(f);
      // Pulses travelling along the traces, then resting.
      for (const tr of traces) {
        const cycle = tr.len / tr.speed + 2.2;
        const d = (((f.t + tr.phase) % cycle) / (cycle - 2.2)) * tr.len;
        if (d > tr.len) continue;
        for (const dy of [oy, oy + h]) {
          for (let k = 0; k < 8; k++) {
            const [x, y] = at(tr, Math.max(0, d - k * 7));
            if (y + dy < -10 || y + dy > h + 10) continue;
            ctx.fillStyle = rgba(tr.color, 0.75 * (1 - k / 8));
            ctx.fillRect(x - 1.2, y + dy - 1.2, 2.4, 2.4);
          }
        }
      }

      // Scan beam sweeping down every 11 s.
      const sy = ((f.t % 11) / 11) * (h + 240) - 120;
      const beam = ctx.createLinearGradient(0, sy - 120, 0, sy + 2);
      beam.addColorStop(0, rgba(INFO, 0));
      beam.addColorStop(1, rgba(INFO, 0.05));
      ctx.fillStyle = beam;
      ctx.fillRect(0, sy - 120, w, 122);
      ctx.fillStyle = rgba(INFO, 0.12);
      ctx.fillRect(0, sy, w, 1);
    },
  };
}

/* -------------------------------------------------------------------------- */
/* signal: radar rings, sweep, waveforms                                       */
/* -------------------------------------------------------------------------- */

function signal(w: number, h: number, dpr: number): Scene {
  const ox = w < 900 ? w * 0.85 : w * 0.78;
  const oy = h * 0.42;
  const R = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy));

  const base = offscreen(w, h, dpr);
  const g = base.g;
  g.strokeStyle = rgba(SAGE, 0.06);
  g.lineWidth = 1;
  g.setLineDash([3, 7]);
  for (let rr = 90; rr < R; rr += 90) {
    g.beginPath();
    g.arc(ox, oy, rr, 0, Math.PI * 2);
    g.stroke();
  }
  g.setLineDash([]);
  g.strokeStyle = rgba(SAGE, 0.035);
  g.beginPath();
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    g.moveTo(ox, oy);
    g.lineTo(ox + Math.cos(ang) * R, oy + Math.sin(ang) * R);
  }
  g.stroke();
  g.font = "500 9.5px 'JetBrains Mono', monospace";
  g.fillStyle = rgba(SAGE, 0.28);
  for (let rr = 180, k = 1; rr < R; rr += 180, k++) g.fillText(`${k * 120} ms`, ox + rr + 4, oy - 4);

  const waves = [
    { c: SAGE, amp: 18, k: 0.011, sp: 1.4, y: 0.8, a: 0.14 },
    { c: INFO, amp: 12, k: 0.017, sp: -1.1, y: 0.84, a: 0.11 },
    { c: ASYNC, amp: 24, k: 0.006, sp: 0.8, y: 0.88, a: 0.09 },
  ];

  return {
    parallax: false,
    still(ctx) {
      ctx.drawImage(base.c, 0, 0, w, h);
    },
    motion(ctx, f) {
      // Rotating sweep (one turn every 9 s).
      const ang = ((f.t % 9) / 9) * Math.PI * 2;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(ang);
      const sweep = ctx.createConicGradient ? ctx.createConicGradient(0, 0, 0) : null;
      if (sweep) {
        sweep.addColorStop(0, rgba(SAGE, 0.1));
        sweep.addColorStop(0.08, rgba(SAGE, 0));
        sweep.addColorStop(1, rgba(SAGE, 0));
        ctx.fillStyle = sweep;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R, -0.55, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = rgba(SAGE, 0.22);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(R, 0);
      ctx.stroke();
      ctx.restore();

      // Pings expanding from the origin.
      for (let i = 0; i < 4; i++) {
        const p = ((f.t / 2.4 + i / 4) % 1);
        ctx.strokeStyle = rgba(SAGE, 0.22 * (1 - p));
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ox, oy, 6 + Math.max(0, p) * R * 0.9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = rgba(SAGE, 0.8);
      ctx.beginPath();
      ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Waveforms along the bottom.
      ctx.lineWidth = 1.2;
      for (const wv of waves) {
        ctx.strokeStyle = rgba(wv.c, wv.a);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const env = 0.6 + 0.4 * Math.sin(x * 0.002 + f.t * 0.5);
          const y = wv.y * h + Math.sin(x * wv.k + f.t * wv.sp) * wv.amp * env;
          if (x) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    },
  };
}

/**
 * A top-down Formula 1 car (an original, generic open-wheel design), nose to +x,
 * pre-rendered once at 2x the screen's pixel density so it stays crisp when rotated.
 * Drawn in a 64 x 28 unit box.
 */
function f1CarSprite() {
  const S = Math.max(3, Math.ceil((window.devicePixelRatio || 1) * 2));
  const W = 64;
  const H = 28;
  const c = document.createElement("canvas");
  c.width = W * S;
  c.height = H * S;
  const g = c.getContext("2d")!;
  g.scale(S, S);
  const RED = "#e10600";
  const DARK = "#141518";
  const TYRE = "#0b0b0c";
  const WHITE = "#f4f4f2";
  const poly = (pts: number[][], fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  };
  const rrect = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const cy = H / 2;

  // Suspension arms (drawn first, under the bodywork).
  g.strokeStyle = "#2a2b30";
  g.lineWidth = 0.9;
  g.beginPath();
  for (const [x0, x1, wy] of [[44, 47, 3.2], [40, 43, 3.2], [13, 16, 3], [9, 12, 3]]) {
    g.moveTo(x0, cy - 3); g.lineTo(x1, wy + 1.5);
    g.moveTo(x0, cy + 3); g.lineTo(x1, H - wy - 1.5);
  }
  g.stroke();

  // Tyres: slightly wider at the rear.
  rrect(42, 0.8, 9, 4.8, 1.4, TYRE);
  rrect(42, H - 5.6, 9, 4.8, 1.4, TYRE);
  rrect(7, 0, 10.5, 5.8, 1.6, TYRE);
  rrect(7, H - 5.8, 10.5, 5.8, 1.6, TYRE);
  g.fillStyle = "rgba(255,255,255,0.10)";
  for (const [x, y, w] of [[43, 1.4, 7], [43, H - 2.2, 7], [8, 0.6, 8.5], [8, H - 1.4, 8.5]]) g.fillRect(x, y, w, 0.8);

  // Front wing with endplates, and the nose.
  rrect(56, 2.4, 4.2, H - 4.8, 1, DARK);
  rrect(57.2, 3, 2.4, H - 6, 0.8, RED);
  rrect(55.5, 1.8, 5, 1.6, 0.6, WHITE);
  rrect(55.5, H - 3.4, 5, 1.6, 0.6, WHITE);
  poly([[36, cy - 3.2], [57, cy - 1.4], [58.5, cy], [57, cy + 1.4], [36, cy + 3.2]], RED);
  poly([[44, cy - 0.7], [57.5, cy - 0.3], [57.5, cy + 0.3], [44, cy + 0.7]], WHITE);

  // Sidepods and floor.
  poly([[11, cy - 8.5], [30, cy - 8], [35, cy - 4.5], [35, cy + 4.5], [30, cy + 8], [11, cy + 8.5], [8, cy + 5], [8, cy - 5]], DARK);
  poly([[14, cy - 7.4], [29, cy - 7], [33, cy - 4], [33, cy + 4], [29, cy + 7], [14, cy + 7.4], [11, cy + 4], [11, cy - 4]], RED);
  // Engine cover tapering to the rear, with a white stripe.
  poly([[5, cy - 2.4], [24, cy - 4.4], [36, cy - 3.4], [36, cy + 3.4], [24, cy + 4.4], [5, cy + 2.4]], RED);
  poly([[6, cy - 0.6], [34, cy - 0.9], [34, cy + 0.9], [6, cy + 0.6]], WHITE);

  // Cockpit, helmet and halo.
  g.fillStyle = "#050506";
  g.beginPath();
  g.ellipse(31.5, cy, 4.6, 2.5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffd21f";
  g.beginPath();
  g.arc(30.6, cy, 1.9, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#3a3b40";
  g.lineWidth = 1.1;
  g.beginPath();
  g.ellipse(31.5, cy, 4.2, 2.9, 0, -Math.PI * 0.62, Math.PI * 0.62);
  g.moveTo(35.7, cy);
  g.lineTo(38.6, cy);
  g.stroke();

  // Rear wing.
  rrect(0.6, 3.4, 4.2, H - 6.8, 0.8, DARK);
  rrect(1.2, 4.2, 2.6, H - 8.4, 0.6, RED);
  rrect(0.4, 3, 1.4, H - 6, 0.5, WHITE);
  return { c, w: W, h: H };
}

/* -------------------------------------------------------------------------- */
/* track: a night race circuit (REBOUND)                                       */
/* -------------------------------------------------------------------------- */

// An original circuit: long start straight, a tight hairpin, esses and a chicane.
const CIRCUIT: [number, number][] = [
  [0.2, 0.8], [0.45, 0.82], [0.66, 0.8], [0.8, 0.74], [0.85, 0.62], [0.79, 0.52], [0.87, 0.4], [0.88, 0.24],
  [0.8, 0.14], [0.7, 0.18], [0.66, 0.3], [0.55, 0.38], [0.42, 0.33], [0.3, 0.18], [0.17, 0.17], [0.1, 0.3],
  [0.15, 0.42], [0.09, 0.52], [0.1, 0.68],
];
const TEAM_COLORS = ["#e10600", "#ff8000", "#00d2be", "#1e41ff", "#00665e", "#38b6ff", "#6692ff", "#f0f0f0", "#22c55e", "#005aff"];

function track(w: number, h: number, dpr: number): Scene {
  const portrait = h > w * 1.1;
  // Wide screens: the circuit takes the right side, clear of the hero copy.
  const x0 = w >= 1024 ? 0.44 : 0.04;
  const xs = w >= 1024 ? 0.54 : 0.92;
  const map = ([u, v]: [number, number]): [number, number] =>
    portrait ? [w * 0.08 + (1 - v) * w * 0.84, h * 0.06 + u * h * 0.88] : [w * (x0 + u * xs), h * 0.07 + v * h * 0.86];
  const ctrl = CIRCUIT.map(map);

  // Closed Catmull-Rom spline sampled densely, with cumulative length.
  const pts: [number, number][] = [];
  const N = ctrl.length;
  const SUB = 48;
  for (let i = 0; i < N; i++) {
    const p0 = ctrl[(i - 1 + N) % N];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % N];
    const p3 = ctrl[(i + 2) % N];
    for (let k = 0; k < SUB; k++) {
      const t = k / SUB;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const M = pts.length;
  const cum = new Float32Array(M + 1);
  for (let i = 1; i <= M; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i % M][0] - pts[i - 1][0], pts[i % M][1] - pts[i - 1][1]);
  const L = cum[M];

  // Signed curvature per sample, lightly smoothed; drives kerbs, corner labels and car speed.
  const curv = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const a = pts[(i - 3 + M) % M];
    const b = pts[i];
    const c = pts[(i + 3) % M];
    const v1x = b[0] - a[0], v1y = b[1] - a[1], v2x = c[0] - b[0], v2y = c[1] - b[1];
    const cross = v1x * v2y - v1y * v2x;
    const len = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y) * Math.hypot(c[0] - a[0], c[1] - a[1]);
    curv[i] = len ? (2 * cross) / len : 0;
  }
  const smooth = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    let sum = 0;
    for (let k = -8; k <= 8; k++) sum += curv[(i + k + M) % M];
    smooth[i] = sum / 17;
  }
  const kmax = Math.max(...Array.from(smooth, Math.abs));
  // Braking: speed looks ahead, so cars slow before the corner, not in it.
  const speed = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    let k = 0;
    for (let a = 0; a < 40; a += 4) k = Math.max(k, Math.abs(smooth[(i + a) % M]) * (1 - a / 60));
    speed[i] = 0.32 + 0.68 * (1 - Math.min(1, k / (kmax * 0.85)));
  }

  const width = Math.max(14, Math.min(w, h) / 34);
  const still = offscreen(w, h, dpr);
  const g = still.g;
  const path = () => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  };
  g.lineJoin = "round";
  // Track edges: stroke wide, then cut the middle out.
  path();
  g.strokeStyle = "rgba(255, 255, 255, 0.13)";
  g.lineWidth = width + 3;
  g.stroke();
  g.globalCompositeOperation = "destination-out";
  g.lineWidth = width;
  g.stroke();
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = "rgba(255, 255, 255, 0.022)";
  g.stroke();

  // Kerbs on the outside of the tightest corners.
  const normal = (i: number): [number, number] => {
    const a = pts[(i - 1 + M) % M];
    const b = pts[(i + 1) % M];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  g.lineWidth = 3.2;
  g.lineCap = "butt";
  for (let i = 0; i < M; i += 2) {
    if (Math.abs(smooth[i]) < kmax * 0.42) continue;
    const [nx, ny] = normal(i);
    const side = smooth[i] > 0 ? -1 : 1;
    const off = (width / 2 + 2.2) * side;
    const j = (i + 2) % M;
    const [nx2, ny2] = normal(j);
    g.strokeStyle = (i / 2) % 2 === 0 ? "rgba(225, 6, 0, 0.55)" : "rgba(244, 244, 242, 0.42)";
    g.beginPath();
    g.moveTo(pts[i][0] + nx * off, pts[i][1] + ny * off);
    g.lineTo(pts[j][0] + nx2 * off, pts[j][1] + ny2 * off);
    g.stroke();
  }

  // Corner numbers at curvature peaks.
  g.font = "600 10px 'JetBrains Mono', monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let turn = 0;
  let lastPeak = -999;
  for (let i = 0; i < M; i++) {
    const k = Math.abs(smooth[i]);
    if (k < kmax * 0.5) continue;
    let peak = true;
    for (let d = -20; d <= 20 && peak; d++) if (Math.abs(smooth[(i + d + M) % M]) > k) peak = false;
    if (!peak || i - lastPeak < 40) continue;
    lastPeak = i;
    turn += 1;
    const [nx, ny] = normal(i);
    const side = smooth[i] > 0 ? -1 : 1;
    const off = (width / 2 + 16) * side;
    g.fillStyle = "rgba(244, 244, 242, 0.34)";
    g.fillText(`T${turn}`, pts[i][0] + nx * off, pts[i][1] + ny * off);
  }

  // Sector lines and the chequered start/finish.
  const across = (i: number, color: string, label: string) => {
    const [nx, ny] = normal(i);
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(pts[i][0] - nx * (width / 2 + 5), pts[i][1] - ny * (width / 2 + 5));
    g.lineTo(pts[i][0] + nx * (width / 2 + 5), pts[i][1] + ny * (width / 2 + 5));
    g.stroke();
    g.fillStyle = color;
    g.fillText(label, pts[i][0] - nx * (width / 2 + 16), pts[i][1] - ny * (width / 2 + 16));
  };
  const at = (frac: number) => {
    let i = 0;
    while (i < M && cum[i] < frac * L) i++;
    return i % M;
  };
  across(at(1 / 3), "rgba(255, 210, 31, 0.5)", "S2");
  across(at(2 / 3), "rgba(169, 112, 255, 0.55)", "S3");
  {
    const i = 0;
    const [nx, ny] = normal(i);
    const a = Math.atan2(ny, nx);
    const cell = width / 5;
    g.save();
    g.translate(pts[i][0], pts[i][1]);
    g.rotate(a);
    for (let r = -2.5; r < 2.5; r++)
      for (let c = 0; c < 2; c++) {
        g.fillStyle = (r + 2.5 + c) % 2 === 0 ? "rgba(244, 244, 242, 0.5)" : "rgba(0, 0, 0, 0.5)";
        g.fillRect(r * cell, (c - 1) * cell, cell, cell);
      }
    g.restore();
  }

  // Cars: one pair per team, spread round the lap.
  const r = rng(44);
  const lap = 16; // seconds for a lap at full speed scale
  const cars = Array.from({ length: 20 }, (_, i) => ({
    s: ((i * 0.047 + r() * 0.01) % 1) * L,
    pace: 0.94 + r() * 0.1,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    idx: 0,
  }));
  for (const c of cars) while (c.idx < M && cum[c.idx + 1] < c.s) c.idx++;

  // The hero: one proper F1 car lapping the circuit, sized to the track.
  const car = f1CarSprite();
  const carLen = Math.max(36, Math.min(66, width * 2.3));
  const carWid = (carLen * car.h) / car.w;
  car.c.className = "track-car";
  car.c.style.width = `${carLen}px`;
  car.c.style.height = `${carWid}px`;
  const hero = { s: 0, idx: 0, angle: 0, ready: false };
  const heading = (i: number) => {
    const a = pts[(i - 5 + M) % M];
    const b = pts[(i + 5) % M];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };

  return {
    parallax: false,
    overlay: car.c,
    still(ctx) {
      ctx.drawImage(still.c, 0, 0, w, h);
    },
    motion(ctx, f) {
      ctx.lineCap = "round";
      for (const c of cars) {
        const v = (L / lap) * speed[c.idx] * c.pace * (1 + f.boost * 0.15);
        c.s += v * f.dt;
        if (c.s >= L) {
          c.s -= L;
          c.idx = 0;
        }
        while (c.idx < M - 1 && cum[c.idx + 1] < c.s) c.idx++;
        // Light trail: longer at speed, fading in steps.
        const trail = Math.round(10 + speed[c.idx] * 34);
        const SEG = 4;
        for (let k = 0; k < SEG; k++) {
          ctx.strokeStyle = c.color;
          ctx.globalAlpha = 0.5 * (1 - k / SEG);
          ctx.lineWidth = 2.4 - k * 0.4;
          ctx.beginPath();
          const from = c.idx - Math.round((trail * k) / SEG);
          const to = c.idx - Math.round((trail * (k + 1)) / SEG);
          for (let j = from; j >= to; j--) {
            const p = pts[(j + M) % M];
            if (j === from) ctx.moveTo(p[0], p[1]);
            else ctx.lineTo(p[0], p[1]);
          }
          ctx.stroke();
        }
        const p = pts[c.idx];
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Hero car: brakes for corners (same speed profile), turns with the track.
      const hv = (L / lap) * 0.92 * speed[hero.idx] * (1 + f.boost * 0.15);
      hero.s += hv * f.dt;
      if (hero.s >= L) {
        hero.s -= L;
        hero.idx = 0;
      }
      while (hero.idx < M - 1 && cum[hero.idx + 1] < hero.s) hero.idx++;
      const i0 = hero.idx;
      const i1 = (i0 + 1) % M;
      const seg = cum[i0 + 1] - cum[i0] || 1;
      const u = Math.min(1, Math.max(0, (hero.s - cum[i0]) / seg));
      const hx = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * u;
      const hy = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * u;
      const target = heading(i0);
      if (!hero.ready) {
        hero.angle = target;
        hero.ready = true;
      } else {
        let d = target - hero.angle;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        hero.angle += d * Math.min(1, f.dt * 12);
      }

      // Red light trail behind it, longer on the straights.
      const htrail = Math.round(16 + speed[i0] * 50);
      for (let k = 0; k < 5; k++) {
        ctx.strokeStyle = "#ff2a1f";
        ctx.globalAlpha = 0.55 * (1 - k / 5);
        ctx.lineWidth = 4 - k * 0.6;
        ctx.beginPath();
        const from = i0 - Math.round((htrail * k) / 5) - 4;
        const to = i0 - Math.round((htrail * (k + 1)) / 5) - 4;
        for (let j = from; j >= to; j--) {
          const p = pts[(j + M) % M];
          if (j === from) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(hero.angle);
      // Glow and shadow under the car (the car itself is the overlay element).
      ctx.fillStyle = "rgba(225, 6, 0, 0.12)";
      ctx.beginPath();
      ctx.ellipse(0, 0, carLen * 0.75, carWid * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      ctx.beginPath();
      ctx.ellipse(1.5, 2, carLen * 0.48, carWid * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      car.c.style.transform = `translate3d(${hx - carLen / 2}px, ${hy - carWid / 2}px, 0) rotate(${hero.angle}rad)`;
      // Rear light, blinking.
      if (Math.floor(f.t * 4) % 2 === 0) {
        ctx.fillStyle = "rgba(255, 40, 30, 0.95)";
        ctx.fillRect(-carLen / 2 - 1.5, -1.2, 2.2, 2.4);
        ctx.fillStyle = "rgba(255, 40, 30, 0.25)";
        ctx.beginPath();
        ctx.arc(-carLen / 2 - 1, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };
}

const SCENES = { gateway, terrain, circuit, signal, track };

/* -------------------------------------------------------------------------- */
/* Component                                                                   */
/* -------------------------------------------------------------------------- */

export const Backdrop: React.FC<{ scene: BackdropScene }> = ({ scene }) => {
  const stillRef = useRef<HTMLCanvasElement>(null);
  const motionRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const still = stillRef.current;
    const motion = motionRef.current;
    const sctx = still?.getContext("2d");
    const mctx = motion?.getContext("2d");
    if (!still || !motion || !sctx || !mctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let mdpr = 1;
    let current: Scene | null = null;
    let frame = 0;
    let last = 0;
    let lastDraw = 0;
    let lastScroll = window.scrollY;
    let boost = 0;
    const start = performance.now();

    const frameAt = (now: number, dt: number): Frame => {
      const scroll = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const vel = Math.abs(scroll - lastScroll) / Math.max(dt, 1 / 120);
      lastScroll = scroll;
      boost = Math.max(boost * Math.pow(0.04, dt), Math.min(5, vel / 350));
      // rAF timestamps can predate `start` by a frame, so clamp to keep radii positive.
      return { t: Math.max(0, (now - start) / 1000), dt, scroll: reduce ? 0 : scroll, progress: reduce ? 0 : Math.min(1, scroll / max), boost: reduce ? 0 : boost };
    };

    const paintStill = (f: Frame) => {
      if (!current) return;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.clearRect(0, 0, w, h);
      current.still(sctx, f);
    };
    const paintMotion = (f: Frame) => {
      if (!current?.motion) return;
      mctx.setTransform(mdpr, 0, 0, mdpr, 0, 0);
      mctx.clearRect(0, 0, w, h);
      current.motion(mctx, f);
    };

    const build = () => {
      const rect = still.getBoundingClientRect();
      const nw = Math.max(1, Math.round(rect.width));
      const nh = Math.max(1, Math.round(rect.height));
      // Ignore small height changes (mobile address bar) to avoid rebuilding.
      if (current && nw === w && Math.abs(nh - h) < 140) return;
      w = nw;
      h = nh;
      // Faint backdrop lines don't need full retina density, and the small moving
      // marks need even less: fewer pixels is the main cost on machines without a GPU.
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      mdpr = Math.min(window.devicePixelRatio || 1, 1);
      still.width = Math.ceil(w * dpr);
      still.height = Math.ceil(h * dpr);
      motion.width = Math.ceil(w * mdpr);
      motion.height = Math.ceil(h * mdpr);
      current?.overlay?.remove();
      current = SCENES[scene](w, h, dpr);
      if (current.overlay) still.parentElement?.appendChild(current.overlay);
      const f = frameAt(performance.now(), 0);
      paintStill(f);
      paintMotion(f);
    };

    const draw = (now: number, withStill: boolean) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      lastDraw = now;
      const f = frameAt(now, dt);
      if (withStill) paintStill(f);
      paintMotion(f);
    };
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - lastDraw < 31) return; // ~30 fps is plenty for a backdrop
      draw(now, false);
    };
    const play = () => {
      if (reduce || frame || document.hidden || !current?.motion) return;
      last = 0;
      frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // Parallax scenes repaint both layers together (at most once per frame) while
    // the page scrolls, so moving marks stay locked to the lanes they travel on.
    let scrollQueued = 0;
    const onScroll = () => {
      if (reduce || !current?.parallax || scrollQueued) return;
      scrollQueued = requestAnimationFrame((now) => {
        scrollQueued = 0;
        draw(now, true);
      });
    };

    build();
    still.classList.add("is-ready");
    motion.classList.add("is-ready");
    play();

    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        build();
        play();
      }, 150);
    };
    const onVis = () => (document.hidden ? stop() : play());
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    // Fonts used for map labels may arrive after the first draw.
    void document.fonts?.ready.then(() => {
      current?.overlay?.remove();
      current = null;
      build();
    });

    return () => {
      stop();
      current?.overlay?.remove();
      cancelAnimationFrame(scrollQueued);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [scene]);

  return (
    <React.Fragment key={scene}>
      <canvas ref={stillRef} aria-hidden="true" className="backdrop-canvas" />
      <canvas ref={motionRef} aria-hidden="true" className="backdrop-canvas" />
    </React.Fragment>
  );
};
