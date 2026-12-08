/* Demo bill so anyone can try the app instantly without a photo. */

import type { ScanResult } from "./types";

export const SAMPLE_SCAN: ScanResult = {
  merchant: "The Frying Pan Co.",
  date: "2026-12-06",
  currency: "INR",
  items: [
    { name: "Peri Peri Fries", qty: 1, price: 240 },
    { name: "Truffle Margherita", qty: 1, price: 420 },
    { name: "BBQ Chicken Pizza", qty: 1, price: 560 },
    { name: "Veggie Loaded Burger", qty: 2, price: 480 },
    { name: "Cold Coffee", qty: 2, price: 300 },
    { name: "Choco Lava Cake", qty: 3, price: 420 },
    { name: "Hummus & Pita", qty: 1, price: 260 },
  ],
  tax: 210,
  tip: 180,
  total: 3070,
};
