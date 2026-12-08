"use client";

import { useRef, useState } from "react";
import {
  HandCoins,
  Plus,
  Trash2,
  CheckCheck,
  CircleDashed,
  UserRoundPlus,
  ScanLine,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PersonToggle } from "@/components/person-avatar";
import { cn } from "@/lib/utils";
import { useSplit } from "@/store/split-store";
import { money, round2 } from "@/lib/split";
import { CURRENCIES } from "@/lib/types";
import { SectionHeading } from "./scan-section";

function EditablePrice({
  value,
  onCommit,
  currency,
}: {
  value: number;
  onCommit: (v: number) => void;
  currency: keyof typeof CURRENCIES;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  if (editing) {
    return (
      <Input
        ref={inputRef}
        autoFocus
        inputMode="decimal"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          const parsed = parseFloat(draft.replace(/[^0-9.]/g, ""));
          onCommit(Number.isFinite(parsed) ? parsed : value);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className="h-8 w-24 px-2 text-right font-mono text-sm"
        aria-label="Edit item price"
      />
    );
  }

  return (
    <button
      onClick={() => {
        setDraft(String(value));
        setEditing(true);
      }}
      className="rounded-lg px-2 py-1 font-mono text-sm font-bold tabular-nums underline decoration-dotted decoration-ink/30 underline-offset-4 transition-colors hover:bg-accent"
      aria-label={`Edit price, currently ${money(value, currency)}`}
    >
      {money(value, currency)}
    </button>
  );
}

export function ItemsSection() {
  const people = useSplit((s) => s.people);
  const items = useSplit((s) => s.items);
  const currency = useSplit((s) => s.currency);
  const toggleAssign = useSplit((s) => s.toggleAssign);
  const assignAllTo = useSplit((s) => s.assignAllTo);
  const clearItem = useSplit((s) => s.clearItem);
  const assignEveryoneToAll = useSplit((s) => s.assignEveryoneToAll);
  const clearAllAssignments = useSplit((s) => s.clearAllAssignments);
  const updateItem = useSplit((s) => s.updateItem);
  const removeItem = useSplit((s) => s.removeItem);
  const addItem = useSplit((s) => s.addItem);

  const itemsTotal = round2(items.reduce((s, it) => s + it.price, 0));
  const assignedTotal = round2(
    items.reduce((s, it) => (it.assignees.length > 0 ? s + it.price : s), 0),
  );
  const unassigned = round2(itemsTotal - assignedTotal);
  const pct = itemsTotal > 0 ? Math.round((assignedTotal / itemsTotal) * 100) : 0;

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  if (items.length === 0) {
    return (
      <section id="items" className="scroll-mt-24">
        <SectionHeading
          step="03"
          title="Tap & assign"
          hint="The fun part — every item lands here after a scan."
        />
        <div className="rounded-2xl border-[2.5px] border-dashed border-ink/40 bg-card/60 p-10 text-center shadow-neo-sm">
          <HandCoins className="mx-auto size-10 opacity-40" />
          <p className="mt-3 font-display text-lg">No items yet</p>
          <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-ink-soft">
            Scan a receipt photo above, load the sample bill, or add rows by hand.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={() => scrollTo("scan")}>
              <ScanLine className="size-4" />
              Scan a bill
            </Button>
            <Button variant="paper" onClick={() => addItem()}>
              <Plus className="size-4" />
              Add item manually
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="items" className="scroll-mt-24">
      <SectionHeading
        step="03"
        title="Tap & assign"
        hint="Tap an item's friend chips — watch the totals move live."
      />

      {/* Live assignment progress bar */}
      <div className="rounded-2xl border-[2.5px] border-ink bg-card p-4 shadow-neo">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg">{pct}%</span>
            <span className="text-sm font-semibold text-ink-soft">
              assigned ({money(assignedTotal, currency)} of{" "}
              {money(itemsTotal, currency)})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {unassigned > 0 && (
              <Badge variant="danger" className="anim-pop">
                <CircleDashed className="size-3" />
                {money(unassigned, currency)} unassigned
              </Badge>
            )}
            {unassigned === 0 && (
              <Badge className="anim-pop bg-ok text-ink">
                <CheckCheck className="size-3" />
                Everything assigned!
              </Badge>
            )}
          </div>
        </div>
        <div className="mt-2.5 h-3.5 overflow-hidden rounded-full border-[2px] border-ink bg-paper-deep">
          <div
            className={cn(
              "h-full transition-[width] duration-500 ease-out border-r-[2px] border-ink",
              pct === 100 ? "bg-ok" : "bg-accent",
            )}
            style={{ width: `${pct}%` }}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Button size="chip" onClick={assignEveryoneToAll}>
            <CheckCheck className="size-3.5" />
            Everyone → everything
          </Button>
          <Button size="chip" variant="paper" onClick={clearAllAssignments}>
            <X className="size-3.5" />
            Clear assignments
          </Button>
          <Button size="chip" variant="paper" onClick={() => addItem()}>
            <Plus className="size-3.5" />
            Add item
          </Button>
        </div>
      </div>

      {people.length === 0 && (
        <button
          onClick={() => scrollTo("people")}
          className="mt-4 flex w-full items-center gap-2.5 rounded-2xl border-[2.5px] border-ink bg-accent p-3.5 text-left shadow-neo press"
        >
          <UserRoundPlus className="size-5 shrink-0" strokeWidth={2.5} />
          <span className="text-sm font-bold">
            Add people first — then tap their chips on each item.
          </span>
        </button>
      )}

      {/* Item list */}
      <div className="mt-5 grid gap-3">
        {items.map((item, idx) => {
          const per = item.assignees.length > 0 ? item.price / item.assignees.length : 0;
          const shareText = money(round2(per), currency);
          return (
            <div
              key={item.id}
              className={cn(
                "anim-pop rounded-2xl border-[2.5px] border-ink bg-card p-3.5 shadow-neo-sm transition-shadow",
                item.assignees.length === 0 && "bg-card/70",
              )}
              style={{ animationDelay: `${Math.min(idx, 10) * 30}ms` }}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg border-2 border-ink bg-paper-deep font-mono text-[11px] font-bold">
                  {item.qty}×
                </span>

                <input
                  defaultValue={item.name}
                  onBlur={(e) => updateItem(item.id, { name: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  }}
                  aria-label={`Item name: ${item.name}`}
                  className="min-w-0 flex-1 basis-40 grow truncate rounded-lg border-2 border-transparent bg-transparent px-2 py-1 font-semibold outline-none transition-colors hover:border-ink/20 focus:border-ink focus:bg-card"
                />

                <EditablePrice
                  value={item.price}
                  currency={currency}
                  onCommit={(v) => updateItem(item.id, { price: v })}
                />

                <button
                  onClick={() => removeItem(item.id)}
                  aria-label={`Delete ${item.name}`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg border-2 border-ink bg-card transition-colors hover:bg-danger"
                >
                  <Trash2 className="size-3.5" strokeWidth={2.5} />
                </button>
              </div>

              {/* Assignee chips */}
              {people.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t-2 border-dashed border-ink/15 pt-2.5">
                  {people.map((p) => (
                    <PersonToggle
                      key={p.id}
                      person={p}
                      assigned={item.assignees.includes(p.id)}
                      onToggle={() => toggleAssign(item.id, p.id)}
                      shareLabel={
                        item.assignees.includes(p.id) ? shareText : undefined
                      }
                    />
                  ))}
                  <span className="ml-auto flex gap-1.5">
                    <button
                      onClick={() => assignAllTo(item.id)}
                      className="rounded-full border-2 border-ink bg-paper-deep px-2.5 py-1 text-[11px] font-bold transition-colors hover:bg-accent"
                    >
                      All
                    </button>
                    <button
                      onClick={() => clearItem(item.id)}
                      className="rounded-full border-2 border-ink bg-paper-deep px-2.5 py-1 text-[11px] font-bold transition-colors hover:bg-danger"
                    >
                      None
                    </button>
                  </span>
                </div>
              )}

              {/* Per-person split line */}
              {item.assignees.length > 0 && (
                <p className="mt-2 text-xs font-semibold text-ink-soft">
                  <span className="font-mono tabular-nums">{shareText}</span> each
                  · split {item.assignees.length} way
                  {item.assignees.length > 1 ? "s" : ""}
                  {item.qty > 1 && item.qty > item.assignees.length
                    ? ` · note: ${item.qty} units on the bill`
                    : ""}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Extras editor lives here too — tax & tip affect live totals */}
      <ExtrasEditor />
    </section>
  );
}

function ExtrasEditor() {
  const extras = useSplit((s) => s.extras);
  const setExtras = useSplit((s) => s.setExtras);
  const setMode = useSplit((s) => s.setMode);
  const currency = useSplit((s) => s.currency);

  return (
    <div className="mt-5 rounded-2xl border-[2.5px] border-ink bg-ink p-4 text-paper shadow-neo">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-sm uppercase tracking-wider text-accent">
          Tax &amp; tip
        </h3>
        <div className="flex gap-1.5">
          {(["proportional", "equal"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                "rounded-full border-2 px-3 py-1 text-[11px] font-bold capitalize transition-colors",
                extras.mode === m
                  ? "border-accent bg-accent text-ink"
                  : "border-paper/40 text-paper/80 hover:border-paper",
              )}
              aria-pressed={extras.mode === m}
            >
              {m === "proportional" ? "Fair share" : "Split evenly"}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs font-bold">
            Tax
            <input
              type="number"
              min={0}
              step="0.01"
              value={extras.tax || ""}
              placeholder="0"
              onChange={(e) =>
                setExtras({ tax: Math.max(0, parseFloat(e.target.value) || 0) })
              }
              className="h-8 w-20 rounded-lg border-2 border-paper/60 bg-ink px-2 text-right font-mono text-xs font-bold text-paper outline-none focus:border-accent"
              aria-label="Tax amount"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-bold">
            Tip
            <input
              type="number"
              min={0}
              step="0.01"
              value={extras.tip || ""}
              placeholder="0"
              onChange={(e) =>
                setExtras({ tip: Math.max(0, parseFloat(e.target.value) || 0) })
              }
              className="h-8 w-20 rounded-lg border-2 border-paper/60 bg-ink px-2 text-right font-mono text-xs font-bold text-paper outline-none focus:border-accent"
              aria-label="Tip amount"
            />
          </label>
        </div>
        <p className="w-full text-xs font-medium text-paper/70">
          {extras.mode === "proportional"
            ? "Tax & tip are added on top of each person's items, proportionally."
            : `Tax & tip are divided equally between everyone at the table.`}
          {" "}Currency: {CURRENCIES[currency].symbol}
        </p>
      </div>
    </div>
  );
}
