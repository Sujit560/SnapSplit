# SplitSnap — Receipt Scanner & Expense Splitter

**Snap the bill. Tap to split.**

SplitSnap is a full-stack prototype that turns a photo of a restaurant bill into a fair, live-split expense sheet. Photograph the receipt — AI extracts every line item, tax and tip — then tap items to hand them to friends and watch the totals settle in real time.

<p align="center">
  <img src="docs/screenshots/hero.png" alt="SplitSnap hero screen" width="820" />
</p>

<p align="center">
  <img src="docs/screenshots/items.png" alt="Tap &amp; assign board with live totals" width="530" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile.png" alt="SplitSnap on a 375px phone" width="205" />
</p>

<p align="center">
  <img src="docs/screenshots/summary.png" alt="Settlement summary with receipt validation" width="820" />
</p>

---

## Features

### Scan
- **Real AI OCR** — receipt photos are sent to the GLM-4.6V vision model, which returns structured JSON: line items, quantities, tax, tip and grand total.
- **Every input path covered** — rear-camera capture on phones, file upload, drag & drop, and `Ctrl+V` paste of a screenshot.
- **Client-side downscaling** — images are resized/compressed in the browser before upload for fast, reliable scans.
- **Sample bill** — one click loads a demo receipt (with its source image) so the whole flow can be tried without any photo.

### Split (the fun part)
- **Tap to assign** — each item card shows a chip for every person at the table; tap to assign, tap again to remove. Assigned chips fill with the person's color and show their live share (e.g. "You ₹240").
- **Live totals everywhere** — animated counters (requestAnimationFrame, cubic ease-out) update the per-person amounts, the assignment progress bar and a grand-total chip in the floating nav the instant anything changes.
- **Bulk actions** — "Everyone → everything", "Clear assignments", per-item All/None.
- **Editable everything** — inline-edit item names and prices, delete rows, add manual items when the OCR misses one.

### Settle
- **Fair tax & tip** — extras are distributed *proportionally* to what each person ordered, or *evenly* per head. One toggle.
- **Receipt validation** — items + tax + tip are checked against the printed grand total; you get a green "Matches the receipt total" badge or a red mismatch warning with the exact difference.
- **Share & settle** — copy a plain-text summary to WhatsApp, or generate a share link that persists the whole split on the backend (`?s=<id>`).
- **Currency switcher** — INR, USD, EUR, GBP with proper `Intl.NumberFormat` formatting.

### Experience
- **Minimal neo-brutalist UI** — dotted-paper background, 2.5px ink borders, hard offset shadows, electric-lime accent.
- **Custom reactive cursor** — an ink dot + lagging ring that expands over interactive elements and renders contextual labels ("DROP THE BILL HERE"). Automatically disabled on touch devices.
- **Highlighted section bar** — a floating pill nav (Scan / People / Items / Summary) that highlights the active section via `IntersectionObserver` and smooth-scrolls anywhere on the page, plus a top scroll-progress bar.
- **Fully responsive at 375px** — mobile-first layout, bottom-anchored nav, big tap targets.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 (CSS-first `@theme` tokens) |
| Components | shadcn/ui conventions — Button, Input, Card, Badge, Label (`cva` + Radix Slot/Label) |
| State | Zustand |
| Icons | lucide-react |
| Fonts | Self-hosted via Fontsource (Archivo Black, Space Grotesk, JetBrains Mono) |
| Vision OCR | `z-ai-web-dev-sdk` → GLM-4.6V |
| Persistence | Filesystem-backed JSON sessions (`.data/sessions/`) |

---

## Getting started

### Prerequisites
- **Node.js 20.9+** (built and tested on Node 24)
- **Z.AI API credentials** for the vision model (the OCR endpoint needs them; everything else runs fully client-side)

### 1. Configure the AI SDK

The SDK reads a `.z-ai-config` file (JSON) from the project root, your home directory, or `/etc`:

```json
{
  "baseUrl": "https://api.example.com/v1",
  "apiKey": "YOUR_API_KEY"
}
```

> `baseUrl` must include the `/v1` prefix. Without valid credentials the app still works — only the photo-scan endpoint will fail, and you can use the sample bill or manual entry.

### 2. Install & run

```bash
# clone your fork/copy of the repo
npm install

# start the dev server (Turbopack)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and load the sample bill.

### 3. Production build

```bash
npm run build
npm start
```

---

## How the split math works

The engine lives in [`src/lib/split.ts`](src/lib/split.ts) as pure, testable functions:

1. **Items** — every item is split equally among its assignees:
   `share_per_person = item.price / assignees.length`
2. **Tax + tip** — distributed either:
   - *Fair share*: each person pays `extras × (their items subtotal / assigned items total)`, or
   - *Even split*: `extras / people.length` per person.
3. **Validation** — `items total + tax + tip` is compared against the receipt's printed grand total; any difference beyond a penny is surfaced as a warning.
4. **Unassigned items** are never silently charged to anyone — they accumulate into a visible "unassigned" amount until you hand them out.

All amounts are rounded to 2 decimals with `Math.round((n + EPSILON) * 100) / 100`.

---

## API reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/scan` | `POST` | Multipart `image` field → vision OCR → `{ merchant, date, currency, items[{name, qty, price}], tax, tip, total }` |
| `/api/sessions` | `POST` | Save a split session → `{ id }` |
| `/api/sessions/:id` | `GET` | Load a saved session (used by share links) |
| `/api/sessions/:id` | `PUT` | Update an existing session (used by debounced autosave) |

The client autosaves every state change (1.2s debounce) once anything exists, silently creating a session and reflecting its id in the URL. Sessions are plain JSON files under `.data/sessions/` — delete the folder to wipe all data.

---

## Project structure

```
src/
├── app/
│   ├── api/scan/route.ts          # vision OCR endpoint (GLM-4.6V)
│   ├── api/sessions/route.ts      # session create
│   ├── api/sessions/[id]/route.ts # session read/update
│   ├── globals.css                # design tokens, neo utilities, cursor, animations
│   ├── layout.tsx                 # fonts + metadata
│   └── page.tsx                   # hero + section assembly
├── components/
│   ├── cursor.tsx                 # custom dot + lagging ring cursor
│   ├── scroll-progress.tsx        # top highlighted progress bar
│   ├── floating-nav.tsx           # highlighted section bar + live total chip
│   ├── scan-section.tsx           # camera / upload / paste / demo bill
│   ├── people-section.tsx         # add friends, quick-add chips
│   ├── items-section.tsx          # tap & assign board, extras editor
│   ├── summary-section.tsx        # settlement, validation, share
│   ├── session-sync.tsx           # autosave + ?s= rehydration
│   ├── count-up.tsx               # animated numbers
│   ├── person-avatar.tsx          # avatars & toggle chips
│   └── ui/                        # shadcn-style primitives
├── lib/
│   ├── split.ts                   # pure split-math engine
│   ├── types.ts                   # domain types, currencies, colors
│   └── sample.ts                  # demo bill data
└── store/
    └── split-store.ts             # Zustand store + actions
```

---

## Privacy notes

- Receipt photos go only to the vision API for extraction and are **never stored**.
- Split sessions contain names, item names and amounts only — no photos, no accounts.
- Everything works offline of the AI endpoint except the scan step (sample bill and manual entry included).

## Ideas for the next iteration

- Rounding rules ("who covers the extra ₹0.01")
- Per-unit quantity assignment (2 burgers, 2 different people)
- Multiple payers / who-paid settlement (net balances between friends)
- Export to CSV / UPI payment deep links
- PWA install + offline cache

## License

MIT — use it, fork it, ship it.
