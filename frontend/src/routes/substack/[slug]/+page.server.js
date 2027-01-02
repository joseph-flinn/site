import { error } from '@sveltejs/kit';

import { getSyndicatedPost, getSyndicatedPosts } from '$lib/server/syndication.js';

// Preview pages are for staging and local builds only. A production build
// (APP_ENV=production) does not prerender the route, so it writes no pages, and
// `/substack/...` falls through to the SPA fallback, whose load gets a 404.
// (`prerender = true` with no entries fails SvelteKit's unseen-route check.)
const previewsEnabled = process.env.APP_ENV !== 'production';

export const prerender = previewsEnabled;

// Nothing links to these pages, so list every slug for the prerender crawler.
export const entries = async () => {
  if (!previewsEnabled) return [];
  const posts = await getSyndicatedPosts();
  return posts.map((post) => ({ slug: post.slug }));
};

export async function load({ params }) {
  if (!previewsEnabled) {
    throw error(404, 'Not found');
  }
  const post = await getSyndicatedPost(params.slug);
  if (!post) {
    throw error(404, `Post not found: ${params.slug}`);
  }
  return {
    // `title` feeds the layout's <title>; `postTitle` is the heading.
    title: `Substack preview: ${post.title}`,
    postTitle: post.title,
    description: post.description,
    slug: post.slug,
    html: post.html
  };
}
