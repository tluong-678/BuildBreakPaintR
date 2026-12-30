"use client";

import { useCallback, useEffect, useState } from "react";

const KEY = "bbp-new-year-theme";
export function useNewYearTheme() {
  const [enabled, setEnabledState] = useState(false);

  useEffect(() => {
    let saved = false;
    try { saved = localStorage.getItem(KEY) === "on"; } catch {}
    setEnabledState(saved);
    document.documentElement.dataset.theme = saved ? "new-year" : "";
  }, []);

  const toggle = useCallback(() => {
    setEnabledState(current => {
      const next = !current;
      try { localStorage.setItem(KEY, next ? "on" : "off"); } catch {}
      document.documentElement.dataset.theme = next ? "new-year" : "";
      return next;
    });
  }, []);

  return { enabled, toggle };
}
