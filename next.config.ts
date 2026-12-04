import type { NextConfig } from 'next';
import { STATIC_SECURITY_HEADERS } from './lib/security-headers';

const nextConfig: NextConfig = {
  /* The Content-Security-Policy is set per request in proxy.ts */
  headers: async () => [{ source: '/(.*)', headers: STATIC_SECURITY_HEADERS }],
  /* Image optimization settings for Vercel next/image */
  images: {
    unoptimized: process.env.NODE_ENV === 'development',
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'curriculum.gbstem.org',
        port: '',
        pathname: '/**',
        search: '',
      },
      {
        protocol: 'https',
        hostname: 'www.gbstem.org',
        port: '',
        pathname: '/**',
        search: '',
      },
      {
        protocol: 'https',
        hostname: 'gbstem.org',
        port: '',
        pathname: '/**',
        search: '',
      },
    ],
  },
  staticPageGenerationTimeout: 120,
  logging: {
    serverFunctions: false,
  },
};

export default nextConfig;
