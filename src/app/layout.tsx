import type { Metadata } from "next";
import { Roboto_Flex, Roboto_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { AppearanceProvider } from "@/components/theme/AppearanceProvider";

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
          {`try { const p = JSON.parse(localStorage.getItem('remindme-appearance-v1') || '{}'); const r = document.documentElement; const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme = p.mode === 'amoled' ? 'amoled' : p.mode === 'dark' || (p.mode === 'system' && systemDark) ? 'dark' : p.mode === 'light' ? 'light' : (systemDark ? 'dark' : 'light'); for (const k of ['contrast','density','motion','navigation']) if (['standard','high','comfortable','compact','system','full','reduced','rail','expanded'].includes(p[k])) r.dataset[k] = p[k]; } catch {}`}
        </Script>
      </head>
      <body className="min-h-full flex flex-col relative">
        <AppearanceProvider>{children}</AppearanceProvider>
      </body>
    </html>
  );
}
