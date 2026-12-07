import process from 'node:process';

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@vetcare/shared', '@vetcare/ui'],
  async rewrites() {
    const backendBaseUrl = (process.env.API_BASE_URL || 'http://localhost:4000')
      .replace(/\/+$/, '')
      .replace(/\/api$/, '');

    return [
      {
        source: '/api/:path*',
        destination: `${backendBaseUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
