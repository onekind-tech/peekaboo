import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

/** @returns {import('next').NextConfig} */
export default (phase) => ({
  transpilePackages: [
    '@onekind/peekaboo-api-client',
    '@onekind/peekaboo-contracts',
    '@onekind/peekaboo-shared',
  ],
  // The Worker serves the exported dashboard; next dev proxies the API to wrangler dev instead.
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? {
        rewrites: async () => [
          { source: '/v1/:path*', destination: 'http://localhost:8787/v1/:path*' },
        ],
      }
    : { output: 'export' }),
});
