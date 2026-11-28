"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { FIELD_GROUPS, getFieldGroup } from "@/data/fieldGroups";
import type { FieldGroup, FieldGroupId } from "@/types";

const GROUP_KEY = "grda-active-field-group";
const OBSERVER_KEY = "grda-active-observer";

interface ActiveGroupContextValue {
  hydrated: boolean;
  groupId: FieldGroupId | null;
  group: FieldGroup | null;
  observerName: string;
  setGroupId: (id: FieldGroupId) => void;
  setObserverName: (name: string) => void;
  clearSession: () => void;
  needsSetup: boolean;
}

const ActiveGroupContext = createContext<ActiveGroupContextValue | null>(null);

export function ActiveGroupProvider({ children }: { children: ReactNode }) {
  const [groupId, setGroupIdState] = useState<FieldGroupId | null>(null);
  const [observerName, setObserverNameState] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(GROUP_KEY) as FieldGroupId | null;
      const observer = localStorage.getItem(OBSERVER_KEY) ?? "";
      if (stored && FIELD_GROUPS.some((g) => g.id === stored)) {
        setGroupIdState(stored);
      }
      setObserverNameState(observer);
    } finally {
      setHydrated(true);
    }
  }, []);

  const setGroupId = useCallback((id: FieldGroupId) => {
    setGroupIdState(id);
    localStorage.setItem(GROUP_KEY, id);
  }, []);

  const setObserverName = useCallback((name: string) => {
    setObserverNameState(name);
    if (name) localStorage.setItem(OBSERVER_KEY, name);
    else localStorage.removeItem(OBSERVER_KEY);
  }, []);

  const clearSession = useCallback(() => {
    setGroupIdState(null);
    setObserverNameState("");
    localStorage.removeItem(GROUP_KEY);
    localStorage.removeItem(OBSERVER_KEY);
  }, []);

  const value = useMemo<ActiveGroupContextValue>(() => {
    const group: FieldGroup | null = groupId ? getFieldGroup(groupId) : null;
    return {
      hydrated,
      groupId,
      group,
      observerName,
      setGroupId,
      setObserverName,
      clearSession,
      needsSetup: hydrated && !groupId,
    };
  }, [
    hydrated,
    groupId,
    observerName,
    setGroupId,
    setObserverName,
    clearSession,
  ]);

  return (
    <ActiveGroupContext.Provider value={value}>
      {children}
    </ActiveGroupContext.Provider>
  );
}

export function useActiveGroup(): ActiveGroupContextValue {
  const ctx = useContext(ActiveGroupContext);
  if (!ctx) {
    throw new Error("useActiveGroup must be used within ActiveGroupProvider");
  }
  return ctx;
}
