"use client";

import { useState } from "react";
import { CORRIDOR_SEGMENTS, CORRIDOR_TOTAL_KM, CORRIDOR_WAYPOINTS, MISSION } from "@/data/corridorData";
import { FIELD_GROUPS, DEFAULT_TEAM } from "@/data/fieldGroups";
import { printElement } from "@/lib/print";

const APP_URL = "https://grda-recce.vercel.app";
const QR_URL = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&data=${encodeURIComponent(APP_URL)}`;

export default function FieldCardPage() {
  const [hint, setHint] = useState<string | null>(null);

  const handlePrint = () => {
    try {
      printElement("#field-card-print", "Western Corridor Field Card");
      setHint("Print dialog should open — choose Save as PDF if needed.");
    } catch {
      try {
        window.print();
        setHint("Using browser print…");
      } catch {
        setHint("Print blocked — press ⌘P (Mac) or Ctrl+P (Windows).");
      }
    }
    setTimeout(() => setHint(null), 5000);
  };

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-900">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3 print:hidden">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
            GRDA · Ghana Army · RVNL
          </p>
          <h1 className="text-lg font-bold tracking-tight">Field Card</h1>
        </div>
        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={handlePrint}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white active:scale-[0.98]"
          >
            Print / Save PDF
          </button>
          <p className="text-[10px] font-medium text-slate-500">
            Or press ⌘P / Ctrl+P
          </p>
        </div>
      </div>

      {hint && (
        <p className="mx-auto mb-2 max-w-3xl px-4 text-center text-xs font-semibold text-emerald-800 print:hidden">
          {hint}
        </p>
      )}

      <article
        id="field-card-print"
        className="field-card mx-auto max-w-3xl bg-white px-5 py-6 shadow-sm print:max-w-none print:shadow-none"
      >
        <header className="border-b-2 border-slate-900 pb-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-800">
            GRDA · 48 Engineer Regiment · RVNL
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">
            Western Corridor Field Card
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-600">
            {MISSION.codename} · {MISSION.startDate} → {MISSION.endDate} ·{" "}
            {CORRIDOR_TOTAL_KM} km
          </p>
        </header>

        <section className="mt-4 grid gap-4 sm:grid-cols-[1fr_140px]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
              App URL — install on every field phone
            </p>
            <p className="mt-1 break-all font-mono text-lg font-bold text-slate-900">
              {APP_URL}
            </p>
            <ol className="mt-3 list-decimal space-y-1 pl-4 text-sm text-slate-700">
              <li>Open URL → Add to Home Screen</li>
              <li>Select your Group (1 / 2 / 3) + name</li>
              <li>Wi‑Fi: Map → Cache Map Area Offline</li>
              <li>Log pins offline; export SitRep at night halt</li>
            </ol>
          </div>
          <div className="justify-self-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={QR_URL}
              alt={`QR code for ${APP_URL}`}
              width={140}
              height={140}
              className="rounded-md border border-slate-200 bg-white p-1"
            />
            <p className="mt-1 text-[10px] font-bold uppercase text-slate-500">
              Scan to open
            </p>
          </div>
        </section>

        <section className="mt-5">
          <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Field groups & chainage
          </h3>
          <div className="mt-2 grid gap-2">
            {FIELD_GROUPS.map((g) => {
              const leads = DEFAULT_TEAM.filter(
                (m) => m.group === g.id && (m.isLead || m.isMapReader)
              );
              return (
                <div
                  key={g.id}
                  className="rounded-lg border border-slate-200 p-3"
                  style={{ borderLeftWidth: 4, borderLeftColor: g.color }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-base font-bold">
                      {g.shortLabel} · {g.segmentLabel}
                    </p>
                    <p className="font-mono text-sm font-bold tabular-nums">
                      {g.startChainage} → {g.endChainage}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {g.endKm - g.startKm} km coverage
                  </p>
                  <ul className="mt-2 space-y-1">
                    {leads.map((lead) => (
                      <li
                        key={lead.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <span>
                          <span className="font-semibold">{lead.name}</span>
                          <span className="text-slate-500"> · {lead.role}</span>
                        </span>
                        <span className="font-mono text-xs text-slate-700">
                          {lead.phone || "Tel: ____________________"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Schematic segments
            </h3>
            <ul className="mt-2 space-y-1 text-sm">
              {CORRIDOR_SEGMENTS.map((s) => (
                <li key={`${s.from}-${s.to}`} className="flex justify-between gap-2">
                  <span>
                    {s.from} → {s.to}
                  </span>
                  <span className="font-mono font-bold">{s.km} km</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Key KM markers
            </h3>
            <ul className="mt-2 space-y-1 text-sm">
              {CORRIDOR_WAYPOINTS.filter((wp) =>
                ["wp-0", "wp-tarkwa", "wp-dunkwa", "wp-awaso", "wp-bibiani", "wp-nyinahin"].includes(
                  wp.id
                )
              ).map((wp) => (
                <li key={wp.id} className="flex justify-between gap-2">
                  <span className="truncate">{wp.name.split(" & ")[0]}</span>
                  <span className="shrink-0 font-mono font-bold">{wp.chainageLabel}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-5 rounded-lg border border-dashed border-slate-300 p-3">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Command / emergency
          </h3>
          <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
            <p>
              Joint WhatsApp: <span className="font-mono">____________________</span>
            </p>
            <p>
              Ops desk: <span className="font-mono">____________________</span>
            </p>
            <p>
              Army net: <span className="font-mono">____________________</span>
            </p>
            <p>
              Medical: <span className="font-mono">____________________</span>
            </p>
          </div>
        </section>

        <footer className="mt-5 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
          Offline-first PWA · Data stays on device until export · Print one card per vehicle
        </footer>
      </article>
    </div>
  );
}
