import process from 'node:process';

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@vetcare/shared', '@vetcare/ui'],
  async rewrites() {
    const rawBackendUrl =
      process.env.API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      'http://localhost:4000';

    const backendBaseUrl = rawBackendUrl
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
