import type { NextConfig } from "next";
import { isChristmas } from "./src/lib/season.mjs";

const nextConfig: NextConfig = {
  /* Which build this is: the Job Kit compares it with the live one (/api/job-kit/version) and loads a new version by
     itself (src/app/job-kit/update.ts). Vercel's commit id, else the time of the build. */
  env: {
    JK_BUILD: process.env.VERCEL_GIT_COMMIT_SHA || process.env.JK_BUILD || String(Date.now()),
    /* '1' from 1 December to 6 January (London): the Santa hat on the R (src/lib/season.mjs). */
    XMAS_SEASON: isChristmas() ? '1' : '0',
  },
  /* The photos, videos and 3D models in public/ are served straight from Vercel's CDN, never by a server
     function. A few pages and sharing pictures check or read public/ files with fs while the site is being
     built, so Next.js traced the whole folder (over 200 MB) into every server function, and with the blog
     photos added on 10 Oct 2026 the functions went over Vercel's 250 MB limit and deploys failed.
     The build still sees every file; only the traced copies are left out. */
  /* rafcarpentry.com/app and /games: the short addresses for the Workshop Tools app and Workshop Games on cards,
     QR codes and emails (?utm_source=... is passed on, so the Job Kit's Website stats show where each person came
     from). The old Timber Stack page is one of the games now (25 Oct 2026). rafcarpentry.com/quote is the link Raf
     sends new customers for the quote form (26 Nov 2026, src/lib/quote-link.ts): it opens Plan your project's brief
     on its first question and counts as "Your quote link" in Website stats. */
  async redirects() {
    return [
      { source: '/app', destination: '/tools/workshop', permanent: false },
      { source: '/games', destination: '/tools/games', permanent: false },
      { source: '/quote', destination: '/how-it-works?utm_source=quote-link#brief', permanent: false },
      { source: '/tools/timber-stack', destination: '/tools/games/app#/stack', permanent: true },
    ];
  },
  outputFileTracingExcludes: {
    "**": ["public/**/*"],
  },
  /* iPhone photos (HEIC) are read with libheif in WebAssembly (src/lib/photo-jpeg.ts). Loaded from node_modules
     at run time rather than bundled: its 2 MB script carries the WebAssembly inside it. */
  serverExternalPackages: ["heic-decode", "libheif-js"],
  /* The Job Kit asks which design requests have a page yet and where each stands (on /designs, built into a job);
     that route reads content/designs and the jobs at run time. */
  outputFileTracingIncludes: {
    /* Google's rating and reviews, saved by the build (scripts/google-reviews.mjs). Every page that shows reviews
       reads them, and pages kept up to date hourly (the home page) read them again on the server, so every route
       carries the file; the daily check compares Google with it. */
    "/**": ["./content/pages/google-reviews.json"],
    "/api/job-kit/designs": ["./content/designs/*.json", "./content/projects/*.json", "./content/pages/*.json"],
    /* Send to Raf matches the brief to the job models (src/lib/design-library.ts reads these at run time). */
    "/api/brief": ["./content/projects/*.json", "./content/pages/*.json", "./content/designs/*.json"],
    /* The recently looked at card names the jobs (src/lib/recent-designs.ts reads these at run time). */
    "/api/recent": ["./content/projects/*.json", "./content/pages/*.json", "./content/designs/*.json"],
    /* Blog stats in the Job Kit name every post and its topic (src/lib/blog.ts and projects.ts read these at run time). */
    "/api/job-kit/stats": ["./content/blog/*.md", "./content/projects/*.json"],
    /* HQ's Ads section: Claude writes ads from the job photos (src/lib/ad-writer.ts reads the jobs and the Google rating). */
    "/api/hq/ads": ["./content/projects/*.json", "./content/pages/*.json"],
    /* A shared game score's picture is drawn when it's asked for, with the sharing fonts. */
    "/tools/games/beat/card": ["./src/fonts/og/*.ttf"],
  },
};

export default nextConfig;
