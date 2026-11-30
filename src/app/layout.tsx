import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { CookieNotice } from "@/components/layout/cookie-notice";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], style: ["normal", "italic"] });
const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Shaakyia — talk to a mentor by chat or call", template: "%s · Shaakyia" },
  description: "Private mentorship by chat or call: startups, business and political strategy, office politics, family matters and emotional support.",
};

export const viewport: Viewport = {
  themeColor: "#f3f1ea",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${dmSerif.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="fixed left-3 top-3 z-[60] -translate-y-20 rounded-[var(--radius-md)] bg-ink px-4 py-2.5 text-[14px] font-medium text-white shadow-[var(--shadow-pop)] transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
        <CookieNotice />
        <Toaster />
      </body>
    </html>
  );
}
