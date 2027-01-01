import { error } from '@sveltejs/kit';

import { getSyndicatedPost, getSyndicatedPosts } from '$lib/server/syndication.js';

export const prerender = true;

// Nothing links to these pages, so list every slug for the prerender crawler.
export const entries = async () => {
  const posts = await getSyndicatedPosts();
  return posts.map((post) => ({ slug: post.slug }));
};

export async function load({ params }) {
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
