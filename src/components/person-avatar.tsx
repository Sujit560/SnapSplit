"use client";

import { cn } from "@/lib/utils";
import type { Person } from "@/lib/types";

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/** Small round avatar with the person's color + initials. */
export function PersonAvatar({
  person,
  size = "md",
  className,
}: {
  person: Person;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full border-[2px] border-ink font-display select-none",
        size === "sm" && "size-7 text-[10px]",
        size === "md" && "size-9 text-xs",
        size === "lg" && "size-12 text-sm",
        className,
      )}
      style={{ backgroundColor: person.color, color: "#16150f" }}
      aria-hidden
    >
      {initialsOf(person.name)}
    </span>
  );
}

/**
 * Toggle chip used on item cards: tap to assign / unassign a person.
 * Filled with the person's color when assigned.
 */
export function PersonToggle({
  person,
  assigned,
  onToggle,
  shareLabel,
}: {
  person: Person;
  assigned: boolean;
  onToggle: () => void;
  shareLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={assigned}
      aria-label={`${assigned ? "Remove" : "Assign"} ${person.name}${shareLabel ? `, share ${shareLabel}` : ""}`}
      className={cn(
        "group/toggle flex items-center gap-1.5 rounded-full border-[2px] border-ink py-1 pl-1 pr-2.5 transition-all duration-150 active:scale-95",
        assigned
          ? "shadow-neo-sm"
          : "bg-card opacity-60 hover:opacity-100 hover:shadow-neo-sm",
      )}
      style={assigned ? { backgroundColor: person.color } : undefined}
    >
      <PersonAvatar
        person={person}
        size="sm"
        className={cn("transition-transform", assigned && "border-ink")}
      />
      <span className="max-w-20 truncate text-xs font-bold">{person.name}</span>
      {assigned && shareLabel ? (
        <span className="font-mono text-[10px] font-bold tabular-nums">
          {shareLabel}
        </span>
      ) : null}
    </button>
  );
}
