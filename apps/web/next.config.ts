import path from 'node:path';
import type { NextConfig } from 'next';

// Load the single root .env (existing process env wins) — §13 "Env loading".
try {
  process.loadEnvFile(path.resolve(__dirname, '../../.env'));
} catch {
  // no root .env (e.g. Docker passes env directly)
}

const nextConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  transpilePackages: ['@shop/db', '@shop/core', '@shop/ai', 'geist'],
  serverExternalPackages: ['pg', '@prisma/adapter-pg'],
  allowedDevOrigins: [
    '*.localhost',
    '*.nip.io',
    '*.ngrok-free.dev',
    '192.168.*.*',
    '10.*.*.*',
    '172.*.*.*'
  ]
};

export default nextConfig;
