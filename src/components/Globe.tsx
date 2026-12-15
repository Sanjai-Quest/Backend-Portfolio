import React, { useEffect, useRef } from "react";
import { LAND_B64, LAND_H, LAND_W } from "../data/landmask";

/**
 * Hero globe: a dotted Earth swaying slowly, with requests arcing out of
 * Chennai to the world's cloud regions.
 *
 * Cost control: dots are bucketed into a handful of opacity levels so a frame
 * is ~10 fills, the sphere glow is pre-rendered once per resize, DPR is capped,
 * and the loop only runs while the canvas is on screen and the tab is visible.
 * Reduced motion draws one still frame.
 */

type Vec = [number, number, number];

const HUB = { name: "CHENNAI", lat: 13.08, lon: 80.27 };
const REGIONS = [
  { lat: 1.35, lon: 103.82 }, // Singapore
  { lat: 35.68, lon: 139.69 }, // Tokyo
  { lat: -33.87, lon: 151.21 }, // Sydney
  { lat: 25.2, lon: 55.27 }, // Dubai
  { lat: 50.11, lon: 8.68 }, // Frankfurt
  { lat: 51.5, lon: -0.12 }, // London
  { lat: 40.71, lon: -74.0 }, // New York
  { lat: 37.77, lon: -122.42 }, // San Francisco
  { lat: -23.55, lon: -46.63 }, // São Paulo
  { lat: 19.07, lon: 72.88 }, // Mumbai
];

const RAD = Math.PI / 180;
const TILT = -18 * RAD;
// The globe sways gently instead of spinning a full turn, so Chennai stays in
// the open space to the upper left of the hero photos.
const FACE = -60 * RAD; // where Chennai sits relative to the front meridian
const SWAY = 14 * RAD;
const SWAY_SPEED = (2 * Math.PI) / 46; // one full sway every 46 s
const LEVELS = 7;

const unit = (lat: number, lon: number): Vec => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];

function decodeLand(): Float32Array {
  const bytes = Uint8Array.from(atob(LAND_B64), (c) => c.charCodeAt(0));
  const pts: number[] = [];
  for (let r = 0; r < LAND_H; r++) {
    const lat = 90 - (r + 0.5) * (180 / LAND_H);
    // Thin rows toward the poles so dot density stays even on the sphere.
    const stride = Math.max(1, Math.round(1 / Math.cos(lat * RAD)));
    for (let c = 0; c < LAND_W; c++) {
      const i = r * LAND_W + c;
      if (!(bytes[i >> 3] & (1 << (7 - (i & 7))))) continue;
      if ((c + r) % stride !== 0) continue;
      const lon = -180 + (c + 0.5) * (360 / LAND_W);
      pts.push(...unit(lat, lon));
    }
  }
  return new Float32Array(pts);
}

/** Great-circle interpolation lifted off the surface, so arcs read as flights. */
function arcPoints(a: Vec, b: Vec, steps = 48): Vec[] {
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  const s = Math.sin(omega) || 1;
  const lift = 0.08 + omega * 0.16;
  const out: Vec[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const k0 = Math.sin((1 - t) * omega) / s;
    const k1 = Math.sin(t * omega) / s;
    const h = 1 + lift * Math.sin(Math.PI * t);
    out.push([(a[0] * k0 + b[0] * k1) * h, (a[1] * k0 + b[1] * k1) * h, (a[2] * k0 + b[2] * k1) * h]);
  }
  return out;
}

