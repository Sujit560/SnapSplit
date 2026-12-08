/* Pure split-math engine — no React, no store. Easy to reason about and test. */

import {
  CURRENCIES,
  type CurrencyCode,
  type ExtraMode,
  type Item,
  type Person,
} from "./types";

export function money(value: number, currency: CurrencyCode): string {
  const safe = Number.isFinite(value) ? value : 0;
  try {
    return new Intl.NumberFormat(CURRENCIES[currency].locale, {
      style: "currency",
      currency,
      maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
      minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    }).format(safe);
  } catch {
    return `${CURRENCIES[currency].symbol}${safe.toFixed(2)}`;
  }
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function itemsSubtotal(items: Item[]): number {
  return round2(items.reduce((sum, it) => sum + (Number(it.price) || 0), 0));
}

export function assignedSubtotal(items: Item[]): number {
  return round2(
    items.reduce(
      (sum, it) =>
        it.assignees.length > 0 ? sum + (Number(it.price) || 0) : sum,
      0,
    ),
  );
}

export function unassignedSubtotal(items: Item[]): number {
  return round2(itemsSubtotal(items) - assignedSubtotal(items));
}

/** Per-assignee share for one item (equal split among assignees). */
export function itemSharePerPerson(item: Item, personId: string): number {
  if (item.assignees.length === 0) return 0;
  if (!item.assignees.includes(personId)) return 0;
  return round2((Number(item.price) || 0) / item.assignees.length);
}

export interface PersonBreakdown {
  person: Person;
  itemsTotal: number;
  extrasShare: number;
  total: number;
  itemCount: number;
}

export interface SplitResult {
  itemsTotal: number;
  assignedTotal: number;
  unassignedTotal: number;
  extrasTotal: number;
  grandTotal: number;
  receiptTotal: number | null;
  diffFromReceipt: number | null; // grandTotal - receiptTotal
  perPerson: PersonBreakdown[];
  assignedRatio: number; // 0..1
}

/**
 * Compute the whole settlement.
 * extras mode:
 *  - proportional: each person pays extras in proportion to their assigned items subtotal
 *  - equal: extras split evenly across every person in the session
 * Unassigned items are nobody's debt; they surface as `unassignedTotal`.
 */
export function computeSplit(
  people: Person[],
  items: Item[],
  tax: number,
  tip: number,
  mode: ExtraMode,
  receiptTotal: number | null,
): SplitResult {
  const itemsTotal = itemsSubtotal(items);
  const assignedTotal = assignedSubtotal(items);
  const unassignedTotal = round2(itemsTotal - assignedTotal);
  const extrasTotal = round2((Number(tax) || 0) + (Number(tip) || 0));

  const itemTotals = new Map<string, number>();
  for (const p of people) itemTotals.set(p.id, 0);
  for (const it of items) {
    const per = (Number(it.price) || 0) / Math.max(it.assignees.length, 1);
    for (const id of it.assignees) {
      if (itemTotals.has(id)) {
        itemTotals.set(id, (itemTotals.get(id) || 0) + per);
      }
    }
  }

  const extrasFor = (personItems: number): number => {
    if (extrasTotal === 0) return 0;
    if (mode === "equal") {
      return people.length > 0 ? extrasTotal / people.length : 0;
    }
    if (assignedTotal <= 0) return 0;
    return (personItems / assignedTotal) * extrasTotal;
  };

  const perPerson: PersonBreakdown[] = people.map((person) => {
    const itemsPart = round2(itemTotals.get(person.id) || 0);
    const extrasPart = round2(extrasFor(itemsPart));
    return {
      person,
      itemsTotal: itemsPart,
      extrasShare: extrasPart,
      total: round2(itemsPart + extrasPart),
      itemCount: items.filter((it) => it.assignees.includes(person.id)).length,
    };
  });

  const grandTotal = round2(perPerson.reduce((s, p) => s + p.total, 0));
  const diffFromReceipt =
    receiptTotal != null && receiptTotal > 0
      ? round2(itemsTotal + extrasTotal - receiptTotal)
      : null;

  return {
    itemsTotal,
    assignedTotal,
    unassignedTotal,
    extrasTotal,
    grandTotal,
    receiptTotal,
    diffFromReceipt,
    perPerson,
    assignedRatio: itemsTotal > 0 ? assignedTotal / itemsTotal : 0,
  };
}

/** Plain-text summary for clipboard sharing. */
export function summaryToText(
  result: SplitResult,
  merchant: string,
  currency: CurrencyCode,
): string {
  const lines: string[] = [];
  lines.push(`*${merchant || "Bill"} — split summary*`);
  lines.push("");
  for (const p of result.perPerson) {
    lines.push(
      `${p.person.name}: ${money(p.total, currency)}  (items ${money(
        p.itemsTotal,
        currency,
      )} + share of tax/tip ${money(p.extrasShare, currency)})`,
    );
  }
  if (result.unassignedTotal > 0) {
    lines.push("");
    lines.push(`Still unassigned: ${money(result.unassignedTotal, currency)}`);
  }
  lines.push("");
  lines.push(`Bill total: ${money(result.itemsTotal + result.extrasTotal, currency)}`);
  return lines.join("\n");
}
