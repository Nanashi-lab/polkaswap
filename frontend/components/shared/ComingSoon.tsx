"use client";

import { useRef, useEffect, useState } from "react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

interface ComingSoonProps {
  title: string;
  description: string;
  icon: ReactNode;
}

export default function ComingSoon({
  title,
  description,
  icon,
}: ComingSoonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="mx-auto flex max-w-lg items-center justify-center px-4 py-24">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="glow-border w-full rounded-3xl"
      >
        <div className="glass-card rounded-3xl px-10 py-14 text-center">
          {/* Icon with glow */}
          <motion.div
            animate={isVisible ? { y: [0, -8, 0] } : { y: 0 }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="mx-auto mb-8 flex size-20 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500/10 to-purple-500/10 text-gray-400"
          >
            {icon}
          </motion.div>

          {/* Badge */}
          <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-purple-500/20 bg-purple-500/[0.08] px-4 py-1.5">
            <div className="size-1.5 rounded-full bg-purple-400 shadow-[0_0_6px_rgba(168,85,247,0.6)]" />
            <span className="text-xs font-semibold uppercase text-purple-300">
              Coming Soon
            </span>
          </div>

          {/* Title and description */}
          <h1 className="font-display mb-3 text-balance text-2xl font-bold text-white">
            {title}
          </h1>
          <p className="text-pretty text-base leading-relaxed text-gray-500">
            {description}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
