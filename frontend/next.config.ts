import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  async redirects() {
    return [
      { source: "/kayit", destination: "/register", permanent: true },
      { source: "/giris", destination: "/login", permanent: true },
      { source: "/iletisim", destination: "/contact", permanent: true },
      { source: "/topluluk", destination: "/community", permanent: true },
      { source: "/surucu", destination: "/driver", permanent: true },
      { source: "/admin/kriz-masasi", destination: "/admin/crisis-desk", permanent: true },
      { source: "/admin/kara-liste", destination: "/admin/blacklist", permanent: true },
    ];
  },
};

export default nextConfig;
