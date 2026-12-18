"use client";

// The front page: a ten-second film, lamp-lit, ending on the title.
// Wide screens get the 16:9 cut and phones the 9:16 cut.
// If the film can't play (or the reader prefers less motion), the last frame
// stands in for it and the way in is shown straight away.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";

type Cut = "landscape" | "portrait";

/** When the title has settled in the film, the way in appears. */
const REVEAL_AT = 7.6;

const EASE = [0.22, 1, 0.36, 1] as const;

function pickCut(): Cut {
  if (typeof window === "undefined") return "landscape";
  return window.innerWidth / Math.max(window.innerHeight, 1) < 0.9 ? "portrait" : "landscape";
}

const noop = () => () => {};

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

export default function IntroFilm() {
  const reduce = Boolean(useReducedMotion());
  // Which cut fits this screen; changes if the phone turns.
  const cut = useSyncExternalStore<Cut | null>(subscribeResize, pickCut, () => null);
  // The film only mounts in the browser, once the screen is known.
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#14120F] text-[#F5F1E8]">
      {/* Words for screen readers and search; the film carries them visually */}
      <h1 className="sr-only">AfterTheBook</h1>
      <p className="sr-only">What stays after the last page. A private reading journal.</p>
      {mounted && cut && <Film key={`${cut}-${reduce}`} cut={cut} reduce={reduce} />}
    </main>
  );
}

function Film({ cut, reduce }: { cut: Cut; reduce: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  // Reduced motion: no film, just the closing frame and the way in.
  const [still, setStill] = useState(reduce);
  const [ready, setReady] = useState(reduce);
  const [ended, setEnded] = useState(false);

  // Start the film. Browsers that refuse autoplay get the closing frame
  // instead of a blank screen.
  useEffect(() => {
    const v = video.current;
    if (!v || reduce) return;
    const attempt = v.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {
        setStill(true);
        setReady(true);
      });
    }
  }, [reduce]);

  const onTime = () => {
    const v = video.current;
    if (v && !ready && v.currentTime >= REVEAL_AT) setReady(true);
  };

  const replay = () => {
    const v = video.current;
    setStill(false);
    setEnded(false);
    setReady(false);
    if (!v) return;
    v.currentTime = 0;
    void v.play().catch(() => {
      setStill(true);
      setReady(true);
    });
  };

  const src = `/intro/intro-${cut}`;

  return (
    <>
      {/* The film. It stays mounted under the closing frame so "Watch again" can restart it. */}
      {!reduce && (
        <video
          ref={video}
          className={`intro-video absolute inset-0 h-full w-full ${still ? "invisible" : ""}`}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          onTimeUpdate={onTime}
          onEnded={() => {
            setEnded(true);
            setReady(true);
          }}
          onError={() => {
            setStill(true);
            setReady(true);
          }}
        >
          <source src={`${src}.mp4`} type="video/mp4" />
          <source src={`${src}.webm`} type="video/webm" />
        </video>
      )}

      {/* The closing frame, for when the film can't or shouldn't play */}
      {still && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${src}.jpg`} alt="" aria-hidden="true" className="intro-video absolute inset-0 h-full w-full" />
      )}

      {/* Skip, while the film plays */}
      <AnimatePresence>
        {!ready && (
          <motion.div
            className="absolute right-5 top-5 z-10 sm:right-8 sm:top-7"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.8, duration: 0.6 } }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            <Link
              href="/room"
              className="rounded-full border border-white/15 bg-black/20 px-4 py-1.5 font-sans text-[12px] tracking-[0.08em] text-white/70 backdrop-blur-sm transition-colors hover:border-white/40 hover:text-white"
            >
              Skip intro
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The way in */}
      <AnimatePresence>
        {ready && (
          <motion.div
            className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-4 px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:pb-14"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            <Link
              href="/room"
              className="group inline-flex items-center gap-3 rounded-full border border-[#C9A96B]/55 bg-[#F5F1E8] px-7 py-3 font-sans text-[14px] font-medium tracking-[0.02em] text-[#24231F] shadow-[0_10px_40px_-12px_rgba(201,169,107,0.55)] transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_48px_-12px_rgba(201,169,107,0.75)] active:translate-y-0"
            >
              Enter your library
              <ArrowRight
                size={16}
                strokeWidth={1.75}
                className="transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
            {(ended || still) && !reduce && (
              <motion.button
                type="button"
                onClick={replay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.4 } }}
                className="inline-flex items-center gap-1.5 font-sans text-[12px] tracking-[0.08em] text-white/50 transition-colors hover:text-white/85"
              >
                <RotateCcw size={12} strokeWidth={1.75} aria-hidden="true" />
                Watch again
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
