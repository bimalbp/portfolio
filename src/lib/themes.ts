export const THEMES = [
  { id: "aurora", label: "Aurora", note: "Violet glow, bold grotesk", swatch: ["#7c3aed", "#db2777", "#f97316"] },
  { id: "citrus", label: "Citrus", note: "Brutalist, electric lime", swatch: ["#111111", "#d9ff3f", "#ff5c39"] },
  { id: "lagoon", label: "Lagoon", note: "Glassy teal to blue", swatch: ["#0d9488", "#0891b2", "#2563eb"] },
  { id: "noir", label: "Noir", note: "Editorial serif, hot red", swatch: ["#0c0c0c", "#f6f4ef", "#e5391c"] },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type Mode = "system" | "light" | "dark";

export const DEFAULT_THEME: ThemeId = "aurora";

const IDS = JSON.stringify(THEMES.map((t) => t.id));

/**
 * Runs before first paint (inlined in <head>) so the saved theme/mode apply
 * without a flash. Unknown saved themes (e.g. from an older version) fall back
 * to the default. Keep it dependency-free.
 */
export const themeBootScript = `(function(){try{
var d=document.documentElement,t=localStorage.getItem('theme'),m=localStorage.getItem('mode')||'system';
if(${IDS}.indexOf(t)<0)t='${DEFAULT_THEME}';
d.dataset.theme=t;d.dataset.modePref=m;
d.dataset.mode=m==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;
}catch(e){}})();`;
