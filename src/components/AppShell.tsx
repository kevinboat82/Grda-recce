"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Cloud, WifiOff } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { ActiveGroupChip, GroupSetup } from "@/components/GroupSetup";
import { useActiveGroup } from "@/lib/hooks/useActiveGroup";
import { useFirebaseSync } from "@/lib/hooks/useFirebaseSync";
import { useSeedData } from "@/lib/hooks/useSeedData";

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
}) {
  const { ready } = useSeedData();
  const { groupId, hydrated } = useActiveGroup();
  const { configured, syncing, lastMessage, runSync } = useFirebaseSync(true);
  /** null = not decided yet; true = show picker; false = enter app */
  const [showSetup, setShowSetup] = useState<boolean | null>(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  // Decide once after hydration — don't auto-close when user taps a group.
  useEffect(() => {
    if (!hydrated || showSetup !== null) return;
    setShowSetup(!groupId);
  }, [hydrated, groupId, showSetup]);

  const setupVisible = showSetup === true;

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white print:static">
        <div className="mx-auto flex max-w-lg items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-800">
              GRDA · Ghana Army · RVNL
            </p>
            <h1 className="truncate text-lg font-bold leading-tight tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="truncate text-xs font-medium text-slate-500">{subtitle}</p>
            )}
            {configured && lastMessage && online && (
              <p className="truncate text-[10px] font-medium text-slate-400">
                {syncing ? "Syncing…" : lastMessage}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!online && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase text-amber-900">
                <WifiOff className="h-3 w-3" />
                Offline
              </span>
            )}
            {configured && online && (
              <button
                type="button"
                onClick={() => void runSync()}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase text-emerald-800"
                title="Sync with Firebase"
              >
                <Cloud className={`h-3 w-3 ${syncing ? "animate-pulse" : ""}`} />
                {syncing ? "…" : "Cloud"}
              </button>
            )}
            {hydrated && !setupVisible && groupId && (
              <ActiveGroupChip onChange={() => setShowSetup(true)} />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pb-28 pt-3">
        {!ready || !hydrated || showSetup === null ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            Initialising offline field database…
          </div>
        ) : setupVisible ? (
          <GroupSetup
            onComplete={() => {
              if (groupId) setShowSetup(false);
            }}
          />
        ) : (
          children
        )}
      </main>

      {!setupVisible && showSetup !== null && <BottomNav />}
    </div>
  );
}
