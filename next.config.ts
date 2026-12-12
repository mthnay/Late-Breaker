import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  experimental: {
    // Project images are uploaded through a Server Action (resized in the browser first).
    serverActions: { bodySizeLimit: "5mb" },
  },
  partialPrefetching: true,
  // Pages of the earlier web-agency site, kept working for old links and search results.
  redirects() {
    return [
      { source: "/:lang(tr|en)/services", destination: "/:lang/academy", permanent: true },
      { source: "/:lang(tr|en)/projects", destination: "/:lang/news", permanent: true },
      { source: "/:lang(tr|en)/projects/:slug", destination: "/:lang/news/:slug", permanent: true },
      { source: "/:lang(tr|en)/about", destination: "/:lang/team", permanent: true },
      { source: "/admin/projects/:path*", destination: "/admin/news", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
