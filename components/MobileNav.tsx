"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Library, Quote, Lightbulb, Plus, BookOpen } from "lucide-react";

const TABS = [
  { href: "/", label: "Room", icon: BookOpen, exact: true },
  { href: "/library", label: "Library", icon: Library, exact: false },
  { href: "/quotes", label: "Kept", icon: Quote, exact: false },
  { href: "/learnings", label: "Learned", icon: Lightbulb, exact: false },
];

function isActive(pathname: string, href: string, exact: boolean) {
  if (exact) return pathname === href;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function MobileMasthead() {
  return (
    <header className="md:hidden border-b border-line bg-paper">
      <div className="px-5 pt-5 pb-4 flex items-baseline justify-between">
        <Link href="/" className="block">
          <p className="font-serif text-[19px] leading-none text-ink">
            AfterTheBook
          </p>
          <p className="mt-1 font-serif italic text-[12px] text-muted">
            What stays after the last page.
          </p>
        </Link>
        <button
          type="button"
          aria-label="Add a book"
          className="flex h-9 w-9 items-center justify-center rounded-btn border border-ink/20 text-ink transition-colors active:border-forest active:text-forest"
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

export function MobileTabbar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line bg-paper"
    >
      <ul className="grid grid-cols-4 px-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-1.5">
        {TABS.map((item) => {
          const active = isActive(pathname, item.href, item.exact);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "flex flex-col items-center gap-1 rounded-btn px-2 py-1.5 font-sans text-[11px] transition-colors",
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
                <span
                  aria-hidden="true"
                  className={[
                    "h-[2px] w-4 bg-forest transition-opacity",
                    active ? "opacity-100" : "opacity-0",
                  ].join(" ")}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
