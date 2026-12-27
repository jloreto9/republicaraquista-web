import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { TopNavbar } from "@/components/layout/top-navbar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { BottomNav } from "@/components/layout/bottom-nav";
import { LiveTicker } from "@/components/layout/live-ticker";
import { PWARegister } from "@/components/pwa-register";
import { Footer } from "@/components/layout/footer";
import { Analytics } from "@vercel/analytics/next";
import { SeasonProvider } from "@/context/season-context";
import { RadioProvider } from "@/context/radio-context";
import { RadioPlayer } from "@/components/radio/radio-player";
import { NavAssistantWidget } from "@/components/layout/nav-assistant-widget";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#080D1A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

const ADSENSE_CLIENT = "ca-pub-7558055344628481";
const enableAdSense =
  process.env.VERCEL_ENV === "production" ||
  process.env.NEXT_PUBLIC_ENABLE_ADSENSE === "true";

export const metadata: Metadata = {
  title: "REPUBLICARAQUISTAPP • Leones del Caracas & LVBP",
  description:
    "Analítica avanzada, estadísticas en vivo y seguimiento oficial de Leones del Caracas en la LVBP.",
  other: {
    "google-adsense-account": ADSENSE_CLIENT,
  },
  authors: [
    {
      name: "Jorge Leonardo Loreto",
      url: "https://github.com/jloreto9",
    },
  ],
  creator: "Jorge Leonardo Loreto",
  publisher: "Jorge Leonardo Loreto • República Caraquista",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "REPUBLICARAQUISTAPP",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      { url: "/assets/logo.png", type: "image/png" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${geistSans.variable} dark`}>
      <head>
        {enableAdSense && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)] flex flex-col antialiased">
        <SeasonProvider>
          <RadioProvider>
            <PWARegister />
            <LiveTicker />
            <TopNavbar />
            <MobileNav />
            <div className="flex-1 flex flex-col w-full min-w-0 pb-20 landscape-content-padding lg:pb-10 px-safe">
              <div className="flex-1 flex flex-col w-full max-w-[1440px] mx-auto min-w-0">
                {children}
              </div>
              <Footer />
            </div>
            <BottomNav />
            <RadioPlayer />
            <NavAssistantWidget />
            <Analytics />
          </RadioProvider>
        </SeasonProvider>
      </body>
    </html>
  );
}
