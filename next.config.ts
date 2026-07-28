import type { NextConfig } from "next";

const staticExport = process.env.NEXT_OUTPUT === "export";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: staticExport ? "export" : "standalone",
  basePath,
  images: staticExport ? { unoptimized: true } : undefined,
  reactStrictMode: true,
  trailingSlash: staticExport,
};

export default nextConfig;
