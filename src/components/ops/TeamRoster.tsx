"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { MessageCircle, Phone, Star } from "lucide-react";
import { FIELD_GROUPS } from "@/data/fieldGroups";
import { db } from "@/lib/db";
import { useActiveGroup } from "@/lib/hooks/useActiveGroup";
import { Badge } from "@/components/ui/badge";

export function TeamRoster() {
  const team = useLiveQuery(() => db.team.orderBy("sortOrder").toArray(), []) ?? [];
  const { groupId } = useActiveGroup();

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-slate-500">
        Official GRDA recce groups. Tap the group chip in the header anytime to
        switch which group this device is logging for.
      </p>

      {FIELD_GROUPS.map((group) => {
        const members = team.filter((m) => m.group === group.id);
        const isActive = groupId === group.id;
        return (
          <section
            key={group.id}
            className={`rounded-xl border bg-white p-4 shadow-sm ${
              isActive ? "border-slate-900" : "border-slate-200"
            }`}
          >
            <div className="mb-1 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold tracking-tight text-slate-900">
                  {group.shortLabel} · {group.segmentLabel}
                </h3>
                <p className="font-mono text-[11px] text-slate-500">
                  {group.startChainage} → {group.endChainage}
                </p>
              </div>
              {isActive && (
                <Badge className="bg-slate-900 text-white">This device</Badge>
              )}
            </div>
            <p className="mb-3 text-xs text-slate-500">
              {members.length} personnel
            </p>
            <ul className="space-y-2.5">
              {members.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 truncate text-sm font-semibold">
                      {(m.isLead || m.isMapReader) && (
                        <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-500" />
                      )}
                      {m.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">{m.role}</p>
                  </div>
                  {m.phone ? (
                    <div className="flex shrink-0 gap-1.5">
                      <a
                        href={`tel:${m.phone}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white"
                        aria-label={`Call ${m.name}`}
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                      <a
                        href={`https://wa.me/${(m.whatsapp || m.phone).replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white"
                        aria-label={`WhatsApp ${m.name}`}
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
