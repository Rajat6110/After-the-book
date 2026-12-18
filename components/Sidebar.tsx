"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  BookOpen,
  Library,
  Quote,
  Lightbulb,
  Heart,
  Plus,
  Settings,
} from "lucide-react";

const NAV = [
  { href: "/room", label: "Reading Room", icon: BookOpen, exact: true },
  { href: "/library", label: "Library", icon: Library, exact: false },
  { href: "/quotes", label: "Sentences Kept", icon: Quote, exact: false },
  { href: "/learnings", label: "Things Learned", icon: Lightbulb, exact: false },
  { href: "/favorites", label: "Favorites", icon: Heart, exact: false },
];

function isActive(pathname: string, href: string, exact: boolean) {
  if (exact) return pathname === href;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex w-[232px] shrink-0 flex-col border-r border-line bg-paper-deep/50 backdrop-blur-sm min-h-screen sticky top-0 h-screen">
      {/* Masthead — set like a publication title */}
      <div className="px-6 pt-8 pb-7">
        <Link href="/" className="block">
          <p className="font-serif text-[20px] leading-tight text-ink">
            AfterTheBook
          </p>
          <p className="mt-1 font-serif italic text-[12.5px] leading-snug text-muted">
            What stays after the last page.
          </p>
        </Link>
      </div>

      <div className="mx-6 rule" aria-hidden="true" />

      {/* Primary navigation */}
      <nav aria-label="Primary" className="px-3 py-5">
        <ul className="space-y-[2px]">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "group relative flex items-center gap-2.5 rounded-btn px-3 py-2 font-sans text-[13px] transition-colors duration-150",
                    active
                      ? "text-ink"
                      : "text-muted hover:text-ink hover:bg-ink/[0.04]",
                  ].join(" ")}
                >
                  {/* Active mark: a soft page behind the item and a 2px forest tick,
                      gliding from one item to the next */}
                  {active && (
                    <motion.span
                      layoutId="sidebar-active"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-btn bg-ink/[0.045]"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    >
                      <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 bg-forest" />
                    </motion.span>
                  )}
                  <Icon
                    size={15}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={`relative transition-transform duration-300 group-hover:-rotate-6 ${active ? "text-forest" : "text-muted group-hover:text-ink"}`}
                  />
                  <span className={`relative ${active ? "font-medium" : "font-normal"}`}>
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mx-6 rule" aria-hidden="true" />

      {/* Single intentional action */}
      <div className="px-6 py-5">
        <Link
          href="/book/new"
          className="group flex w-full items-center justify-center gap-2 rounded-btn border border-forest bg-forest px-3 py-2 font-sans text-[13px] font-medium text-paper shadow-[0_6px_18px_-10px_rgba(45,58,46,0.8)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-px hover:bg-forest-deep hover:shadow-[0_10px_24px_-10px_rgba(45,58,46,0.9)] active:translate-y-0 active:scale-[0.98]"
        >
          <Plus size={14} strokeWidth={1.75} aria-hidden="true" className="transition-transform duration-300 group-hover:rotate-90" />
          Add a Book
        </Link>
        <p className="mt-3 font-sans text-[11.5px] leading-relaxed text-muted">
          A shelf grows one book at a time.
        </p>
      </div>

      {/* Bottom colophon — keeps the sidebar feeling like a book's endpaper */}
      <div className="mt-auto px-6 pb-6">
        <div className="rule mb-4" aria-hidden="true" />
        <div className="flex items-end justify-between gap-3">
          <p className="font-sans text-[11px] leading-relaxed text-muted">
            A private room,
            <br />
            filled with books.
          </p>
          <Link
            href="/settings"
            aria-label="Settings"
            aria-current={pathname === "/settings" ? "page" : undefined}
            className={[
              "rounded-btn p-1.5 transition-colors hover:bg-ink/[0.04] hover:text-ink",
              pathname === "/settings" ? "text-forest" : "text-muted",
            ].join(" ")}
          >
            <Settings size={15} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
