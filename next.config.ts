import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Allow embedding in Skool via iframe
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Allow embedding from Skool domains
          {
            key: 'X-Frame-Options',
            value: 'ALLOW-FROM https://www.skool.com',
          },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://*.skool.com https://skool.com",
          },
          // Never expose server details
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },

  // Prevent the API key from leaking into client bundles
  serverExternalPackages: ['@anthropic-ai/sdk'],
};

export default nextConfig;
