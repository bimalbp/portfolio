import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono, Nunito, Source_Serif_4, Space_Grotesk } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { getSettings } from "@/lib/db";
import { DEFAULT_THEME, themeBootScript } from "@/lib/themes";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--f-nunito", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--f-fraunces", display: "swap" });
const sourceSerif = Source_Serif_4({ subsets: ["latin"], variable: "--f-source-serif", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--f-space-grotesk", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--f-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--f-jetbrains", display: "swap" });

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
    { media: "(prefers-color-scheme: light)", color: "#fff8f1" },
    { media: "(prefers-color-scheme: dark)", color: "#1d1714" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const fonts = [nunito, fraunces, sourceSerif, spaceGrotesk, inter, jetbrains].map((f) => f.variable).join(" ");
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
