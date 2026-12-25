import type { NextConfig } from "next";

const apiUrl = new URL(
  process.env.NEXT_PUBLIC_ADMIN_OK_API_BASE_URL ||
    "http://localhost:3000/api/public/v1"
);

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        protocol: apiUrl.protocol === "https:" ? "https" : "http",
        hostname: apiUrl.hostname,
      },
    ],
  },
};

export default nextConfig;
