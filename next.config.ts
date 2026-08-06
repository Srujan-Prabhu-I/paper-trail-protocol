import type { NextConfig } from 'next';
// @ts-expect-error — next-pwa lacks types for Next 16
import withPWA from 'next-pwa';

const nextConfig: NextConfig = {
  turbopack: {},
};

export default withPWA({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
})(nextConfig);
