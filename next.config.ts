import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pg / libsql / aws-sdk are server-only native-ish deps; keep them external
  // so the bundler does not try to include them in the edge/client bundle.
  serverExternalPackages: ["pg", "@libsql/kysely-libsql", "@libsql/client"],
};

export default nextConfig;
