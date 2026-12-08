import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "randomuser.me" },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Microphone stays allowed for Remy's voice chat (SpeechRecognition).
          { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/yourcastle',
        destination: '/beta/yourcastle',
        permanent: true,
      },
      {
        source: '/exprealty',
        destination: '/beta/exprealty',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
