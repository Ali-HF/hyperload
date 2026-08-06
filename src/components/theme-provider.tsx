"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";

interface ThemeState {
  dark: boolean;
  toggle: () => void;
}

const ThemeCtx = createContext<ThemeState>({ dark: false, toggle: () => {} });

export function useTheme() {
  return useContext(ThemeCtx);
}

function getPreferred(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const stored = localStorage.getItem("hl-theme");
    if (stored) return stored === "dark";
  } catch {
    /* private mode — fall through to system preference */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function hasStoredPreference(): boolean {
  try {
    return localStorage.getItem("hl-theme") !== null;
  } catch {
    return false;
  }
}

/** The `dark` class on <html> is the single source of truth — subscribe to it. */
function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("themechange", callback);
  return () => {
    observer.disconnect();
    window.removeEventListener("themechange", callback);
  };
}

/**
 * Owns the theme. Next.js wipes client-added html attributes during hydration
 * and RSC navigation, so a render effect re-applies the saved/system theme
 * after every render the layout goes through.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.classList.contains("dark"),
    () => false, // server snapshot — icon stabilises right after hydration
  );

  useEffect(() => {
    const pref = getPreferred();
    if (document.documentElement.classList.contains("dark") !== pref) {
      document.documentElement.classList.toggle("dark", pref);
    }

    // Follow OS theme changes live — but only until the user chooses explicitly.
    if (hasStoredPreference()) return;
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = () => {
      const p = getPreferred();
      document.documentElement.classList.toggle("dark", p);
      window.dispatchEvent(new Event("themechange"));
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  });

  function toggle() {
    const next = !getPreferred();
    try {
      localStorage.setItem("hl-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
    document.documentElement.classList.toggle("dark", next);
    window.dispatchEvent(new Event("themechange"));
  }

  return <ThemeCtx.Provider value={{ dark, toggle }}>{children}</ThemeCtx.Provider>;
}
