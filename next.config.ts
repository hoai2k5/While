import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,

  // Cache large static assets aggressively so the browser only fetches once
  async headers() {
    return [
      {
        source: "/videos/:path*",
        headers: [
          {
            key: "Cache-Control",
            // 1 year cache; "immutable" tells browser: don't revalidate even on refresh
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
