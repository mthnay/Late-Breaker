import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  // Uploaded images are resized and converted by /media/<id>?w=… (src/lib/media-variants.ts).
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: [640, 828, 1080, 1280, 1920],
    imageSizes: [256, 384],
  },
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
      { source: "/:lang(tr|en)/world", destination: "/:lang/f1", permanent: true },
      { source: "/:lang(tr|en)/series/f1", destination: "/:lang/f1", permanent: true },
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