export const Globe: React.FC<{ className?: string }> = ({ className = "" }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const land = decodeLand();
    const hub = unit(HUB.lat, HUB.lon);
    const arcs = REGIONS.map((r, i) => ({
      pts: arcPoints(hub, unit(r.lat, r.lon)),
      end: unit(r.lat, r.lon),
      period: 3.2 + (i % 4) * 0.7,
      phase: i * 0.83,
    }));

    let w = 0;
    let h = 0;
    let dpr = 1;
    let R = 0;
    let cx = 0;
    let cy = 0;
    const glow = glowRef.current;
    let frame = 0;
    let visible = false;
    let start = 0;
    const cosT = Math.cos(TILT);
    const sinT = Math.sin(TILT);

    const baseRot = -HUB.lon * RAD + FACE;

    const project = (v: Vec, cr: number, sr: number): [number, number, number] => {
      const x = v[0] * cr + v[2] * sr;
      const z = v[2] * cr - v[0] * sr;
      const y2 = v[1] * cosT - z * sinT;
      const z2 = v[1] * sinT + z * cosT;
      return [cx + R * x, cy - R * y2, z2];
    };

    // The halo and the globe body never change, so they live on their own canvas
    // underneath and are painted once per resize, not every frame.
    const renderGlow = () => {
      if (!glow) return;
      glow.width = Math.ceil(w * dpr);
      glow.height = Math.ceil(h * dpr);
      const g = glow.getContext("2d")!;
      g.scale(dpr, dpr);
      const halo = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 1.35);
      halo.addColorStop(0, "rgba(183, 209, 141, 0.10)");
      halo.addColorStop(0.55, "rgba(183, 209, 141, 0.05)");
      halo.addColorStop(1, "rgba(183, 209, 141, 0)");
      g.fillStyle = halo;
      g.fillRect(0, 0, w, h);
      const body = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, "rgba(34, 46, 37, 0.85)");
      body.addColorStop(1, "rgba(10, 14, 11, 0.92)");
      g.fillStyle = body;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(183, 209, 141, 0.22)";
      g.lineWidth = 1;
      g.stroke();
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      R = (Math.min(w, h) / 2) * 0.86;
      cx = w / 2;
      cy = h / 2;
      renderGlow();
      draw(reduce ? 0 : (performance.now() - start) / 1000);
    };

    const buckets: Path2D[] = [];

    const draw = (t: number) => {
      const rot = baseRot + SWAY * Math.sin(t * SWAY_SPEED);
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Land dots, bucketed by depth.
      for (let i = 0; i < LEVELS; i++) buckets[i] = new Path2D();
      const size = Math.max(1.3, R / 185);
      for (let i = 0; i < land.length; i += 3) {
        const x = land[i] * cr + land[i + 2] * sr;
        const z = land[i + 2] * cr - land[i] * sr;
        const y = land[i + 1];
        const z2 = y * sinT + z * cosT;
        if (z2 <= 0.02) continue;
        const y2 = y * cosT - z * sinT;
        const level = Math.min(LEVELS - 1, Math.floor(z2 * LEVELS));
        buckets[level].rect(cx + R * x - size / 2, cy - R * y2 - size / 2, size, size);
      }
      for (let i = 0; i < LEVELS; i++) {
        ctx.fillStyle = `rgba(183, 209, 141, ${0.14 + (i / (LEVELS - 1)) * 0.76})`;
        ctx.fill(buckets[i]);
      }

      // Arcs out of Chennai.
      ctx.lineWidth = 1.1;
      for (const arc of arcs) {
        const proj = arc.pts.map((p) => project(p, cr, sr));
        ctx.strokeStyle = "rgba(183, 209, 141, 0.16)";
        ctx.beginPath();
        let pen = false;
        for (const [x, y, z] of proj) {
          if (z < -0.05) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          pen = true;
        }
        ctx.stroke();

        // Packet + trail travelling hub → region.
        const cycle = ((t + arc.phase) % arc.period) / arc.period;
        if (cycle < 0.75) {
          const head = cycle / 0.75;
          const hi = Math.floor(head * (proj.length - 1));
          for (let k = 0; k < 10; k++) {
            const idx = hi - k;
            if (idx < 1) break;
            const [x0, y0, z0] = proj[idx - 1];
            const [x1, y1, z1] = proj[idx];
            if (z0 < -0.05 || z1 < -0.05) continue;
            ctx.strokeStyle = `rgba(214, 236, 178, ${0.85 * (1 - k / 10)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          }
          ctx.lineWidth = 1.1;
        }

        const [ex, ey, ez] = project(arc.end, cr, sr);
        if (ez > 0) {
          ctx.fillStyle = `rgba(143, 191, 232, ${0.35 + ez * 0.55})`;
          ctx.beginPath();
          ctx.arc(ex, ey, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Hub.
      const [hx, hy, hz] = project(hub, cr, sr);
      if (hz > 0) {
        const pulse = reduce ? 0.5 : (t % 2) / 2;
        ctx.strokeStyle = `rgba(183, 209, 141, ${0.7 * (1 - pulse)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(hx, hy, 4 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#d6ecb2";
        ctx.beginPath();
        ctx.arc(hx, hy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = Math.min(1, hz * 2);
        ctx.font = "600 10px 'JetBrains Mono', monospace";
        ctx.fillStyle = "rgba(238, 243, 234, 0.85)";
        ctx.textAlign = "right";
        ctx.fillText(HUB.name, hx - 9, hy - 7);
        ctx.textAlign = "left";
        ctx.globalAlpha = 1;
      }
    };

    // The globe turns slowly, so ~30 fps looks identical and halves the work.
    let lastDraw = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - lastDraw < 31) return;
      lastDraw = now;
      draw((now - start) / 1000);
    };
    const play = () => {
      if (reduce || frame || !visible || document.hidden) return;
      frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    start = performance.now();
    let resizeTimer: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 100);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) play();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : play());
    document.addEventListener("visibilitychange", onVis);
    resize();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      clearTimeout(resizeTimer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div aria-hidden="true" className={`pointer-events-none relative h-full w-full ${className}`}>
      <canvas ref={glowRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
