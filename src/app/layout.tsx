import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  DM_Sans,
  Geist,
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Manrope,
  Sora,
  Unbounded,
} from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { getSettings } from "@/lib/db";
import { DEFAULT_THEME, themeBootScript } from "@/lib/themes";
import "./globals.css";

// Aurora (the default theme) fonts are preloaded; the others load when picked.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-bricolage", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--f-inter", display: "swap" });
const unbounded = Unbounded({ subsets: ["latin"], variable: "--f-unbounded", display: "swap", preload: false });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--f-dm-sans", display: "swap", preload: false });
const sora = Sora({ subsets: ["latin"], variable: "--f-sora", display: "swap", preload: false });
const manrope = Manrope({ subsets: ["latin"], variable: "--f-manrope", display: "swap", preload: false });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--f-instrument",
  display: "swap",
  preload: false,
});
const geist = Geist({ subsets: ["latin"], variable: "--f-geist", display: "swap", preload: false });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--f-jetbrains", display: "swap", preload: false });

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: s.name, template: `%s · ${s.name}` },
    description: s.tagline,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6fe" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0a16" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const fonts = [bricolage, inter, unbounded, dmSans, sora, manrope, instrument, geist, jetbrains].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={fonts} data-theme={DEFAULT_THEME} data-mode="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <SiteHeader name={settings.name} />
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container row">
            <span>
              © {new Date().getFullYear()} {settings.name}
            </span>
            <span className="spacer" />
            {settings.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noreferrer">
                {l.label}
              </a>
            ))}
            <a href="/admin" style={{ color: "var(--muted)" }}>
              Owner
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
