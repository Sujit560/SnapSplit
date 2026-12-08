"use client";

import { useState } from "react";
import {
  ReceiptText,
  Copy,
  Check,
  Share2,
  RotateCcw,
  CircleCheck,
  TriangleAlert,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CountUp } from "@/components/count-up";
import { PersonAvatar } from "@/components/person-avatar";
import { useSplit } from "@/store/split-store";
import { computeSplit, money, summaryToText } from "@/lib/split";
import { SectionHeading } from "./scan-section";

export function SummarySection() {
  const people = useSplit((s) => s.people);
  const items = useSplit((s) => s.items);
  const extras = useSplit((s) => s.extras);
  const currency = useSplit((s) => s.currency);
  const meta = useSplit((s) => s.meta);
  const setCurrency = useSplit((s) => s.setCurrency);
  const reset = useSplit((s) => s.reset);

  const [copied, setCopied] = useState<"text" | "link" | null>(null);
  const [saving, setSaving] = useState(false);

  const result = computeSplit(people, items, extras.tax, extras.tip, extras.mode, meta.total);
  const billTotal = round2Safe(result.itemsTotal + result.extrasTotal);
  const empty = people.length === 0 || items.length === 0;

  const copyText = async () => {
    const text = summaryToText(result, meta.merchant, currency);
    await navigator.clipboard.writeText(text);
    setCopied("text");
    setTimeout(() => setCopied(null), 1600);
  };

  const shareLink = async () => {
    setSaving(true);
    try {
      const state = {
        people,
        items,
        extras,
        currency,
        meta,
      };
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state),
      });
      const { id, error } = await res.json();
      if (!res.ok || !id) throw new Error(error ?? "save failed");
      const url = `${window.location.origin}/?s=${id}`;
      await navigator.clipboard.writeText(url);
      setCopied("link");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      alert("Could not create the share link. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (empty) {
    return (
      <section id="summary" className="scroll-mt-24">
        <SectionHeading
          step="04"
          title="Settle up"
          hint="Final numbers appear once items are assigned."
        />
        <div className="rounded-2xl border-[2.5px] border-dashed border-ink/40 bg-card/60 p-10 text-center">
          <ReceiptText className="mx-auto size-10 opacity-40" />
          <p className="mt-3 font-display text-lg">Nothing to settle yet</p>
          <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-ink-soft">
            Scan a bill, add people and tap items to assign them — then come back
            here for the final per-person amounts.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="summary" className="scroll-mt-24">
      <SectionHeading
        step="04"
        title="Settle up"
        hint={
          meta.merchant
            ? `${meta.merchant}${meta.date ? ` · ${meta.date}` : ""}`
            : "Everyone's fair share, ready to copy."
        }
      />

      {/* Validation chip vs the printed total */}
      {result.diffFromReceipt != null && Math.abs(result.diffFromReceipt) > 0.01 && (
        <div className="anim-pop mb-4 flex items-center gap-2.5 rounded-2xl border-[2.5px] border-ink bg-danger/20 p-3.5 shadow-neo-sm">
          <TriangleAlert className="size-5 shrink-0" strokeWidth={2.5} />
          <p className="text-sm font-semibold">
            Items + tax/tip ({money(billTotal, currency)}) differ from the printed
            total ({money(result.receiptTotal ?? 0, currency)}) by{" "}
            <span className="font-mono font-bold">
              {money(result.diffFromReceipt, currency)}
            </span>
            . Tip: check prices or edit them on the Items board.
          </p>
        </div>
      )}
      {result.diffFromReceipt != null &&
        Math.abs(result.diffFromReceipt) <= 0.01 && (
        <div className="anim-pop mb-4 flex items-center gap-2.5 rounded-2xl border-[2.5px] border-ink bg-ok/20 p-3.5 shadow-neo-sm">
          <CircleCheck className="size-5 shrink-0" strokeWidth={2.5} />
          <p className="text-sm font-bold">
            Matches the receipt total of{" "}
            {money(result.receiptTotal ?? 0, currency)}.
          </p>
        </div>
      )}

      {/* Per-person settlement cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {result.perPerson.map((p, idx) => (
          <div
            key={p.person.id}
            className="anim-pop rounded-2xl border-[2.5px] border-ink bg-card p-4 shadow-neo-sm"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex items-center gap-2.5">
              <PersonAvatar person={p.person} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-base">{p.person.name}</p>
                <p className="text-xs font-semibold text-ink-soft">
                  {p.itemCount} item{p.itemCount === 1 ? "" : "s"} ·{" "}
                  {extras.mode === "proportional" ? "fair share" : "even split"}{" "}
                  of tax/tip
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-1.5 border-t-2 border-dashed border-ink/20 pt-3 text-sm font-semibold">
              <div className="flex justify-between">
                <span className="text-ink-soft">Items</span>
                <span className="font-mono tabular-nums">
                  {money(p.itemsTotal, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">Tax &amp; tip</span>
                <span className="font-mono tabular-nums">
                  {money(p.extrasShare, currency)}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="font-display text-sm">Pays</span>
                <span className="rounded-lg bg-accent px-2 py-0.5 font-mono text-lg font-bold tabular-nums border-2 border-ink shadow-neo-sm">
                  <CountUp
                    value={p.total}
                    format={(v) => money(v, currency)}
                    duration={550}
                  />
                </span>
              </div>
            </div>
          </div>
        ))}

        {/* Unassigned remainder card */}
        {result.unassignedTotal > 0 && (
          <div className="rounded-2xl border-[2.5px] border-dashed border-danger/70 bg-danger/10 p-4">
            <p className="font-display text-base">Not anyone&apos;s yet</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-danger">
              {money(result.unassignedTotal, currency)}
            </p>
            <p className="mt-1 text-xs font-semibold text-ink-soft">
              Head to the Items board and tap a friend on those items.
            </p>
          </div>
        )}
      </div>

      {/* Grand total + actions */}
      <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border-[2.5px] border-ink bg-ink p-4 text-paper shadow-neo">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-paper/60">
              Bill total
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums">
              <CountUp value={billTotal} format={(v) => money(v, currency)} />
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-paper/60">
              Items
            </p>
            <p className="font-mono text-lg font-semibold tabular-nums">
              {money(result.itemsTotal, currency)}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-paper/60">
              Tax + tip
            </p>
            <p className="font-mono text-lg font-semibold tabular-nums">
              {money(result.extrasTotal, currency)}
            </p>
          </div>
          {result.perPerson.length > 0 && (
            <div className="ml-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                Assigned
              </p>
              <Badge className="bg-accent text-ink font-mono">
                {Math.round(result.assignedRatio * 100)}%
              </Badge>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={copyText} disabled={result.perPerson.length === 0}>
            {copied === "text" ? (
              <Check className="size-4" />
            ) : (
              <Copy className="size-4" />
            )}
            {copied === "text" ? "Copied!" : "Copy summary"}
          </Button>
          <Button variant="paper" onClick={shareLink} disabled={saving}>
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : copied === "link" ? (
              <Check className="size-4" />
            ) : (
              <Share2 className="size-4" />
            )}
            {copied === "link" ? "Link copied!" : "Share link"}
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (window.confirm("Clear this bill and start over?")) reset();
            }}
          >
            <RotateCcw className="size-4" />
            Reset
          </Button>
        </div>
      </div>

      <CurrencyPicker currency={currency} onChange={setCurrency} />
    </section>
  );
}

function CurrencyPicker({
  currency,
  onChange,
}: {
  currency: string;
  onChange: (c: "INR" | "USD" | "EUR" | "GBP") => void;
}) {
  return (
    <div className="mt-4 flex items-center gap-2">
      <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">
        Currency
      </span>
      <div className="flex gap-1.5">
        {(["INR", "USD", "EUR", "GBP"] as const).map((c) => (
          <button
            key={c}
            onClick={() => onChange(c)}
            aria-pressed={currency === c}
            className={`rounded-full border-2 border-ink px-3 py-1 font-mono text-xs font-bold transition-all ${
              currency === c
                ? "bg-ink text-accent shadow-[2px_2px_0_0_var(--color-accent-deep)]"
                : "bg-card hover:bg-accent"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

function round2Safe(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
