import { loadEnv } from 'vite';

/**
 * Production origins for syndicated HTML. Always read from `.env.production`
 * (plus `.env`), whatever APP_ENV is, so dev and staging feeds still point
 * Substack at URLs it can fetch.
 */
export function getSyndicationOrigins(cwd = process.cwd()) {
  const env = loadEnv('production', cwd, '');
  const siteOrigin = env.PUBLIC_SITE;
  const imageOrigin = env.PUBLIC_IMAGESOURCE;
  if (!siteOrigin || !imageOrigin) {
    throw new Error('PUBLIC_SITE and PUBLIC_IMAGESOURCE must be set for production');
  }
  return {
    siteOrigin: siteOrigin.replace(/\/+$/, ''),
    imageOrigin: imageOrigin.replace(/\/+$/, '')
  };
}
