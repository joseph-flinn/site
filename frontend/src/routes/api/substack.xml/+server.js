import { getSyndicatedPosts } from '$lib/server/syndication.js';
import { feedMode, selectFeedPosts } from '$lib/syndication/feed-selection.js';
import { getSyndicationOrigins } from '$lib/syndication/origins.js';
import { buildSubstackFeed } from '$lib/utils/substackFeed.js';

export const prerender = true;

export const GET = async () => {
  // Every post is still rendered (and its images checked); SUBSTACK_FEED=minimal
  // only narrows what goes into the feed.
  const posts = selectFeedPosts(await getSyndicatedPosts(), feedMode());
  const { siteOrigin } = getSyndicationOrigins();

  return new Response(buildSubstackFeed({ siteOrigin, posts }), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8'
    }
  });
};
