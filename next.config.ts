import type { NextConfig } from "next";

function normalizeUrl(value: string) {
  return value.replace(/\/+$/, "");
}

function resolveBackendTarget() {
  const frontendAppUrl = normalizeUrl(process.env.FRONTEND_APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");
  const configuredBackendUrl = normalizeUrl(
    process.env.PUBLIC_BACKEND_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_BASE ||
      "",
  );

  if (!configuredBackendUrl || configuredBackendUrl === frontendAppUrl) {
    return null;
  }

  return configuredBackendUrl;
}

const nextConfig: NextConfig = {
  experimental: {
    externalDir: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    const backendTarget = resolveBackendTarget();
    if (!backendTarget) {
      return [];
    }
    return [
      {
        source: "/api/:path*",
        destination: `${backendTarget}/:path*`,
      },
    ];
  },
};

export default nextConfig;
