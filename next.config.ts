import type { NextConfig } from "next";

function normalizeUrl(value: string) {
  return value.replace(/\/+$/, "");
}

function resolveBackendTarget() {
  const frontendAppUrl = normalizeUrl(process.env.FRONTEND_APP_URL || process.env.NEXT_PUBLIC_APP_URL || "");
  const configuredBackendUrl = normalizeUrl(
    process.env.PUBLIC_BACKEND_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_BASE ||
      "http://localhost:3000",
  );

  if (!configuredBackendUrl) {
    return null;
  }

  if (frontendAppUrl && configuredBackendUrl === frontendAppUrl) {
    return null;
  }

  return configuredBackendUrl;
}

const nextConfig: NextConfig = {
  experimental: {
    externalDir: true,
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
