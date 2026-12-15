import React, { useEffect, useRef } from "react";

/**
 * Full-page backdrop: one fixed canvas behind every page, with a scene chosen
 * per route so each page has its own character.
 *
 *   gateway  (Home)     request packets streaming along fibre lanes; scrolling speeds the traffic up
 *   terrain  (About)    a topographic map you fly over as you scroll, with a lat/long graticule
 *   circuit  (Projects) a blueprint grid with circuit traces, pulses and a slow scan beam
 *   signal   (Contact)  radar rings, a rotating sweep and waveforms
 *
 * Cost control: static geometry is pre-rendered to offscreen canvases on resize and
 * blitted to a "still" canvas only when the page scrolls. A second "motion" canvas,
 * at lower pixel density, holds only the moving marks and is the only thing redrawn
 * every frame (capped at ~30 fps). The loop stops while the tab is hidden, the terrain
 * scene has no loop at all, and reduced motion draws a single still frame.
 */

export type BackdropScene = "gateway" | "terrain" | "circuit" | "signal";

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

const SCENES = { gateway, terrain, circuit, signal };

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
      current = SCENES[scene](w, h, dpr);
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
      current = null;
      build();
    });

    return () => {
      stop();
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
