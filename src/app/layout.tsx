import type { Metadata } from "next";
import { Roboto_Flex, Roboto_Mono } from "next/font/google";
import Script from "next/script";
import "@fontsource-variable/material-symbols-rounded";
import "./globals.css";
import { AppearanceProvider } from "@/components/theme/AppearanceProvider";
import { APPEARANCE_STORAGE_KEY, LEGACY_APPEARANCE_STORAGE_KEY } from "@/lib/design/theme";

const robotoFlex = Roboto_Flex({
  variable: "--font-roboto-flex",
  weight: "variable",
  subsets: ["latin"],
  axes: ["GRAD", "opsz", "wdth"],
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  weight: "variable",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RemindME",
  description: "Nudge without nagging.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${robotoFlex.variable} ${robotoMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <Script id="appearance-bootstrap" strategy="beforeInteractive">
          {`try {
            const current = localStorage.getItem('${APPEARANCE_STORAGE_KEY}');
            const legacy = !current;
            const p = JSON.parse(current || localStorage.getItem('${LEGACY_APPEARANCE_STORAGE_KEY}') || '{}');
            const r = document.documentElement;
            const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            r.dataset.theme = p.mode === 'amoled' ? 'amoled' : p.mode === 'dark' || (p.mode === 'system' && systemDark) ? 'dark' : p.mode === 'light' ? 'light' : (systemDark ? 'dark' : 'light');
            for (const k of ['contrast','density','motion','navigation']) {
              if (!['standard','medium','high','comfortable','compact','system','expressive','full','reduced','rail','expanded'].includes(p[k])) continue;
              r.dataset[k] = k === 'contrast' && legacy && p[k] === 'high' ? 'medium' : k === 'motion' && p[k] === 'full' ? 'expressive' : p[k];
            }
            if (p.themeTokens && typeof p.themeTokens === 'object') {
              for (const [k,v] of Object.entries(p.themeTokens)) if (/^--m3-[a-z0-9-]+$/i.test(k) && typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) r.style.setProperty(k,v);
            }
          } catch {}`}
        </Script>
      </head>
      <body className="min-h-full flex flex-col relative">
        <AppearanceProvider>{children}</AppearanceProvider>
      </body>
    </html>
  );
}
