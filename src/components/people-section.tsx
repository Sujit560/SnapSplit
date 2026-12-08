"use client";

import { useState, type FormEvent } from "react";
import { UserPlus, Users, Trash2, X, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PersonAvatar } from "@/components/person-avatar";
import { useSplit } from "@/store/split-store";
import { computeSplit, money } from "@/lib/split";
import { SectionHeading } from "./scan-section";

const QUICK_NAMES = ["You", "Aarav", "Priya", "Dev", "Meera", "Sam"];

export function PeopleSection() {
  const people = useSplit((s) => s.people);
  const addPerson = useSplit((s) => s.addPerson);
  const removePerson = useSplit((s) => s.removePerson);
  const items = useSplit((s) => s.items);
  const extras = useSplit((s) => s.extras);
  const currency = useSplit((s) => s.currency);
  const meta = useSplit((s) => s.meta);

  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const result = computeSplit(people, items, extras.tax, extras.tip, extras.mode, meta.total);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    addPerson(name);
    setName("");
  };

  const addQuick = (n: string) => {
    if (!people.some((p) => p.name.toLowerCase() === n.toLowerCase())) {
      addPerson(n);
    }
  };

  const startEdit = (id: string, current: string) => {
    setEditingId(id);
    setEditValue(current);
  };

  const commitEdit = () => {
    if (editingId) {
      useSplit.getState().renamePerson(editingId, editValue);
    }
    setEditingId(null);
    setEditValue("");
  };

  return (
    <section id="people" className="scroll-mt-24">
      <SectionHeading
        step="02"
        title="Who's splitting?"
        hint="Add everyone at the table — colors keep it fun."
      />

      <form onSubmit={submit} className="flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Friend's name…"
          aria-label="New person name"
          maxLength={22}
          className="h-12 flex-1 text-base"
        />
        <Button type="submit" size="lg" disabled={!name.trim()} aria-label="Add person">
          <UserPlus className="size-5" strokeWidth={2.5} />
          <span className="hidden sm:inline">Add</span>
        </Button>
      </form>

      {/* Quick-add chips: stay visible while there are unused suggestions */}
      {QUICK_NAMES.filter(
        (n) => !people.some((p) => p.name.toLowerCase() === n.toLowerCase()),
      ).length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-ink-soft">Quick add:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK_NAMES.filter(
              (n) => !people.some((p) => p.name.toLowerCase() === n.toLowerCase()),
            ).map((n) => (
              <Button
                key={n}
                variant="paper"
                size="chip"
                onClick={() => addQuick(n)}
              >
                + {n}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* People grid */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {people.map((p, idx) => {
          const breakdown = result.perPerson.find((b) => b.person.id === p.id);
          return (
            <div
              key={p.id}
              className="anim-pop group relative rounded-2xl border-[2.5px] border-ink bg-card p-3.5 shadow-neo-sm transition-transform hover:-translate-y-0.5"
              style={{ animationDelay: `${idx * 40}ms` }}
            >
              <button
                onClick={() => removePerson(p.id)}
                aria-label={`Remove ${p.name}`}
                className="absolute -right-2.5 -top-2.5 z-10 grid size-7 place-items-center rounded-full border-[2px] border-ink bg-card text-ink opacity-0 transition-opacity hover:bg-danger focus-visible:opacity-100 group-hover:opacity-100"
              >
                <X className="size-3.5" strokeWidth={3} />
              </button>

              <div className="flex items-center gap-2.5">
                <PersonAvatar person={p} size="lg" />
                <div className="min-w-0 flex-1">
                  {editingId === p.id ? (
                    <Input
                      autoFocus
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={commitEdit}
                      onKeyDown={(e) => e.key === "Enter" && commitEdit()}
                      className="h-8 px-2 text-sm"
                      aria-label="Edit name"
                    />
                  ) : (
                    <button
                      onClick={() => startEdit(p.id, p.name)}
                      className="flex items-center gap-1.5 truncate font-display text-base leading-tight"
                      aria-label={`Rename ${p.name}`}
                    >
                      <span className="truncate">{p.name}</span>
                      <Pencil className="size-3 shrink-0 opacity-40" />
                    </button>
                  )}
                  <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-ink-soft">
                    {money(breakdown?.total ?? 0, currency)}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t-2 border-dashed border-ink/20 pt-2">
                <Badge variant="paper" className="text-[10px]">
                  {breakdown?.itemCount ?? 0} items
                </Badge>
                {(breakdown?.extrasShare ?? 0) > 0 && (
                  <Badge variant="ink" className="text-[10px]">
                    +{money(breakdown!.extrasShare, currency)} tax/tip
                  </Badge>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {people.length === 0 ? (
        <div className="mt-5 flex items-center gap-3 rounded-2xl border-[2.5px] border-dashed border-ink/40 bg-card/60 p-4 text-sm font-semibold text-ink-soft">
          <Users className="size-5 shrink-0" />
          No one yet. Add at least one person — you can also add yourself.
        </div>
      ) : null}

      {people.length > 0 && (
        <button
          onClick={() => {
            for (const p of people) removePerson(p.id);
          }}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft underline underline-offset-4 hover:text-danger"
        >
          <Trash2 className="size-3.5" />
          Remove everyone
        </button>
      )}
    </section>
  );
}
