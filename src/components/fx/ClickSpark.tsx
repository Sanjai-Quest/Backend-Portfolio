import React, { useEffect } from "react";

/**
 * Sparks burst from every click (after ReactBits' Click Spark). One fixed canvas,
 * and its animation loop only runs while sparks are alive, so it costs nothing at
 * rest. Off for reduced motion and for clicks inside form fields.
 */
export const ClickSpark: React.FC = () => {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let canvas: HTMLCanvasElement | null = null;
    let ctx: CanvasRenderingContext2D | null = null;
    let frame = 0;
    let dpr = 1;
    const sparks: { x: number; y: number; a: number; t0: number; color: string }[] = [];
    const LIFE = 420;
    const COUNT = 8;
    const RADIUS = 22;

    const ensure = () => {
      if (canvas) return;
      canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90";
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      size();
    };
    const size = () => {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
    };

    const draw = (now: number) => {
      if (!ctx || !canvas) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.lineCap = "round";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const p = (now - s.t0) / LIFE;
        if (p >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        const e = 1 - Math.pow(1 - p, 3);
        const d = e * RADIUS;
        const len = 9 * (1 - e);
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(s.a) * d, s.y + Math.sin(s.a) * d);
        ctx.lineTo(s.x + Math.cos(s.a) * (d + len), s.y + Math.sin(s.a) * (d + len));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      frame = sparks.length ? requestAnimationFrame(draw) : 0;
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      ensure();
      if (!canvas) return;
      const f1 = target?.closest(".f1");
      const color = f1 ? "#ff3b30" : getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim() || "#b7d18d";
      const now = performance.now();
      for (let i = 0; i < COUNT; i++) sparks.push({ x: e.clientX, y: e.clientY, a: (i / COUNT) * Math.PI * 2, t0: now, color });
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const onResize = () => canvas && size();

    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
      canvas?.remove();
    };
  }, []);
  return null;
};
