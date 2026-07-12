"use client";

import { motion, useReducedMotion } from "framer-motion";

// Scroll-triggered reveal that respects prefers-reduced-motion.
export function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }): JSX.Element {
  const reduced = useReducedMotion();
  if (reduced) return <div>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}
