import path from 'node:path';
import type { NextConfig } from 'next';

const apiUrl = (process.env.API_URL || '').replace(/\/+$/, '');
const apiHost = apiUrl ? new URL(apiUrl).hostname : 'localhost';

const extraRemotePatterns: Array<{ protocol: string; hostname: string; pathname: string }> = [];
if (apiHost && apiHost !== 'localhost') {
  extraRemotePatterns.push({ protocol: 'https', hostname: apiHost, pathname: '/uploads/**' });
}

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '..'),
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost', port: '4000', pathname: '/uploads/**' },
      ...(extraRemotePatterns as any[]),
      { protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/backend/:path*',
          destination: `${apiUrl}/:path*`,
        },
        {
          source: '/uploads/:path*',
          destination: `${apiUrl}/uploads/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
