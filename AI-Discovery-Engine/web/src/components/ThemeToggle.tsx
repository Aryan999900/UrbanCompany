"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem("ade-theme");
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    /* ignore */
  }
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (!reduceMotion) {
    root.classList.add("theme-animating");
    window.setTimeout(() => root.classList.remove("theme-animating"), 560);
  }

  root.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem("ade-theme", theme);
  } catch {
    /* ignore */
  }
}

function SunIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        d="M16.5 13.5A7 7 0 0 1 9 5.2a7.2 7.2 0 1 0 9.3 9.8 6.2 6.2 0 0 1-1.8-1.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const next = readTheme();
    setTheme(next);
    applyTheme(next);
    setReady(true);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  }

  const isDark = ready && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      className={`theme-switch shrink-0 ${isDark ? "theme-switch--dark" : "theme-switch--light"}`}
      aria-pressed={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light mode" : "Dark mode"}
    >
      <span className="theme-switch__icon theme-switch__icon--sun" aria-hidden="true">
        <SunIcon />
      </span>
      <span className="theme-switch__icon theme-switch__icon--moon" aria-hidden="true">
        <MoonIcon />
      </span>
      <span className="theme-switch__thumb" aria-hidden="true">
        {isDark ? <MoonIcon size={13} /> : <SunIcon size={13} />}
      </span>
    </button>
  );
}
