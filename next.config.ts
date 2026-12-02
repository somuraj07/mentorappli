import path from "node:path";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  turbopack: { root: path.resolve(__dirname) },
  // Lets a production build run beside `next dev` (which owns .next).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  // Mentor photos are resized in the browser before upload, but leave headroom.
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    // Keep visited pages in the browser's router cache for 30s, so going back
    // to a page (or tapping between tabs) shows it at once instead of asking
    // the server again. `static` also governs pages the nav prefetches in full
    // (<Link prefetch>), so it's kept short: tapping a tab shows data at most
    // 30s old. Server actions call revalidatePath, which clears both.
    staleTimes: { dynamic: 30, static: 30 },
  },
  images: { remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }] },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
