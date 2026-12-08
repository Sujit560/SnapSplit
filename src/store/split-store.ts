"use client";

import { create } from "zustand";
import {
  PERSON_COLORS,
  type CurrencyCode,
  type ExtraMode,
  type Item,
  type ScanResult,
  type SplitState,
} from "@/lib/types";

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}

const EMPTY_META = { merchant: "", date: null, total: null };

interface SplitStore extends SplitState {
  // actions
  addPerson: (name: string) => void;
  removePerson: (id: string) => void;
  renamePerson: (id: string, name: string) => void;
  toggleAssign: (itemId: string, personId: string) => void;
  assignAllTo: (itemId: string) => void;
  clearItem: (itemId: string) => void;
  assignEveryoneToAll: () => void;
  clearAllAssignments: () => void;
  updateItem: (itemId: string, patch: Partial<Pick<Item, "name" | "price" | "qty">>) => void;
  removeItem: (itemId: string) => void;
  addItem: (name?: string, price?: number) => void;
  setExtras: (patch: { tax?: number; tip?: number }) => void;
  setMode: (mode: ExtraMode) => void;
  setCurrency: (c: CurrencyCode) => void;
  loadReceipt: (scan: ScanResult) => void;
  loadState: (state: Partial<SplitState>) => void;
  reset: () => void;
}

const initial: SplitState = {
  people: [],
  items: [],
  extras: { tax: 0, tip: 0, mode: "proportional" },
  currency: "INR",
  meta: EMPTY_META,
};

export const useSplit = create<SplitStore>((set, get) => ({
  ...initial,

  addPerson: (name) => {
    const clean = name.trim().slice(0, 22);
    if (!clean) return;
    const { people } = get();
    const color = PERSON_COLORS[people.length % PERSON_COLORS.length];
    set({ people: [...people, { id: uid(), name: clean, color }] });
  },

  removePerson: (id) =>
    set((s) => ({
      people: s.people.filter((p) => p.id !== id),
      items: s.items.map((it) => ({
        ...it,
        assignees: it.assignees.filter((a) => a !== id),
      })),
    })),

  renamePerson: (id, name) =>
    set((s) => ({
      people: s.people.map((p) =>
        p.id === id ? { ...p, name: name.trim().slice(0, 22) || p.name } : p,
      ),
    })),

  toggleAssign: (itemId, personId) =>
    set((s) => ({
      items: s.items.map((it) => {
        if (it.id !== itemId) return it;
        const has = it.assignees.includes(personId);
        return {
          ...it,
          assignees: has
            ? it.assignees.filter((a) => a !== personId)
            : [...it.assignees, personId],
        };
      }),
    })),

  assignAllTo: (itemId) =>
    set((s) => ({
      items: s.items.map((it) =>
        it.id === itemId ? { ...it, assignees: s.people.map((p) => p.id) } : it,
      ),
    })),

  clearItem: (itemId) =>
    set((s) => ({
      items: s.items.map((it) =>
        it.id === itemId ? { ...it, assignees: [] } : it,
      ),
    })),

  assignEveryoneToAll: () =>
    set((s) => ({
      items: s.items.map((it) => ({
        ...it,
        assignees: s.people.map((p) => p.id),
      })),
    })),

  clearAllAssignments: () =>
    set((s) => ({ items: s.items.map((it) => ({ ...it, assignees: [] })) })),

  updateItem: (itemId, patch) =>
    set((s) => ({
      items: s.items.map((it) =>
        it.id === itemId
          ? {
              ...it,
              name: patch.name?.trim() || it.name,
              price: Number.isFinite(patch.price as number)
                ? Math.max(0, Math.round((patch.price as number) * 100) / 100)
                : it.price,
              qty: Math.max(1, Math.round(patch.qty ?? it.qty)),
            }
          : it,
      ),
    })),

  removeItem: (itemId) =>
    set((s) => ({ items: s.items.filter((it) => it.id !== itemId) })),

  addItem: (name = "New item", price = 0) =>
    set((s) => ({
      items: [
        ...s.items,
        { id: uid(), name, price, qty: 1, assignees: [] },
      ],
    })),

  setExtras: (patch) =>
    set((s) => ({
      extras: {
        ...s.extras,
        tax: patch.tax != null ? Math.max(0, patch.tax) : s.extras.tax,
        tip: patch.tip != null ? Math.max(0, patch.tip) : s.extras.tip,
      },
    })),

  setMode: (mode) => set((s) => ({ extras: { ...s.extras, mode } })),

  setCurrency: (currency) => set({ currency }),

  loadReceipt: (scan) =>
    set(() => ({
      items: scan.items.map((it) => ({
        id: uid(),
        name: it.name,
        price: it.price,
        qty: Math.max(1, it.qty || 1),
        assignees: [],
      })),
      extras: {
        ...get().extras,
        tax: scan.tax ?? 0,
        tip: scan.tip ?? 0,
      },
      meta: {
        merchant: scan.merchant || "Scanned receipt",
        date: scan.date,
        total: scan.total,
      },
    })),

  loadState: (state) =>
    set((s) => ({
      people: state.people ?? s.people,
      items: state.items ?? s.items,
      extras: { ...s.extras, ...(state.extras ?? {}) },
      currency: state.currency ?? s.currency,
      meta: state.meta ?? s.meta,
    })),

  reset: () => set({ ...initial, meta: { ...EMPTY_META } }),
}));

/* Selectors */
export const selectPeople = (s: SplitStore) => s.people;
export const selectItems = (s: SplitStore) => s.items;
