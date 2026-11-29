export const THEMES = [
  { id: "cozy", label: "Cozy", note: "Rounded & warm" },
  { id: "editorial", label: "Editorial", note: "Serif & classic" },
  { id: "modern", label: "Modern", note: "Geometric & crisp" },
  { id: "terminal", label: "Terminal", note: "Monospace & green" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type Mode = "system" | "light" | "dark";

export const DEFAULT_THEME: ThemeId = "cozy";

/**
 * Runs before first paint (inlined in <head>) so the saved theme/mode apply
 * without a flash. Keep it dependency-free.
 */
export const themeBootScript = `(function(){try{
var d=document.documentElement,t=localStorage.getItem('theme')||'${DEFAULT_THEME}',m=localStorage.getItem('mode')||'system';
d.dataset.theme=t;d.dataset.modePref=m;
d.dataset.mode=m==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;
}catch(e){}})();`;
