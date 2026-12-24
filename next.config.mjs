import { createMDX } from 'fumadocs-mdx/next';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: '/membership', destination: '/', permanent: true },
      { source: '/newsletter', destination: '/', permanent: true },
    ];
  },
};

const withMDX = createMDX();

export default withMDX(nextConfig);
