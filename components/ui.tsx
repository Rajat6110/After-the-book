"use client";

// AFTERTHEBOOK — the few quiet building blocks every page shares.
// Paper, ink, thin lines. Buttons are outlined; one solid button per form.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Heart, Star } from "lucide-react";
import Kicker from "@/components/Kicker";
import { motion } from "motion/react";

/* ——— page header ——— */

export function PageHeader({
  kicker,
  title,
  line,
  action,
}: {
  kicker: string;
  title: string;
  line?: string;
  action?: ReactNode;
}) {
  return (
    <header>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Kicker>{kicker}</Kicker>
          <h1 className="mt-2 font-serif text-[28px] leading-tight text-ink sm:text-[30px]">
            {title}
          </h1>
        </div>
        {action && <div className="shrink-0 pt-1">{action}</div>}
      </div>
      {line && (
        <p className="mt-3 font-serif italic text-[16px] leading-relaxed text-muted">{line}</p>
      )}
      <div className="rule mt-8" aria-hidden="true" />
    </header>
  );
}

/* ——— buttons ——— */

type ButtonTone = "outline" | "solid" | "quiet" | "danger";

const TONE: Record<ButtonTone, string> = {
  outline:
    "border border-ink/20 text-ink hover:border-forest hover:text-forest",
  solid:
    "border border-forest bg-forest text-paper hover:bg-forest-deep hover:border-forest-deep",
  quiet: "border border-transparent text-muted hover:text-ink",
  danger: "border border-burgundy/40 text-burgundy hover:border-burgundy hover:bg-burgundy/[0.04]",
};

export function buttonClass(tone: ButtonTone = "outline", size: "sm" | "md" = "md"): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-btn font-sans font-medium transition-[color,background-color,border-color,transform,box-shadow] duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
    size === "sm" ? "px-2.5 py-1 text-[12px]" : "px-3.5 py-2 text-[13px]",
    TONE[tone],
  ].join(" ");
}

export function Button({
  tone = "outline",
  size = "md",
  className = "",
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: ButtonTone;
  size?: "sm" | "md";
}) {
  return <button type={type} className={`${buttonClass(tone, size)} ${className}`} {...props} />;
}

/**
 * A delete that asks once, in place: the first press changes the label,
 * the second press does it. Resets after a few seconds.
 */
export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  size = "sm",
  className = "",
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <Button
      size={size}
      tone={asking ? "danger" : "quiet"}
      className={className}
      onClick={() => {
        if (asking) {
          if (timer.current) clearTimeout(timer.current);
          setAsking(false);
          onConfirm();
          return;
        }
        setAsking(true);
        timer.current = setTimeout(() => setAsking(false), 4000);
      }}
    >
      {asking ? confirmLabel : label}
    </Button>
  );
}

/* ——— form fields ——— */

export const inputClass =
  "w-full rounded-btn border border-line bg-paper px-3 py-2 font-sans text-[14px] text-ink placeholder:text-muted/70 transition-colors focus:border-forest/60 focus:outline-none";

export const textareaClass = `${inputClass} font-serif text-[15.5px] leading-[1.7]`;

export function Field({
  label,
  hint,
  htmlFor,
  error,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block font-sans text-[12px] font-medium text-ink">
        {label}
      </label>
      {hint && <p className="mt-0.5 font-sans text-[12px] text-muted">{hint}</p>}
      <div className="mt-1.5">{children}</div>
      {error && (
        <p role="alert" className="mt-1.5 font-sans text-[12px] text-burgundy">
          {error}
        </p>
      )}
    </div>
  );
}

/* ——— stars and hearts ——— */

export function StarRating({
  value,
  onChange,
  size = 15,
}: {
  value?: number;
  onChange?: (next: 1 | 2 | 3 | 4 | 5 | undefined) => void;
  size?: number;
}) {
  const stars = [1, 2, 3, 4, 5] as const;
  if (!onChange) {
    if (!value) return null;
    return (
      <span className="inline-flex items-center gap-0.5" aria-label={`Rated ${value} of 5`}>
        {stars.map((n) => (
          <Star
            key={n}
            size={size}
            strokeWidth={1.5}
            aria-hidden="true"
            className={n <= value ? "fill-forest text-forest" : "text-line"}
          />
        ))}
      </span>
    );
  }
  return (
    <span role="radiogroup" aria-label="Rating" className="inline-flex items-center gap-0.5">
      {stars.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} of 5`}
          // Pressing the current rating again clears it.
          onClick={() => onChange(value === n ? undefined : n)}
          className="rounded-btn p-0.5 text-muted transition-colors hover:text-forest"
        >
          <Star
            size={size}
            strokeWidth={1.5}
            aria-hidden="true"
            className={value && n <= value ? "fill-forest text-forest" : undefined}
          />
        </button>
      ))}
    </span>
  );
}

export function FavoriteToggle({
  on,
  onToggle,
  label,
  size = 16,
}: {
  on: boolean;
  onToggle: () => void;
  label: string;
  size?: number;
}) {
  // Only beat after a press, not every time a kept book comes into view.
  const [pressed, setPressed] = useState(false);
  return (
    <motion.button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={on ? "Kept close" : "Keep close"}
      onClick={() => {
        setPressed(true);
        onToggle();
      }}
      whileTap={{ scale: 0.82 }}
      className={[
        "rounded-btn p-1 transition-colors",
        on ? "text-burgundy" : "text-muted hover:text-burgundy",
      ].join(" ")}
    >
      {/* The heart gives a small beat when kept */}
      <motion.span
        key={on ? "on" : "off"}
        className="block"
        initial={on && pressed ? { scale: 0.6 } : false}
        animate={{ scale: [0.6, 1.25, 1] }}
        transition={{ duration: 0.45, times: [0, 0.55, 1], ease: "easeOut" }}
      >
        <Heart size={size} strokeWidth={1.5} aria-hidden="true" className={on ? "fill-burgundy" : undefined} />
      </motion.span>
    </motion.button>
  );
}

/* ——— empty and loading ——— */

export function EmptyNote({ title, line, children }: { title: string; line?: string; children?: ReactNode }) {
  return (
    <div className="mt-8">
      <p className="font-serif text-[18px] leading-snug text-ink/85">{title}</p>
      {line && (
        <p className="mt-2 max-w-[44ch] font-serif italic text-[15px] leading-relaxed text-muted">{line}</p>
      )}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function LoadingLines() {
  return (
    <div className="mt-6 space-y-3" aria-label="Loading">
      <div className="h-4 w-2/3 animate-pulse rounded-[2px] bg-paper-deep" />
      <div className="h-4 w-1/2 animate-pulse rounded-[2px] bg-paper-deep" />
      <div className="h-4 w-3/5 animate-pulse rounded-[2px] bg-paper-deep" />
    </div>
  );
}

/** Pill-shaped filter chip — used for status filters on the shelf. */
export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        "rounded-full border px-3 py-1 font-sans text-[12px] transition-colors",
        active
          ? "border-forest bg-forest text-paper"
          : "border-line text-muted hover:border-ink/30 hover:text-ink",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
