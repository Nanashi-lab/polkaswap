"use client";

import { useEffect, useRef } from "react";

export default function Background() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const grid = el.querySelector(".grid-bg") as HTMLElement | null;
        if (grid) {
          grid.style.animationPlayState = entry.isIntersecting
            ? "running"
            : "paused";
        }
      },
      { threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="fixed inset-0 -z-10 overflow-hidden">
      {/* Animated grid — fades out radially */}
      <div className="grid-bg absolute inset-0" />

      {/* Central glow — anchors the swap card */}
      <div
        className="absolute left-1/2 top-1/3 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30"
        style={{
          background:
            "radial-gradient(circle, rgba(230,0,122,0.25) 0%, rgba(139,92,246,0.15) 40%, transparent 70%)",
        }}
      />

      {/* Top-left accent */}
      <div className="absolute -left-40 -top-40 size-[500px] rounded-full bg-pink-500/8 blur-3xl" />

      {/* Bottom-right accent */}
      <div className="absolute -bottom-40 -right-40 size-[500px] rounded-full bg-purple-500/8 blur-3xl" />

      {/* Subtle vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,#06060b_75%)]" />
    </div>
  );
}
