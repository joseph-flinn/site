import { getSyndicatedPosts } from '$lib/server/syndication.js';
import { getSyndicationOrigins } from '$lib/syndication/origins.js';
import { buildSubstackFeed } from '$lib/utils/substackFeed.js';

export const prerender = true;

export const GET = async () => {
  const posts = await getSyndicatedPosts();
  const { siteOrigin } = getSyndicationOrigins();

  return new Response(buildSubstackFeed({ siteOrigin, posts }), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8'
    }
  });
};
