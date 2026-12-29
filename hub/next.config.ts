import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV !== 'production';
// The games draw with WebGL from data in memory, and one small script of settings stands inside each page of a game.
const policy = ["default-src 'self'", `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:", "font-src 'self' data:", `connect-src 'self' blob: data:${dev ? ' ws:' : ''}`, "worker-src 'self' blob:", "frame-src 'self'", "frame-ancestors 'self'", "base-uri 'none'", "form-action 'self'", "object-src 'none'"].join('; ');
const config: NextConfig = {
  reactStrictMode: true, serverExternalPackages: ['postgres'], poweredByHeader: false, productionBrowserSourceMaps: false, turbopack: { root: import.meta.dirname }, distDir: process.env.HUB_DIST || '.next',
  agentRules: false, experimental: { agentUpgrade: false },   // no files of its own in this folder
  outputFileTracingRoot: import.meta.dirname, outputFileTracingIncludes: { '/api/**': ['./server/rules/generated/media/**', './server/rules/generated/papers/**'] },
  async headers() {
    return [
      { source: '/(.*)', headers: [{ key: 'content-security-policy', value: policy }, { key: 'x-content-type-options', value: 'nosniff' }, { key: 'referrer-policy', value: 'no-referrer' }, { key: 'x-frame-options', value: 'SAMEORIGIN' }, { key: 'permissions-policy', value: 'camera=(), microphone=(), geolocation=(), display-capture=()' }, { key: 'strict-transport-security', value: 'max-age=31536000' }, { key: 'x-robots-tag', value: 'noindex' }] },
      ...['a', 'still', 'font', 'film'].map(d => ({ source: `/scene/${d}/:f*`, headers: [{ key: 'cache-control', value: 'public, max-age=31536000, immutable' }] })),
      ...['host', 'display', 'me', 'terminal', 'lobby'].map(p => ({ source: `/${p}/:f*`, headers: [{ key: 'cache-control', value: 'private, no-store' }] }))
    ];
  },
  async rewrites() { return [{ source: '/scene/:game(cabinet-of-light|cabinet-of-light-ii|decoherence|lost-city)', destination: '/scene/:game/index.html' }]; }
};
export default config;
