/* Shared domain types for SplitSnap */

export type PersonId = string;
export type ItemId = string;

export interface Person {
  id: PersonId;
  name: string;
  color: string; // hex, from PERSON_COLORS
}

export interface Item {
  id: ItemId;
  name: string;
  price: number; // line total in major units (e.g. rupees)
  qty: number;
  assignees: PersonId[]; // split equally among these people
}

export type ExtraMode = "proportional" | "equal";

export interface Extras {
  tax: number;
  tip: number;
  mode: ExtraMode; // how tax+tip is distributed
}

export interface ReceiptMeta {
  merchant: string;
  date: string | null;
  total: number | null; // grand total printed on the receipt, if any
}

export interface SplitState {
  people: Person[];
  items: Item[];
  extras: Extras;
  currency: CurrencyCode;
  meta: ReceiptMeta;
}

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP";

export const CURRENCIES: Record<
  CurrencyCode,
  { symbol: string; label: string; locale: string }
> = {
  INR: { symbol: "₹", label: "INR ₹", locale: "en-IN" },
  USD: { symbol: "$", label: "USD $", locale: "en-US" },
  EUR: { symbol: "€", label: "EUR €", locale: "de-DE" },
  GBP: { symbol: "£", label: "GBP £", locale: "en-GB" },
};

export const PERSON_COLORS = [
  "#ff8fa3", // pink
  "#ffc75f", // amber
  "#9bde7e", // green
  "#7bdff2", // cyan
  "#b8b5ff", // lilac
  "#f4a261", // coral
  "#f9c6c9", // rose
  "#a3d977", // lime
];

/* Payload returned by POST /api/scan (vision OCR) */
export interface ScanResult {
  merchant: string;
  date: string | null;
  currency: string | null;
  items: { name: string; qty: number; price: number }[];
  tax: number | null;
  tip: number | null;
  total: number | null;
}
