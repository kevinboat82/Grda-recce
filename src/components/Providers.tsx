"use client";

import type { ReactNode } from "react";
import { ActiveGroupProvider } from "@/lib/hooks/useActiveGroup";

export function Providers({ children }: { children: ReactNode }) {
  return <ActiveGroupProvider>{children}</ActiveGroupProvider>;
}
