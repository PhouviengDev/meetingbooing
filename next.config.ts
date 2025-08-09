
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    allowedDevOrigins: [
      'https://6000-firebase-studio-1754533516318.cluster-ancjwrkgr5dvux4qug5rbzyc2y.cloudworkstations.dev',
      'https://9000-firebase-studio-1754533516318.cluster-ancjwrkgr5dvux4qug5rbzyc2y.cloudworkstations.dev',
    ]
  }
};

export default nextConfig;



