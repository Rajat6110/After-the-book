"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Library, Quote, Lightbulb, Plus, BookOpen, Heart, Settings } from "lucide-react";

const TABS = [
  { href: "/room", label: "Room", icon: BookOpen, exact: true },
  { href: "/library", label: "Library", icon: Library, exact: false },
  { href: "/quotes", label: "Kept", icon: Quote, exact: false },
  { href: "/learnings", label: "Learned", icon: Lightbulb, exact: false },
  { href: "/favorites", label: "Loved", icon: Heart, exact: false },
];

function isActive(pathname: string, href: string, exact: boolean) {
  if (exact) return pathname === href;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function MobileMasthead() {
  return (
    <header className="md:hidden sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="px-5 pt-5 pb-4 flex items-center justify-between">
        <Link href="/" className="block">
          <p className="font-serif text-[19px] leading-none text-ink">
            AfterTheBook
          </p>
          <p className="mt-1 font-serif italic text-[12px] text-muted">
            What stays after the last page.
          </p>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/settings"
            aria-label="Settings"
            className="flex h-9 w-9 items-center justify-center rounded-btn text-muted transition-colors active:text-forest"
          >
            <Settings size={16} strokeWidth={1.5} aria-hidden="true" />
          </Link>
          <Link
            href="/book/new"
            aria-label="Add a book"
            className="flex h-9 w-9 items-center justify-center rounded-btn border border-ink/20 text-ink transition-colors active:border-forest active:text-forest"
          >
            <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function MobileTabbar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line bg-paper/85 backdrop-blur-md"
    >
      <ul className="grid grid-cols-5 px-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-1.5">
        {TABS.map((item) => {
          const active = isActive(pathname, item.href, item.exact);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "flex flex-col items-center gap-1 rounded-btn px-2 py-1.5 font-sans text-[11px] transition-[color,transform] active:scale-95",
                  active ? "text-ink" : "text-muted",
                ].join(" ")}
              >
                <Icon
                  size={17}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className={active ? "text-forest" : undefined}
                />
                <span className={active ? "font-medium" : "font-normal"}>
                  {item.label}
                </span>
                <span aria-hidden="true" className="relative h-[2px] w-4">
                  {active && (
                    <motion.span
                      layoutId="tabbar-active"
                      className="absolute inset-0 bg-forest"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
