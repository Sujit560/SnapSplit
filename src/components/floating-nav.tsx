"use client";

import { useEffect, useRef, useState } from "react";
import { ScanLine, Users, HandCoins, ReceiptText, CircleDollarSign } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSplit } from "@/store/split-store";
import { computeSplit, money } from "@/lib/split";

const SECTIONS = [
  { id: "scan", label: "Scan", icon: ScanLine },
  { id: "people", label: "People", icon: Users },
  { id: "items", label: "Items", icon: HandCoins },
  { id: "summary", label: "Summary", icon: ReceiptText },
] as const;

/**
 * The highlighted bar: a floating pill that jumps to any area of the page.
 * The active section lights up with the accent color via IntersectionObserver.
 * On small screens it sits at the bottom; on desktop it floats on the right edge.
 */
export function FloatingNav() {
  const [active, setActive] = useState<string>("scan");
  const [visible, setVisible] = useState(false);
  const clicking = useRef(false);

  // live total chip
  const people = useSplit((s) => s.people);
  const items = useSplit((s) => s.items);
  const extras = useSplit((s) => s.extras);
  const currency = useSplit((s) => s.currency);
  const meta = useSplit((s) => s.meta);
  const hasContent = people.length > 0 || items.length > 0;

  const result = computeSplit(
    people,
    items,
    extras.tax,
    extras.tip,
    extras.mode,
    meta.total,
  );

  useEffect(() => {
    const sections = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el != null,
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (clicking.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-38% 0px -52% 0px", threshold: 0 },
    );
    sections.forEach((s) => observer.observe(s));

    const onScroll = () => setVisible(window.scrollY > 120);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const jump = (id: string) => {
    clicking.current = true;
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => (clicking.current = false), 900);
  };

  return (
    <nav
      aria-label="Section navigation"
      className={cn(
        "fixed z-[80] flex items-center gap-1.5 rounded-full border-[2.5px] border-ink bg-card p-1.5 shadow-neo transition-all duration-300",
        "bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100vw-12px)]",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none",
        "sm:bottom-6",
      )}
    >
      {/* live grand total chip */}
      {hasContent && (
        <button
          onClick={() => jump("summary")}
          data-cursor-label="SEE SUMMARY"
          className="mr-0.5 flex items-center gap-1.5 rounded-full border-[2px] border-ink bg-accent px-2.5 py-1.5 press-sm"
          aria-label={`Live total ${money(result.grandTotal, currency)}, open summary`}
        >
          <CircleDollarSign className="size-3.5" strokeWidth={2.5} />
          <span className="font-mono text-xs font-bold tabular-nums">
            {money(result.grandTotal, currency)}
          </span>
        </button>
      )}

      {SECTIONS.map(({ id, label, icon: Icon }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            onClick={() => jump(id)}
            aria-current={isActive ? "true" : undefined}
            className={cn(
              "group relative flex items-center gap-1.5 rounded-full border-[2px] px-2.5 py-1.5 transition-all duration-200 press-sm",
              isActive
                ? "border-ink bg-ink text-accent shadow-[2px_2px_0_0_var(--color-accent-deep)]"
                : "border-transparent bg-transparent hover:bg-paper-deep",
            )}
          >
            <Icon className="size-4 shrink-0" strokeWidth={2.5} />
            <span
              className={cn(
                "overflow-hidden text-xs font-bold transition-all duration-200",
                "hidden sm:inline",
                isActive ? "max-w-24 opacity-100" : "max-w-0 opacity-0 sm:group-hover:max-w-24 sm:group-hover:opacity-100",
              )}
            >
              {label}
            </span>
            {/* mobile active dot indicator */}
            <span
              className={cn(
                "absolute -top-1 -right-1 size-2 rounded-full border border-ink bg-accent transition-opacity sm:hidden",
                isActive ? "opacity-100" : "opacity-0",
              )}
            />
            <span className="sr-only">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
