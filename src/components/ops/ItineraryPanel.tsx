"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import type { TaskStatus } from "@/types";
import { cn } from "@/lib/utils";

const STATUS_CYCLE: TaskStatus[] = ["Pending", "In Progress", "Completed"];

export function ItineraryPanel() {
  const days =
    useLiveQuery(() => db.itinerary.orderBy("day").toArray(), []) ?? [];

  const cycleStatus = async (dayId: string, taskId: string, current: TaskStatus) => {
    const day = days.find((d) => d.id === dayId);
    if (!day) return;
    const idx = STATUS_CYCLE.indexOf(current);
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length]!;
    const tasks = day.tasks.map((t) =>
      t.id === taskId ? { ...t, status: next } : t
    );
    await db.itinerary.update(dayId, { tasks });
  };

  const updateNotes = async (dayId: string, notes: string) => {
    await db.itinerary.update(dayId, { notes });
  };

  return (
    <div className="space-y-3">
      {days.map((day) => {
        const done = day.tasks.filter((t) => t.status === "Completed").length;
        return (
          <section
            key={day.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <h3 className="text-base font-bold tracking-tight">
                Day {day.day}
              </h3>
              <span className="font-mono text-xs font-semibold text-slate-500">
                {day.date}
              </span>
            </div>
            <p className="mb-1 text-sm font-semibold text-slate-800">{day.title}</p>
            <p className="mb-3 text-xs leading-relaxed text-slate-500">
              {day.summary}
            </p>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Tasks · {done}/{day.tasks.length}
            </p>
            <ul className="mb-3 space-y-1.5">
              {day.tasks.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => cycleStatus(day.id, task.id, task.status)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-left"
                  >
                    <span className="text-sm font-medium text-slate-800">
                      {task.label}
                    </span>
                    <StatusPill status={task.status} />
                  </button>
                </li>
              ))}
            </ul>
            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                Live operational notes
              </span>
              <textarea
                className="min-h-16 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                defaultValue={day.notes}
                onBlur={(e) => updateNotes(day.id, e.target.value)}
                placeholder="Add field notes for this day…"
              />
            </label>
          </section>
        );
      })}
    </div>
  );
}

function StatusPill({ status }: { status: TaskStatus }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
        status === "Completed" && "bg-emerald-100 text-emerald-800",
        status === "In Progress" && "bg-amber-100 text-amber-900",
        status === "Pending" && "bg-slate-200 text-slate-700"
      )}
    >
      {status}
    </span>
  );
}
