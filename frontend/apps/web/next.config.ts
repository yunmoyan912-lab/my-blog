import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@myblog/api-client', '@myblog/markdown'],
  async rewrites() {
    const internalBase = process.env.INTERNAL_API_BASE_URL || 'http://127.0.0.1:8080/api/v1';
    return [
      {
        source: '/api/v1/:path*',
        destination: `${internalBase}/:path*`
      }
    ];
  }
};

export default nextConfig;
