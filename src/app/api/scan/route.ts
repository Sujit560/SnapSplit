import { NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import type { ScanResult } from "@/lib/types";

const OCR_PROMPT = `You are a highly accurate receipt OCR engine. Look at this restaurant bill / receipt photo and extract structured data.

Rules:
- "items": every purchasable line item. For each: name (clean human-readable, no codes), qty (integer, default 1 if not printed) and price = the LINE TOTAL for that row (qty x unit price) as a number. Do NOT include taxes, service charges, tips, discounts, subtotal or grand total rows as items.
- "tax": sum of all taxes / GST / VAT / service charge rows (number, null if none).
- "tip": any tip / gratuity / service-charge-labeled-as-tip (number, null if none).
- "total": the final grand total payable (number, null if not printed).
- "merchant": restaurant / store name at the top (string, "" if unreadable).
- "date": printed date (string "YYYY-MM-DD" if readable, else null).
- "currency": ISO code guess from symbols or country, e.g. "INR", "USD" (string, null if unknown).
- If the photo is blurry, cropped, or not a receipt, still do your best; return empty items rather than failing.

Respond with ONLY this minified JSON, no markdown fences, no commentary:
{"merchant":string,"date":string|null,"currency":string|null,"items":[{"name":string,"qty":number,"price":number}],"tax":number|null,"tip":number|null,"total":number|null}`;

function extractJson(raw: string): unknown {
  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    // fall back to slicing from the first { to the last }
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Model did not return valid JSON");
  }
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(v * 100) / 100;
  if (typeof v === "string") {
    const parsed = parseFloat(v.replace(/[^0-9.\-]/g, ""));
    if (Number.isFinite(parsed)) return Math.round(parsed * 100) / 100;
  }
  return null;
}

function normalize(data: Record<string, unknown>): ScanResult {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items = rawItems
    .map((raw) => {
      const it = (raw ?? {}) as Record<string, unknown>;
      const name = String(it.name ?? "").trim().slice(0, 60);
      const price = num(it.price) ?? 0;
      const qtyRaw = num(it.qty) ?? 1;
      return { name, price, qty: Math.max(1, Math.round(qtyRaw)) };
    })
    .filter((it) => it.name.length > 0);

  return {
    merchant: String(data.merchant ?? "").trim().slice(0, 60),
    date: typeof data.date === "string" ? data.date : null,
    currency: typeof data.currency === "string" ? data.currency : null,
    items,
    tax: num(data.tax),
    tip: num(data.tip),
    total: num(data.total),
  };
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("image");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Send multipart/form-data with an 'image' field." },
        { status: 400 },
      );
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image too large (max 8 MB)." },
        { status: 413 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mime = file.type && file.type.startsWith("image/") ? file.type : "image/jpeg";
    const dataUrl = `data:${mime};base64,${buffer.toString("base64")}`;

    const zai = await ZAI.create();
    const response = await zai.chat.completions.createVision({
      model: "glm-4.6v",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: OCR_PROMPT },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
      thinking: { type: "disabled" },
    });

    const content = response.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: "Vision model returned an empty response." },
        { status: 502 },
      );
    }

    const parsed = extractJson(content) as Record<string, unknown>;
    const result = normalize(parsed);

    if (result.items.length === 0) {
      return NextResponse.json(
        {
          error:
            "Couldn't find any items on this photo. Make sure the whole bill is visible, well-lit and in focus — or add items manually below.",
        },
        { status: 422 },
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown scan error";
    console.error("[/api/scan]", message);
    return NextResponse.json(
      { error: `Scan failed: ${message}` },
      { status: 500 },
    );
  }
}
