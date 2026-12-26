import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Geist } from "next/font/google";
import "./globals.css";
import { TopNavbar } from "@/components/layout/top-navbar";
import { SeasonStrip } from "@/components/layout/season-strip";
import { MobileNav } from "@/components/layout/mobile-nav";
import { BottomNav } from "@/components/layout/bottom-nav";
import { LiveTicker } from "@/components/layout/live-ticker";
import { PWARegister } from "@/components/pwa-register";
import { Footer } from "@/components/layout/footer";
import { Analytics } from "@vercel/analytics/next";
import { SeasonProvider } from "@/context/season-context";
import { RadioProvider } from "@/context/radio-context";
import { RadioPlayer } from "@/components/radio/radio-player";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  weight: ["600", "700"],
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#070B19",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "REPUBLICARAQUISTAPP • Leones del Caracas & LVBP",
  description:
    "Analítica avanzada, estadísticas en vivo y seguimiento oficial de Leones del Caracas en la LVBP.",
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
    <html
      lang="es"
      className={`${geistSans.variable} ${barlowCondensed.variable} dark`}
    >
      <body className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)] flex flex-col antialiased">
        <SeasonProvider>
          <RadioProvider>
            <PWARegister />
            <LiveTicker />
            <TopNavbar />
            <MobileNav />
            <SeasonStrip />
            <div className="flex-1 flex flex-col min-w-0 pb-28 landscape-content-padding lg:pb-24 px-safe">
              <div className="flex-1 flex flex-col min-w-0">
                {children}
              </div>
              <Footer />
            </div>
            <BottomNav />
            <RadioPlayer />
            <Analytics />
          </RadioProvider>
        </SeasonProvider>
      </body>
    </html>
  );
}
