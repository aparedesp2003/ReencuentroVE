/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'venezuelatebusca.com',
        pathname: '/media/**',
      },
    ],
  },
}

export default nextConfig
