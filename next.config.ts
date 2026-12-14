import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [],
  async rewrites() {
    const api = process.env.NEXT_PUBLIC_JARVIS_API_URL || 'http://localhost:4111'
    return [
      {
        source: '/jarvis/:path*',
        destination: `${api}/jarvis/:path*`,
      },
    ]
  },
}

export default nextConfig
