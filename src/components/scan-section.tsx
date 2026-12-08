"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import {
  Camera,
  ScanLine,
  UploadCloud,
  Sparkles,
  ImageDown,
  Loader2,
  TriangleAlert,
  PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useSplit } from "@/store/split-store";
import { SAMPLE_SCAN } from "@/lib/sample";
import type { ScanResult } from "@/lib/types";

type Phase = "idle" | "scanning" | "error";

/** Downscale + compress an image file client-side for fast uploads. */
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1400;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale >= 1 && file.size < 2.5 * 1024 * 1024) return file;
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85),
    );
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", {
      type: "image/jpeg",
    });
  } catch {
    return file;
  }
}

export function ScanSection() {
  const loadReceipt = useSplit((s) => s.loadReceipt);
  const addItem = useSplit((s) => s.addItem);
  const scrollToItems = () =>
    document.getElementById("items")?.scrollIntoView({ behavior: "smooth" });

  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError("");
      setResult(null);
      setPreviewUrl(URL.createObjectURL(file));
      setPhase("scanning");
      try {
        const shrunk = await shrinkImage(file);
        const form = new FormData();
        form.append("image", shrunk);
        const res = await fetch("/api/scan", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) {
          setError(data?.error ?? "Scan failed. Try another photo.");
          setPhase("error");
          return;
        }
        const scan = data as ScanResult;
        loadReceipt(scan);
        setResult(scan);
        setPhase("idle");
        window.setTimeout(scrollToItems, 350);
      } catch {
        setError("Network error while scanning. Please try again.");
        setPhase("error");
      }
    },
    [loadReceipt],
  );

  // paste an image straight from the clipboard
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) =>
        f.type.startsWith("image/"),
      );
      if (file) void handleFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFile]);

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.type.startsWith("image/"),
    );
    if (file) void handleFile(file);
  };

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = ""; // allow re-picking the same file
  };

  const tryDemo = () => {
    setError("");
    setPreviewUrl("/sample-receipt.png");
    loadReceipt(SAMPLE_SCAN);
    setResult(SAMPLE_SCAN);
    window.setTimeout(scrollToItems, 350);
  };

  return (
    <section id="scan" className="scroll-mt-24">
      <SectionHeading
        step="01"
        title="Scan the bill"
        hint="One photo. Every item extracted."
      />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          data-cursor-label="DROP THE BILL HERE"
          className={cn(
            "relative overflow-hidden rounded-2xl border-[2.5px] border-dashed bg-card p-6 shadow-neo transition-all duration-200 sm:p-8",
            dragging
              ? "border-solid border-ink bg-accent/30 scale-[1.01]"
              : "border-ink/60",
          )}
        >
          {phase === "scanning" && (
            <div className="absolute inset-0 z-10">
              <div className="absolute inset-0 bg-ink/80 backdrop-blur-[2px]" />
              <div className="absolute left-4 right-4 h-[3px] bg-accent shadow-[0_0_16px_var(--color-accent)] anim-scanline" />
              <div className="relative z-10 flex h-full flex-col items-center justify-center gap-3 text-center">
                <Loader2 className="size-8 animate-spin text-accent" strokeWidth={2.5} />
                <p className="font-display text-sm uppercase tracking-widest text-accent">
                  Reading the bill…
                </p>
                <p className="text-xs font-medium text-paper/70">
                  Vision model is extracting items, tax &amp; tip
                </p>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onPick}
          />
          {/* capture="environment" opens the rear camera on phones */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={onPick}
          />

          {previewUrl ? (
            <div className="flex flex-col items-center gap-4">
              <div className="relative max-h-64 w-auto overflow-hidden rounded-xl border-[2.5px] border-ink shadow-neo-sm receipt-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Receipt preview"
                  className="max-h-64 w-auto object-contain"
                />
              </div>
              {result ? (
                <Badge className="anim-pop bg-ok text-ink">
                  <Sparkles className="size-3" />
                  {result.items.length} items extracted
                  {result.merchant ? ` · ${result.merchant}` : ""}
                </Badge>
              ) : null}
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={() => fileInputRef.current?.click()}>
                  <UploadCloud className="size-4" />
                  Another photo
                </Button>
                <Button
                  size="sm"
                  variant="paper"
                  onClick={() => {
                    setPreviewUrl(null);
                    setResult(null);
                    setPhase("idle");
                  }}
                >
                  Clear
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="anim-float grid size-16 place-items-center rounded-2xl border-[2.5px] border-ink bg-accent shadow-neo-sm">
                <ScanLine className="size-8" strokeWidth={2.25} />
              </div>
              <div>
                <h3 className="font-display text-xl sm:text-2xl">
                  Snap the restaurant bill
                </h3>
                <p className="mx-auto mt-1 max-w-sm text-sm font-medium text-ink-soft">
                  Drop a photo here, paste from clipboard, or use your camera.
                  AI reads every line item in seconds.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => cameraInputRef.current?.click()}>
                  <Camera className="size-4" />
                  Camera
                </Button>
                <Button variant="paper" onClick={() => fileInputRef.current?.click()}>
                  <UploadCloud className="size-4" />
                  Upload
                </Button>
                <Button variant="paper" onClick={tryDemo}>
                  <ImageDown className="size-4" />
                  Try sample bill
                </Button>
              </div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                <kbd className="rounded-md border-2 border-ink bg-paper px-1.5 py-0.5 font-mono text-[10px]">
                  Ctrl
                </kbd>
                +
                <kbd className="rounded-md border-2 border-ink bg-paper px-1.5 py-0.5 font-mono text-[10px]">
                  V
                </kbd>
                to paste a screenshot
              </p>
            </div>
          )}
        </div>

        {/* Side panel: status / manual entry */}
        <div className="flex flex-col gap-4">
          {error && (
            <div className="anim-pop flex items-start gap-2.5 rounded-2xl border-[2.5px] border-ink bg-danger/20 p-4 shadow-neo-sm">
              <TriangleAlert className="mt-0.5 size-5 shrink-0" strokeWidth={2.5} />
              <div>
                <p className="text-sm font-bold">Scan problem</p>
                <p className="mt-0.5 text-sm font-medium text-ink-soft">{error}</p>
                <Button size="sm" className="mt-2.5" onClick={() => addItem()}>
                  <PenLine className="size-3.5" />
                  Add items manually
                </Button>
              </div>
            </div>
          )}

          <div className="rounded-2xl border-[2.5px] border-ink bg-card p-5 shadow-neo">
            <h3 className="font-display text-base">How it works</h3>
            <ol className="mt-3 space-y-2.5">
              {[
                "Photograph the whole bill — top to bottom",
                "AI pulls out items, tax and tip",
                "Add your friends",
                "Tap items, tap people — totals update live",
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm font-medium">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-accent font-display text-[11px]">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border-[2.5px] border-ink bg-ink p-5 text-paper shadow-neo">
            <p className="text-sm font-semibold leading-relaxed">
              <span className="text-accent">Privacy note:</span> photos are sent
              only to the vision API for extraction and never stored. Split
              sessions stay in your browser until you share a link.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SectionHeading({
  step,
  title,
  hint,
}: {
  step: string;
  title: string;
  hint: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-2">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl border-[2.5px] border-ink bg-accent font-display text-lg shadow-neo-sm">
        {step}
      </span>
      <div>
        <h2 className="font-display text-2xl leading-none sm:text-3xl">{title}</h2>
        <p className="mt-1.5 text-sm font-semibold text-ink-soft">{hint}</p>
      </div>
    </div>
  );
}
