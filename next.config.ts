import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emits a self contained server bundle, which is what the Dockerfile ships
  // and what container hosts expect. Harmless on Vercel, which ignores it.
  output: "standalone",
};

export default nextConfig;
