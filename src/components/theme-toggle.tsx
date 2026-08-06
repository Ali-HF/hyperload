"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/theme-provider";

/**
 * Light/dark toggle. The theme lives as a `dark` class on <html> (applied by
 * the FOUC script in the root layout and kept in sync by ThemeProvider).
 */
export function ThemeToggle({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { dark, toggle } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "press-3d flex items-center justify-center rounded-lg border transition-colors [--press-color:rgba(215,201,163,0.9)]",
        compact ? "size-8" : "size-9",
        dark
          ? "border-stone-900 bg-stone-900 text-teal-400 hover:bg-stone-800"
          : "border-stone-300 bg-white text-stone-600 hover:bg-stone-50 hover:text-stone-900",
        className,
      )}
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
