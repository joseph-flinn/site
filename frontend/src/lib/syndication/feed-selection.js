/**
 * Which posts go into /api/substack.xml, chosen at build time with the
 * SUBSTACK_FEED environment variable:
 *
 * - `full` (or unset): every post.
 * - `minimal`: only MINIMAL_FEED_SLUGS, for trial imports into a throwaway
 *   Substack publication (e.g. `SUBSTACK_FEED=minimal APP_ENV=production npm run build`).
 *
 * Any other value fails the build, so a typo can't silently ship a 6-post feed.
 */

export const FEED_MODES = /** @type {const} */ (['full', 'minimal']);

/** @typedef {typeof FEED_MODES[number]} FeedMode */

/**
 * One post per kind of content the syndication pipeline converts, plus one
 * ordinary post. Keep one post per feature when changing this list: the tests
 * check that tables, block math, both Mermaid diagram types (flowchart and
 * xychart) and `<details>` are all covered.
 */
export const MINIMAL_FEED_SLUGS = [
  // Three 7-column tables -> table PNGs + "View the table on the blog".
  'engineering-portfolio-management-part3',
  // Seven `$$` blocks, single-line and multi-line `align` -> math PNGs.
  'language-of-mathematics',
  // Mermaid xychart + one block equation + an image.
  'graph-theory-of-org-comms',
  // Mermaid flowchart with Font Awesome icons, plus images.
  'collaborative-remote-planning-tool',
  // A long `<details>` -> link-out to a heading, plus images.
  'consuming-books',
  // An ordinary post: headings, blockquotes, lists, an image; nothing converted.
  'high-performing-team-building-blocks'
];

/**
 * @param {string | undefined} [value] defaults to process.env.SUBSTACK_FEED
 * @returns {FeedMode}
 */
export function feedMode(value = process.env.SUBSTACK_FEED) {
  const mode = (value ?? '').trim().toLowerCase();
  if (mode === '') return 'full';
  if (!(/** @type {readonly string[]} */ (FEED_MODES)).includes(mode)) {
    throw new Error(`SUBSTACK_FEED must be one of ${FEED_MODES.join(', ')} (or unset); got "${value}"`);
  }
  return /** @type {FeedMode} */ (mode);
}

/**
 * The posts for the feed, in their original (newest first) order.
 * @template {{ slug: string }} P
 * @param {P[]} posts
 * @param {FeedMode} mode
 * @returns {P[]}
 */
export function selectFeedPosts(posts, mode) {
  if (mode === 'full') return posts;
  const slugs = new Set(posts.map((post) => post.slug));
  const missing = MINIMAL_FEED_SLUGS.filter((slug) => !slugs.has(slug));
  if (missing.length) {
    throw new Error(`SUBSTACK_FEED=minimal: no post with slug ${missing.join(', ')} (update MINIMAL_FEED_SLUGS in src/lib/syndication/feed-selection.js)`);
  }
  const wanted = new Set(MINIMAL_FEED_SLUGS);
  return posts.filter((post) => wanted.has(post.slug));
}
