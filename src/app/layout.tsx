import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Poppins } from "next/font/google";
import { CookieNotice } from "@/components/layout/cookie-notice";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Shaakyia — talk to a mentor by chat or call", template: "%s · Shaakyia" },
  description: "Private mentorship by chat or call: startups, business and political strategy, office politics, family matters and emotional support.",
};

export const viewport: Viewport = {
  themeColor: "#f0dcc8",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable} ${geistMono.variable}`}>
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
