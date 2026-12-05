"use client";

import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  theme: "dark" | "light";
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? "切换为暖纸白浅色模式" : "切换为探索黑暗色模式"}
      className="inline-flex items-center gap-2 border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)] cursor-pointer"
    >
      {isDark ? <Sun className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Moon className="h-3.5 w-3.5 text-[var(--accent)]" />}
      <span className="font-display-en tracking-wider uppercase">
        {isDark ? "PAPER" : "INK"}
      </span>
    </button>
  );
}
