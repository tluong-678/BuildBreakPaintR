"use client";

import { useCallback, useEffect, useState } from "react";

export type UiMode = "pc" | "mobile";
const KEY = "bbp-ui-mode";

export function useUiMode() {
  const [mode, setModeState] = useState<UiMode>("pc");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "pc" || saved === "mobile") setModeState(saved);
    } catch {}
  }, []);

  const setMode = useCallback((next: UiMode) => {
    setModeState(next);
    try { localStorage.setItem(KEY, next); } catch {}
  }, []);

  return { mode, setMode };
}
