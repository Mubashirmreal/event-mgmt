/** @type {import('next').NextConfig} */
const nextConfig = {
    experimental: {
        // Required for @react-pdf/renderer server components support
        serverComponentsExternalPackages: ["@react-pdf/renderer"],
    },
    images: {
        remotePatterns: [],
    },
};

export default nextConfig;
