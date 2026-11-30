import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Private / transactional pages: nothing for search engines or AI assistants to show.
const PRIVATE = ["/admin", "/cart", "/checkout", "/order", "/my-orders", "/api", "/offline.html"];

// Search engines and AI assistants / answer engines are all welcome on the public catalogue.
const AI_AND_SEARCH_BOTS = [
  "Googlebot",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "DuckDuckBot",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      // Named groups don't inherit from "*", so each repeats the same private paths.
      { userAgent: AI_AND_SEARCH_BOTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
