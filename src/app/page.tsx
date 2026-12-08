"use client";

import { ScanLine, Users, HandCoins, ReceiptText, Zap, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Cursor } from "@/components/cursor";
import { ScrollProgress } from "@/components/scroll-progress";
import { FloatingNav } from "@/components/floating-nav";
import { SessionSync } from "@/components/session-sync";
import { ScanSection } from "@/components/scan-section";
import { PeopleSection } from "@/components/people-section";
import { ItemsSection } from "@/components/items-section";
import { SummarySection } from "@/components/summary-section";

const scrollTo = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

export default function Home() {
  return (
    <div className="paper-grid min-h-dvh">
      <ScrollProgress />
      <Cursor />
      <FloatingNav />
      <SessionSync />

      {/* ------------------------------ Hero ------------------------------ */}
      <header className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
          {/* top bar */}
          <div className="flex items-center justify-between">
            <a
              href="#scan"
              className="flex items-center gap-2"
              data-cursor-label="GO SCAN"
            >
              <span className="grid size-10 place-items-center rounded-xl border-[2.5px] border-ink bg-accent shadow-neo-sm">
                <ScanLine className="size-5" strokeWidth={2.5} />
              </span>
              <span className="font-display text-lg tracking-tight sm:text-xl">
                SPLIT<span className="text-ink-soft">SNAP</span>
              </span>
            </a>
            <nav className="hidden items-center gap-1 sm:flex" aria-label="Sections">
              {[
                { id: "scan", label: "Scan", icon: ScanLine },
                { id: "people", label: "People", icon: Users },
                { id: "items", label: "Items", icon: HandCoins },
                { id: "summary", label: "Summary", icon: ReceiptText },
              ].map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  className="rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors hover:bg-ink hover:text-accent"
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          {/* hero body */}
          <div className="mt-10 grid items-center gap-10 lg:mt-16 lg:grid-cols-[1.15fr_1fr]">
            <div className="anim-fade-up">
              <Badge className="mb-4 -rotate-1">
                <Zap className="size-3" />
                AI receipt scanner · live split
              </Badge>
              <h1 className="font-display text-[44px] leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
                SNAP THE BILL.
                <br />
                <span className="relative inline-block">
                  <span className="relative z-10">TAP TO SPLIT.</span>
                  <span className="absolute -bottom-1 left-0 z-0 h-4 w-full -rotate-1 bg-accent sm:h-6" />
                </span>
              </h1>
              <p className="mt-5 max-w-lg text-base font-medium leading-relaxed text-ink-soft sm:text-lg">
                Photograph a restaurant bill — the app reads every item, then you
                tap items to hand them to friends. Totals update live, tax and
                tip land fairly, and everyone knows exactly what to pay.
              </p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <Button size="lg" onClick={() => scrollTo("scan")}>
                  <Camera className="size-5" strokeWidth={2.5} />
                  Scan a bill
                </Button>
                <Button size="lg" variant="paper" onClick={() => scrollTo("summary")}>
                  See an example split
                </Button>
              </div>

              {/* trust chips */}
              <div className="mt-8 flex flex-wrap gap-2">
                {["GLM-4.6V vision OCR", "Live totals", "Fair tax split", "Works at 375px"].map(
                  (chip) => (
                    <span
                      key={chip}
                      className="rounded-full border-2 border-ink bg-card px-3 py-1 text-xs font-bold shadow-neo-sm"
                    >
                      {chip}
                    </span>
                  ),
                )}
              </div>
            </div>

            {/* receipt doodle sticker */}
            <div className="relative mx-auto hidden w-full max-w-sm sm:block" aria-hidden>
              <div className="anim-float receipt-paper rotate-2 rounded-xl border-[2.5px] border-ink p-5 font-mono text-sm shadow-neo-lg">
                <p className="text-center font-display text-base tracking-wide">
                  THE FRYING PAN CO.
                </p>
                <p className="mt-1 text-center text-xs text-ink-soft">
                  2026-12-06 · TABLE 7
                </p>
                <div className="my-3 border-t-2 border-dashed border-ink/40" />
                {[
                  ["Peri Peri Fries", "240"],
                  ["Truffle Margherita", "420"],
                  ["BBQ Chicken Pizza", "560"],
                  ["Cold Coffee ×2", "300"],
                  ["Choco Lava Cake ×3", "420"],
                ].map(([name, price]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between gap-3 py-1"
                  >
                    <span className="truncate">{name}</span>
                    <span className="font-bold tabular-nums">₹{price}</span>
                  </div>
                ))}
                <div className="my-3 border-t-2 border-dashed border-ink/40" />
                <div className="flex justify-between font-bold">
                  <span>GST</span>
                  <span className="tabular-nums">₹210</span>
                </div>
                <div className="mt-2 flex justify-between font-display text-lg">
                  <span>TOTAL</span>
                  <span className="rounded-md bg-accent px-2 tabular-nums border-2 border-ink">
                    ₹3,070
                  </span>
                </div>
              </div>
              <span className="absolute -left-6 -top-5 -rotate-6 rounded-full border-[2.5px] border-ink bg-p1 px-3 py-1.5 font-display text-xs shadow-neo-sm">
                scan me
              </span>
              <span className="absolute -bottom-4 right-2 rotate-3 rounded-full border-[2.5px] border-ink bg-p4 px-3 py-1.5 font-display text-xs shadow-neo-sm">
                tap to assign
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* --------------------------- Sections --------------------------- */}
      <main className="mx-auto max-w-6xl space-y-16 px-4 pb-36 sm:space-y-20 sm:px-6 sm:pb-28">
        <ScanSection />
        <div className="mx-auto h-0.5 max-w-3xl stripes opacity-40" />
        <PeopleSection />
        <div className="mx-auto h-0.5 max-w-3xl stripes opacity-40" />
        <ItemsSection />
        <div className="mx-auto h-0.5 max-w-3xl stripes opacity-40" />
        <SummarySection />
      </main>

      <footer className="border-t-[2.5px] border-ink bg-ink py-6 text-center text-paper">
        <p className="text-sm font-semibold">
          SplitSnap — snap it, split it, settle it.
        </p>
        <p className="mt-1 text-xs text-paper/60">
          Prototype · Next.js + TypeScript + Tailwind + shadcn/ui · vision by GLM-4.6V
        </p>
      </footer>
    </div>
  );
}
