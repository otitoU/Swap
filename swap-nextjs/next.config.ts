import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Plain HTML/JS output in `out/`, hosted free on Cloudflare Pages (or any static host).
  output: "export",
  // Every page is served as /page/index.html so static hosts resolve /page without rewrites.
  trailingSlash: true,
  images: {
    // No image server in a static export; avatars come straight from Supabase Storage.
    unoptimized: true,
  },
};

export default nextConfig;
