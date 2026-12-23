"use client";

import React, { useRef } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

const LIQUID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Top spring-smoothed liquid progress bar that flows across the viewport as you scroll.
 */
export function LiquidScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 24,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#2557a7] via-[#4f8df5] to-[#f05537]"
      aria-hidden="true"
    />
  );
}

/**
 * Smooth liquid reveal on scroll using GPU-accelerated transform and opacity.
 */
export function LiquidReveal({
  children,
  className = "",
  delay = 0,
  y = 26,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.65, delay, ease: LIQUID_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Ambient drifting liquid gradient blobs with scroll-linked parallax.
 */
export function LiquidBlobBackdrop({
  variant = "hero",
}: {
  variant?: "hero" | "seeker" | "recruiter";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const y1 = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -55]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);

  const colors =
    variant === "recruiter"
      ? {
          a: "bg-[#1e3a8a]/14",
          b: "bg-[#4338ca]/12",
          c: "bg-[#0ea5e9]/12",
        }
      : variant === "seeker"
      ? {
          a: "bg-[#f05537]/12",
          b: "bg-[#2557a7]/14",
          c: "bg-[#38bdf8]/12",
        }
      : {
          a: "bg-[#2557a7]/12",
          b: "bg-[#60a5fa]/14",
          c: "bg-[#f05537]/10",
        };

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <motion.div
        style={{ y: y1, scale }}
        className={`liquid-blob-slow absolute -left-24 -top-24 h-80 w-80 rounded-full blur-3xl ${colors.a}`}
      />
      <motion.div
        style={{ y: y2 }}
        className={`liquid-blob-reverse absolute -right-20 top-6 h-72 w-72 rounded-full blur-3xl ${colors.b}`}
      />
      <motion.div
        style={{ y: y1 }}
        className={`liquid-blob-slow absolute bottom-0 left-1/3 h-64 w-96 rounded-full blur-3xl ${colors.c}`}
      />
    </div>
  );
}

/**
 * Curved SVG wave divider that smoothly glides sideways on scroll.
 */
export function LiquidWaveDivider({
  flip = false,
  fill = "#f5f7fa",
}: {
  flip?: boolean;
  fill?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [-24, 24]);

  return (
    <div
      ref={ref}
      className={`relative w-full overflow-hidden leading-none ${
        flip ? "rotate-180" : ""
      }`}
      aria-hidden="true"
    >
      <motion.div style={{ x }} className="w-[108%] -ml-[4%]">
        <svg
          viewBox="0 0 1440 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-9 w-full sm:h-12"
          preserveAspectRatio="none"
        >
          <path
            d="M0,36 C240,72 480,0 720,36 C960,72 1200,4 1440,36 L1440,72 L0,72 Z"
            fill={fill}
          />
        </svg>
      </motion.div>
    </div>
  );
}

/**
 * Container for staggered liquid card entrances.
 */
export function LiquidStagger({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: "some" }}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: 0.06 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Individual staggered item.
 */
export function LiquidItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.985 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.5, ease: LIQUID_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
