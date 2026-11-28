"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Map, CalendarDays, FileDown } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Map", icon: Map },
  { href: "/log", label: "Field Log", icon: ClipboardList },
  { href: "/ops", label: "4-Day Ops", icon: CalendarDays },
  { href: "/export", label: "Briefing", icon: FileDown },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 backdrop-blur-md print:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold transition",
                  active ? "text-slate-900" : "text-slate-400 hover:text-slate-700"
                )}
              >
                <Icon
                  className={cn("h-5 w-5", active && "stroke-[2.5]")}
                  aria-hidden
                />
                <span>{label}</span>
                {active && (
                  <span className="mt-0.5 h-0.5 w-6 rounded-full bg-emerald-700" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
