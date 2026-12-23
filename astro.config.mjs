import editorialImages from './scripts/build-editorial-images.mjs';
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import { loadEnv } from 'vite';

const onVercel = process.env.VERCEL === '1';
const env = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), 'SWASTIK_');
const publicHostname = (process.env.SWASTIK_SITE_HOST || env.SWASTIK_SITE_HOST)?.trim().toLowerCase();
if (publicHostname && !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(publicHostname)) {
  throw new Error('SWASTIK_SITE_HOST must be a hostname, without a scheme or port.');
}

export default defineConfig({
  site: publicHostname ? `https://${publicHostname}` : undefined,
  output: 'static',
  integrations: [editorialImages],
  adapter: onVercel ? vercel() : node({ mode: 'standalone' }),
  security: {
    allowedDomains: [
      { hostname: 'localhost' },
      { hostname: '127.0.0.1' },
      ...(publicHostname ? [{ hostname: publicHostname }] : []),
    ],
  },
  session: false,
  compressHTML: true,
  vite: { build: { target: 'es2022' } },
  devToolbar: {
    enabled: false,
  },
});
