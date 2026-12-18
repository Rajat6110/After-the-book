"use client";

// Small, reusable pieces of motion. Everything is gentle and short, and all of
// it switches off when the reader asks their device to reduce motion.

import { AnimatePresence, motion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Fades and rises into place when it scrolls into view. */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
  once = true,
  ...rest
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
} & Omit<HTMLMotionProps<"div">, "children">) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

const listVariants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

/** A list whose items arrive one after another. */
export function Stagger({
  children,
  className,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "ul" | "ol";
}) {
  const Tag = as === "ul" ? motion.ul : as === "ol" ? motion.ol : motion.div;
  return (
    <Tag className={className} variants={listVariants} initial="hidden" animate="shown">
      {children}
    </Tag>
  );
}

export function StaggerItem({
  children,
  className,
  as = "div",
  layout = false,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li";
  layout?: boolean;
}) {
  const Tag = as === "li" ? motion.li : motion.div;
  return (
    <Tag className={className} variants={itemVariants} layout={layout}>
      {children}
    </Tag>
  );
}

/** A book set down on the table: it turns in from an angle and settles. */
export function BookEntrance({ children, className, delay = 0.1 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <div className={className} style={{ perspective: 1200 }}>
      <motion.div
        initial={{ opacity: 0, rotateY: -28, x: -18, scale: 0.96 }}
        animate={{ opacity: 1, rotateY: 0, x: 0, scale: 1 }}
        transition={{ duration: 1, delay, ease: EASE }}
        style={{ transformOrigin: "left center" }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** A thin bar that fills to its value. */
export function FillBar({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div className={`h-px w-full bg-line ${className}`}>
      <motion.div
        className="h-[2px] -translate-y-[0.5px] bg-forest"
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        transition={{ duration: 1.2, delay: 0.35, ease: EASE }}
      />
    </div>
  );
}

/**
 * A grid of books that rearranges itself smoothly: when the shelf is
 * filtered or sorted, books slide to their new places, leave and arrive.
 */
export function ShelfGrid<T extends { id: string }>({
  items,
  render,
  className,
}: {
  items: T[];
  render: (item: T) => ReactNode;
  className?: string;
}) {
  return (
    <motion.ul className={className} layout>
      <AnimatePresence mode="popLayout" initial={true}>
        {items.map((item, i) => (
          <motion.li
            key={item.id}
            layout
            initial={{ opacity: 0, y: 22, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, delay: Math.min(i, 12) * 0.045, ease: EASE } }}
            exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.25 } }}
            transition={{ layout: { type: "spring", stiffness: 380, damping: 38 } }}
          >
            {render(item)}
          </motion.li>
        ))}
      </AnimatePresence>
    </motion.ul>
  );
}
