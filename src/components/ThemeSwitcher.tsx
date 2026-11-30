"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_THEME, type Mode, THEMES, type ThemeId } from "@/lib/themes";

function apply(theme: ThemeId, mode: Mode) {
  const d = document.documentElement;
  d.dataset.theme = theme;
  d.dataset.modePref = mode;
  d.dataset.mode =
    mode === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : mode;
  try {
    localStorage.setItem("theme", theme);
    localStorage.setItem("mode", mode);
  } catch {}
}

export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME);
  const [mode, setMode] = useState<Mode>("system");
  const ref = useRef<HTMLDivElement>(null);

  // Read what the boot script applied.
  useEffect(() => {
    const d = document.documentElement;
    setTheme((d.dataset.theme as ThemeId) ?? DEFAULT_THEME);
    setMode((d.dataset.modePref as Mode) ?? "system");
  }, []);

  // Follow OS changes while on "system".
  useEffect(() => {
    if (mode !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => apply(theme, "system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [mode, theme]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (t: ThemeId, m: Mode) => {
    setTheme(t);
    setMode(m);
    apply(t, m);
  };

  return (
    <div ref={ref}>
      <button
        className="icon-btn"
        aria-label="Appearance settings"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        ◐
      </button>
      {open && (
        <div className="card theme-panel" role="dialog" aria-label="Appearance">
          <h4>Mode</h4>
          <div className="seg">
            {(["light", "dark", "system"] as Mode[]).map((m) => (
              <button key={m} aria-pressed={mode === m} onClick={() => choose(theme, m)}>
                {m === "light" ? "☀ Light" : m === "dark" ? "☾ Dark" : "Auto"}
              </button>
            ))}
          </div>
          <h4>Theme</h4>
          <div className="theme-options">
            {THEMES.map((t) => (
              <button
                key={t.id}
                className="theme-option"
                aria-pressed={theme === t.id}
                onClick={() => choose(t.id, mode)}
                data-preview={t.id}
              >
                <span className="swatch" aria-hidden="true">
                  {t.swatch.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                <span className="theme-text">
                  <strong>{t.label}</strong>
                  <span className="muted small">{t.note}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
