"use client";

import { useSyncExternalStore } from "react";

const THEMES = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Escuro" },
];
const CHANGED = "themechange";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

function setTheme(theme: string) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage blocked: the theme still applies until the page reloads.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function ThemePicker() {
  const theme = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme ?? "light",
    () => "light",
  );
  return (
    <fieldset className="flex gap-6 text-sm">
      <legend className="sr-only">Tema</legend>
      {THEMES.map(({ value, label }) => (
        <label key={value} className="flex items-center gap-2">
          <input
            type="radio"
            name="theme"
            value={value}
            checked={theme === value}
            onChange={() => setTheme(value)}
            className="accent-primary"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
