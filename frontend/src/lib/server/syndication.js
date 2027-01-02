// @ts-ignore -- the project has no @types/node
import { resolve } from 'node:path';

import { getPosts } from '$lib/posts.js';
import { renderSyndicatedPost } from '$lib/syndication/index.js';
import { getSyndicationOrigins } from '$lib/syndication/origins.js';

// Raw post sources, keyed by file path (`/posts/<name>.md`).
const rawPostFiles = import.meta.glob('/posts/*.md', { query: '?raw', import: 'default', eager: true });

// Generated PNGs (`npm run syndication:assets`), committed under data/images.
// The build runs in frontend/, so a missing image fails the build here.
const ASSETS_DIR = resolve(process.cwd(), '..', 'data', 'images');

/** @type {Promise<Array<{ slug: string, title: string, description: string, published: string, html: string }>> | undefined} */
let cache;

async function renderAll() {
  const origins = getSyndicationOrigins();
  const posts = await getPosts(); // already newest first, title via buildTitle

  return posts.map((post) => {
    const file = `/posts/${post.path}.md`;
    const source = rawPostFiles[file];
    if (typeof source !== 'string') {
      throw new Error(`Syndication: no raw source for ${file}`);
    }
    // Same slug the rss feed and /posts/<slug> URLs use.
    const slug = post.slug || post.path;
    const { html } = renderSyndicatedPost(source, {
      slug,
      ...origins,
      file: file.slice(1),
      assetsDir: ASSETS_DIR
    });
    return {
      slug,
      title: post.title,
      description: post.description ?? '',
      published: post.published,
      html
    };
  });
}

/** Every post, newest first, with its syndicated HTML. Rendered once per process. */
export function getSyndicatedPosts() {
  cache ??= renderAll().catch((e) => {
    cache = undefined;
    throw e;
  });
  return cache;
}

/** @param {string} slug */
export async function getSyndicatedPost(slug) {
  const posts = await getSyndicatedPosts();
  return posts.find((post) => post.slug === slug);
}
