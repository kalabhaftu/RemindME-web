import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "@fontsource-variable/material-symbols-rounded";
import "material/styles";
import "./globals.css";
import { AppearanceProvider } from "@/components/theme/AppearanceProvider";
import { RouteFocusManager } from "@/components/RouteFocusManager";
import { APPEARANCE_STORAGE_KEY, LEGACY_APPEARANCE_STORAGE_KEY } from "@/lib/design/theme";

const roboto = localFont({
  src: "../../public/fonts/roboto-latin-wght-normal.woff2",
  variable: "--font-roboto",
  weight: "100 900",
  style: "normal",
});

const robotoMono = localFont({
  src: "../../public/fonts/roboto-mono-latin-wght-normal.woff2",
  variable: "--font-roboto-mono",
  weight: "100 700",
  style: "normal",
});

export const metadata: Metadata = {
  title: "RemindME",
  description: "Nudge without nagging.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${roboto.variable} ${robotoMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <Script id="appearance-bootstrap" strategy="beforeInteractive">
          {`try {
            const current = localStorage.getItem('${APPEARANCE_STORAGE_KEY}');
            const legacyValue = current ? null : localStorage.getItem('${LEGACY_APPEARANCE_STORAGE_KEY}');
            const legacy = Boolean(legacyValue);
            const p = JSON.parse(current || legacyValue || '{}');
            const r = document.documentElement;
            const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            r.dataset.theme = p.mode === 'amoled' ? 'amoled' : p.mode === 'dark' || (p.mode === 'system' && systemDark) ? 'dark' : p.mode === 'light' ? 'light' : (systemDark ? 'dark' : 'light');
            for (const k of ['contrast','density','motion','navigation']) {
              if (!['standard','medium','high','comfortable','compact','system','expressive','full','reduced','rail','expanded'].includes(p[k])) continue;
              r.dataset[k] = k === 'contrast' && legacy && p[k] === 'high' ? 'medium' : k === 'motion' && p[k] === 'full' ? 'expressive' : p[k];
            }
            const cachedThemeMatchesMode = p.mode !== 'system' || p.themeIsDark === systemDark;
            if (p.themeTokens && typeof p.themeTokens === 'object' && cachedThemeMatchesMode) {
              for (const [k,v] of Object.entries(p.themeTokens)) if (/^--m3-[a-z0-9-]+$/i.test(k) && typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) r.style.setProperty(k,v);
            } else if (current || legacy) {
              r.dataset.appearancePending = 'true';
              const release = () => r.removeAttribute('data-appearance-pending');
              const fallbackTimer = window.setTimeout(release, 1800);
              const bootstrap = document.createElement('script');
              bootstrap.src = '/appearance-bootstrap.js';
              bootstrap.async = false;
              bootstrap.onload = () => { window.clearTimeout(fallbackTimer); release(); };
              bootstrap.onerror = () => { window.clearTimeout(fallbackTimer); release(); };
              document.head.appendChild(bootstrap);
            }
          } catch {}`}
        </Script>
      </head>
      <body className="min-h-full flex flex-col relative">
        <AppearanceProvider>
          <RouteFocusManager />
          {children}
        </AppearanceProvider>
      </body>
    </html>
  );
}
