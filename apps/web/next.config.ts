import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@galia/shared", "@galia/supabase"],
};

export default nextConfig;
