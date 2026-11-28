import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Severity } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatChainage(km: number): string {
  const totalMeters = Math.max(0, Math.round(km * 1000));
  const wholeKm = Math.floor(totalMeters / 1000);
  const meters = totalMeters % 1000;
  return `KM ${wholeKm}+${String(meters).padStart(3, "0")}`;
}

export function severityColor(severity: Severity): string {
  switch (severity) {
    case "High":
      return "#DC2626";
    case "Medium":
      return "#D97706";
    case "Low":
      return "#059669";
  }
}

export function severityBg(severity: Severity): string {
  switch (severity) {
    case "High":
      return "bg-red-600 text-white";
    case "Medium":
      return "bg-amber-500 text-white";
    case "Low":
      return "bg-emerald-600 text-white";
  }
}

export function severityLabel(severity: Severity): string {
  switch (severity) {
    case "High":
      return "Critical / Blocker";
    case "Medium":
      return "Moderate / Engineering";
    case "Low":
      return "Minor / Standard Clearing";
  }
}

export function missionDayFromDate(date = new Date()): number {
  const start = Date.UTC(2026, 11, 1);
  const current = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.floor((current - start) / 86_400_000) + 1;
  if (diff < 1) return 1;
  if (diff > 4) return 4;
  return diff;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function formatCoord(value: number, digits = 5): string {
  return value.toFixed(digits);
}
