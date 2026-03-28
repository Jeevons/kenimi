import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@kenimi/shared'],
  turbopack: {
    root: '../../',
  },
}

export default nextConfig
