import React, { useEffect, useRef } from "react";

/**
 * Emerald sorcery around a block: a crackling energy border, forked sparks that
 * leap off it, and embers rising from the bottom. Reads its size from the parent
 * (which must be `position: relative`). Runs at ~30 fps only while on screen and
 * the tab is visible; reduced motion draws one still frame. Pointer proximity
 * makes the energy surge.
 */
export const EldritchAura: React.FC<{ radius?: number }> = ({ radius = 28 }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    const host = root?.parentElement;
    if (!root || !host) return;
    // Everything is drawn along the border and the bottom edge, so instead of one
    // canvas the size of the whole block, four edge strips hold it: about a third
    // of the pixels to clear and composite each frame.
    const strips = [0, 1, 2, 3].map(() => {
      const c = document.createElement("canvas");
      c.style.position = "absolute";
      root.appendChild(c);
      return { c, g: c.getContext("2d")!, x: 0, y: 0, w: 0, h: 0 };
    });
    let ctx = strips[0].g;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const PAD = 28; // the canvas overhangs the block so the glow can spill out
    // Phones get half the embers and 20 fps.
    const small = window.matchMedia("(max-width: 767px)").matches;
    const EMBERS = small ? 22 : 46;
    const FRAME_MS = small ? 49 : 41;

    let w = 0;
    let h = 0;
    let per: { x: number; y: number; nx: number; ny: number }[] = [];
    let frame = 0;
    let last = 0;
    let visible = false;
    let surge = 0;
    let surgeTarget = 0;
    const start = performance.now();
    const embers: { x: number; y: number; vy: number; vx: number; life: number; max: number; r: number }[] = [];
    const bolts: { pts: [number, number][]; born: number }[] = [];

    // Points round a rounded rectangle, each with an outward normal.
    const build = () => {
      const r = host.getBoundingClientRect();
      w = Math.round(r.width) + PAD * 2;
      h = Math.round(r.height) + PAD * 2;
      // DPR 1: soft, glowing strokes don't need retina pixels.
      const band = PAD + 84;
      const bottom = Math.min(h, PAD + 300);
      const rects = [
        [0, 0, w, band],
        [0, h - bottom, w, bottom],
        [0, band, band, Math.max(1, h - band - bottom)],
        [w - band, band, band, Math.max(1, h - band - bottom)],
      ];
      strips.forEach((st, i) => {
        const [x, y, sw, sh] = rects[i];
        Object.assign(st, { x, y, w: sw, h: sh });
        st.c.width = sw;
        st.c.height = sh;
        st.c.style.left = `${x}px`;
        st.c.style.top = `${y}px`;
        st.c.style.width = `${sw}px`;
        st.c.style.height = `${sh}px`;
      });
      const x0 = PAD + 6;
      const y0 = PAD + 6;
      const x1 = w - PAD - 6;
      const y1 = h - PAD - 6;
      const rr = Math.min(radius, (x1 - x0) / 2, (y1 - y0) / 2);
      per = [];
      const step = 9;
      const line = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => {
        const len = Math.hypot(bx - ax, by - ay);
        for (let d = 0; d < len; d += step) per.push({ x: ax + ((bx - ax) * d) / len, y: ay + ((by - ay) * d) / len, nx, ny });
      };
      const arc = (cx: number, cy: number, a0: number) => {
        for (let a = 0; a < Math.PI / 2; a += step / rr) {
          const t = a0 + a;
          per.push({ x: cx + Math.cos(t) * rr, y: cy + Math.sin(t) * rr, nx: Math.cos(t), ny: Math.sin(t) });
        }
      };
      line(x0 + rr, y0, x1 - rr, y0, 0, -1);
      arc(x1 - rr, y0 + rr, -Math.PI / 2);
      line(x1, y0 + rr, x1, y1 - rr, 1, 0);
      arc(x1 - rr, y1 - rr, 0);
      line(x1 - rr, y1, x0 + rr, y1, 0, 1);
      arc(x0 + rr, y1 - rr, Math.PI / 2);
      line(x0, y1 - rr, x0, y0 + rr, -1, 0);
      arc(x0 + rr, y0 + rr, Math.PI);
    };

    const noise = (i: number, t: number, k: number) =>
      Math.sin(i * 0.31 + t * 5.3 * k) * 0.5 + Math.sin(i * 0.093 - t * 2.1) * 0.35 + Math.sin(i * 1.7 + t * 13 * k) * 0.15;

    const strand = (t: number, k: number, amp: number) => {
      ctx.beginPath();
      per.forEach((p, i) => {
        const o = noise(i, t, k) * amp;
        const x = p.x + p.nx * o;
        const y = p.y + p.ny * o;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.closePath();
    };

    const spawnBolt = (now: number) => {
      const p = per[Math.floor(Math.random() * per.length)];
      const pts: [number, number][] = [[p.x, p.y]];
      let x = p.x;
      let y = p.y;
      const len = 26 + Math.random() * 40;
      const dir = Math.random() < 0.7 ? 1 : -1;
      for (let s = 0; s < 6; s++) {
        x += (p.nx * dir * len) / 6 + (Math.random() - 0.5) * 10;
        y += (p.ny * dir * len) / 6 + (Math.random() - 0.5) * 10;
        pts.push([x, y]);
      }
      bolts.push({ pts, born: now });
    };

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const dt = last ? Math.min(0.06, (now - last) / 1000) : 0.04;
      last = now;
      surge += (surgeTarget - surge) * Math.min(1, dt * 4);
      if (!reduce) step(now, t, dt);
      for (const st of strips) {
        ctx = st.g;
        ctx.setTransform(1, 0, 0, 1, -st.x, -st.y);
        ctx.clearRect(st.x, st.y, st.w, st.h);
        render(now, t);
      }
    };

    // Advance sparks and embers once per frame (drawing happens once per strip).
    const step = (now: number, t: number, dt: number) => {
      if (Math.random() < dt * (1.6 + surge * 5)) spawnBolt(now);
      for (let i = bolts.length - 1; i >= 0; i--) if (now - bolts[i].born > 180) bolts.splice(i, 1);
      while (embers.length < EMBERS) {
        const max = 1.6 + Math.random() * 2.2;
        embers.push({ x: PAD + Math.random() * (w - PAD * 2), y: h - PAD - Math.random() * 30, vy: -(18 + Math.random() * 46), vx: (Math.random() - 0.5) * 10, life: Math.random() * max, max, r: 0.8 + Math.random() * 1.8 });
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += dt;
        if (e.life >= e.max) {
          embers.splice(i, 1);
          continue;
        }
        e.y += e.vy * dt;
        e.x += (e.vx + Math.sin(t * 2 + i) * 8) * dt;
      }
    };

    const render = (now: number, t: number) => {
      const amp = 3.2 + surge * 4;
      ctx.lineJoin = "round";
      ctx.globalCompositeOperation = "lighter";

      // Energy border: a wide haze, then two crackling strands with a bright core.
      strand(t, 0.6, amp * 0.6);
      ctx.strokeStyle = `rgba(30, 220, 90, ${0.1 + surge * 0.06})`;
      ctx.lineWidth = 14;
      ctx.stroke();
      strand(t, 1, amp);
      ctx.strokeStyle = "rgba(70, 255, 120, 0.35)";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.strokeStyle = "rgba(200, 255, 210, 0.85)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      strand(t + 7.3, 1.4, amp * 1.3);
      ctx.strokeStyle = `rgba(90, 255, 140, ${0.22 + surge * 0.2})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      if (!reduce) {
        // Forked sparks leaping off the border.
        for (const b of bolts) {
          const age = Math.min(1, (now - b.born) / 180);
          ctx.beginPath();
          b.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.strokeStyle = `rgba(60, 255, 120, ${0.35 * (1 - age)})`;
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.strokeStyle = `rgba(220, 255, 225, ${0.9 * (1 - age)})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Embers rising from the bottom edge and drifting.
        for (let i = 0; i < embers.length; i++) {
          const e = embers[i];
          const a = Math.sin((e.life / e.max) * Math.PI) * (0.55 + 0.45 * Math.sin(t * 20 + i));
          ctx.fillStyle = `rgba(80, 255, 130, ${0.22 * a})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(225, 255, 230, ${a})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return; // ~24 fps (20 on phones): crackle reads fine at that rate
      draw(now);
    };
    const play = () => {
      if (reduce || frame || !visible || document.hidden) return;
      last = 0;
      frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    build();
    draw(performance.now());

    const ro = new ResizeObserver(() => {
      build();
      if (!frame) draw(performance.now());
    });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) play();
      else stop();
    });
    io.observe(host);
    const onVis = () => (document.hidden ? stop() : play());
    document.addEventListener("visibilitychange", onVis);
    // The energy surges as the pointer comes near the block.
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      surgeTarget = Math.max(0, 1 - Math.hypot(dx, dy) / 160);
    };
    if (!reduce) window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      stop();
      strips.forEach((st) => st.c.remove());
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
    };
  }, [radius]);

  return <div ref={ref} aria-hidden="true" className="pointer-events-none absolute -left-7 -top-7 z-0" />;
};
