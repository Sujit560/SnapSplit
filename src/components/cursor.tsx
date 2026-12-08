"use client";

import { useEffect, useRef } from "react";

/**
 * Neo custom cursor: an ink dot glued to the pointer + a lagging ring that
 * reacts to interactive elements. Only mounts for fine pointers (mouse),
 * never on touch devices. Elements can opt into a floating label via
 * data-cursor-label="DROP IT".
 */
export function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Show the custom cursor on any non-touch-primary device (real desktops,
    // laptops). Touch phones/tablets keep the native tap behavior.
    const touchPrimary =
      window.matchMedia("(pointer: coarse)").matches &&
      (navigator.maxTouchPoints > 0 || "ontouchstart" in window);
    if (touchPrimary) return;
    document.documentElement.classList.add("cursor-custom");

    const pos = { x: -100, y: -100 };
    const ring = { x: -100, y: -100 };
    let hovering = false;
    let pressed = false;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest(
        "a, button, input, select, textarea, label, [data-cursor='hover'], [role='button']",
      );
      hovering = Boolean(interactive);
      const text =
        interactive?.getAttribute("data-cursor-label") ??
        (target?.closest("[data-cursor-label]") as HTMLElement | null)?.getAttribute(
          "data-cursor-label",
        ) ??
        "";
      if (labelRef.current) {
        labelRef.current.textContent = text;
        labelRef.current.classList.toggle("is-active", Boolean(text));
      }
    };

    const onDown = () => (pressed = true);
    const onUp = () => (pressed = false);

    const loop = () => {
      ring.x += (pos.x - ring.x) * 0.18;
      ring.y += (pos.y - ring.y) * 0.18;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate(${ring.x}px, ${ring.y}px) translate(-50%, -50%)`;
        ringRef.current.classList.toggle("is-hover", hovering && !pressed);
        ringRef.current.classList.toggle("is-press", pressed);
      }
      if (labelRef.current) {
        labelRef.current.style.transform = `translate(${pos.x}px, ${pos.y + 34}px) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    raf = requestAnimationFrame(loop);

    return () => {
      document.documentElement.classList.remove("cursor-custom");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden />
      <div ref={dotRef} className="cursor-dot" aria-hidden />
      <div ref={labelRef} className="cursor-label" aria-hidden />
    </>
  );
}
