"use client";

import { useEffect, useRef } from "react";
import { useSplit } from "@/store/split-store";

/**
 * Invisible glue between frontend and backend:
 * 1. On load, hydrates state from a shared session (?s=<id> in the URL).
 * 2. Auto-saves every change (debounced) to POST/PUT /api/sessions so the
 *    share link always holds the latest split.
 */
export function SessionSync() {
  const loaded = useRef(false);
  const sessionId = useRef<string | null>(null);
  const saving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // 1. hydrate from URL
    const params = new URLSearchParams(window.location.search);
    const shared = params.get("s");
    if (shared && /^[a-zA-Z0-9-]{6,64}$/.test(shared)) {
      sessionId.current = shared;
      fetch(`/api/sessions/${shared}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((state) => {
          if (state && typeof state === "object") {
            useSplit.getState().loadState(state);
          }
        })
        .catch(() => {
          /* missing or expired session — start fresh */
        })
        .finally(() => {
          loaded.current = true;
        });
    } else {
      loaded.current = true;
    }

    // 2. debounced autosave
    const save = async (state: unknown) => {
      if (!loaded.current || saving.current) return;
      saving.current = true;
      try {
        if (sessionId.current) {
          await fetch(`/api/sessions/${sessionId.current}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(state),
          });
        } else {
          const res = await fetch("/api/sessions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(state),
          });
          const { id } = await res.json();
          if (id) {
            sessionId.current = id;
            const url = new URL(window.location.href);
            url.searchParams.set("s", id);
            window.history.replaceState(null, "", url.toString());
          }
        }
      } catch {
        /* offline or backend hiccup — the UI still works fully client-side */
      } finally {
        saving.current = false;
      }
    };

    const unsubscribe = useSplit.subscribe((state) => {
      const hasContent = state.people.length > 0 || state.items.length > 0;
      if (!hasContent) return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        void save({
          people: state.people,
          items: state.items,
          extras: state.extras,
          currency: state.currency,
          meta: state.meta,
        });
      }, 1200);
    });

    return () => {
      unsubscribe();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return null;
}
