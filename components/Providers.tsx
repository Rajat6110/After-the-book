"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { LibraryProvider } from "@/lib/LibraryContext";

/** App-wide providers. Motion follows the reader's "reduce motion" setting. */
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      <LibraryProvider>{children}</LibraryProvider>
    </MotionConfig>
  );
}
