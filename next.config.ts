import type { NextConfig } from "next";

const SITE_HOST = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.dollnepal.shop").hostname;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      // The old "Gifts" category is now "Tumblers": keep old links and search results working.
      { source: "/category/gifts", destination: "/category/tumblers", permanent: true },
      // One canonical host: dollnepal.shop -> www.dollnepal.shop (only when the site URL is the www address).
      ...(SITE_HOST.startsWith("www.")
        ? [{ source: "/:path*", has: [{ type: "host" as const, value: SITE_HOST.slice(4) }], destination: `https://${SITE_HOST}/:path*`, permanent: true }]
        : []),
    ];
  },
  async headers() {
    return [
      {
        // The service worker must always be re-checked so updates roll out.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        // Payment QR codes and product art rarely change: let browsers and the CDN keep them.
        source: "/:folder(payment|products|icons|couriers)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Fewer, phone-friendly sizes: smaller downloads on 4G and fewer image variants to generate.
    deviceSizes: [360, 480, 640, 768, 828, 1080, 1280, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    // Optimised images are re-used for 30 days (fewer transformations on the free tier, faster repeat visits).
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
    // Seed product photos are locally-generated trusted SVGs (public/products/*.svg).
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
