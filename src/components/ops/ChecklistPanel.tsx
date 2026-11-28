"use client";

import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Check } from "lucide-react";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";

export function ChecklistPanel() {
  const items = useLiveQuery(() => db.checklist.toArray(), []);

  const byCategory = useMemo(() => {
    const rows = items ?? [];
    const map = new Map<string, typeof rows>();
    for (const item of rows) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [items]);

  const checklist = items ?? [];
  const done = checklist.filter((i) => i.checked).length;

  const toggle = async (id: string, checked: boolean) => {
    await db.checklist.update(id, { checked: !checked });
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-slate-800">
          Pre-deployment readiness
        </p>
        <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
          {done}/{checklist.length}
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-700 transition-all"
            style={{
              width: checklist.length
                ? `${(done / checklist.length) * 100}%`
                : "0%",
            }}
          />
        </div>
      </div>

      {byCategory.map(([category, list]) => (
        <section
          key={category}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            {category}
          </h3>
          <ul className="space-y-1.5">
            {list.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggle(item.id, item.checked)}
                  className="flex w-full items-center gap-3 rounded-lg px-1 py-2 text-left"
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2",
                      item.checked
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-slate-300 bg-white"
                    )}
                  >
                    {item.checked && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-medium",
                      item.checked ? "text-slate-400 line-through" : "text-slate-800"
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
