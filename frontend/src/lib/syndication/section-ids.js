import GithubSlugger from 'github-slugger';
import { visit } from 'unist-util-visit';

// mdsvex runs retext-smartypants (dashes: true) over the blog's text nodes
// before rehype-slug sees them. Only its dash rule changes a slug: a lone
// `--` becomes an em dash, which the slugger drops. Quotes, apostrophes and
// ellipses are removed by the slugger either way.
const LONE_DOUBLE_DASH = /(?<!-)--(?!-)/g;

/**
 * Heading text as the blog's rehype-slug sees it: text and inline code,
 * no raw HTML or image alt text.
 *
 * @param {import('mdast').Nodes} node
 * @returns {string}
 */
function headingText(node) {
  if (node.type === 'text') return node.value.replace(LONE_DOUBLE_DASH, '—');
  if (node.type === 'inlineCode') return node.value;
  if ('children' in node) return node.children.map(headingText).join('');
  return '';
}

/**
 * Whether an mdast node is the html node opening a `<details>` block.
 * @param {import('mdast').Nodes} node
 */
export const isDetailsOpen = (node) => node.type === 'html' && /^\s*<details\b/i.test(node.value);

/**
 * Remark plugin: give every heading the id the blog gives it (github-slugger,
 * one slugger per post, document order) and record, for every table and
 * `<details>` node, the id of the nearest heading before it (`null` when none).
 * Headings inside blockquotes and `<details>` count too, as on the blog, so
 * this must run before any plugin removes content.
 *
 * The result is stored on `file.data.sectionIds` (read it with `sectionUrl`);
 * `file.data.headingIds` lists every heading id in order.
 */
export default function remarkSectionIds() {
  /**
   * @param {import('mdast').Root} tree
   * @param {import('vfile').VFile} file
   */
  return (tree, file) => {
    const slugger = new GithubSlugger();
    /** @type {Map<import('mdast').Nodes, string | null>} */
    const sectionIds = new Map();
    /** @type {string[]} */
    const headingIds = [];
    /** @type {string | null} */
    let current = null;

    visit(tree, (node) => {
      if (node.type === 'heading') {
        current = slugger.slug(headingText(node), false);
        headingIds.push(current);
      } else if (node.type === 'table' || isDetailsOpen(node)) {
        sectionIds.set(node, current);
      }
    });

    file.data.sectionIds = sectionIds;
    file.data.headingIds = headingIds;
  };
}

/**
 * Blog URL of the section holding a table or `<details>` node:
 * `{siteOrigin}/posts/{slug}#{id}`, or the post URL when no heading precedes it.
 *
 * @param {import('vfile').VFile} file the file `remarkSectionIds` ran on
 * @param {import('mdast').Nodes} node
 * @param {{ siteOrigin: string, slug: string }} options
 */
export function sectionUrl(file, node, { siteOrigin, slug }) {
  /** @type {Map<import('mdast').Nodes, string | null> | undefined} */
  const sectionIds = /** @type {any} */ (file.data).sectionIds;
  if (!sectionIds?.has(node)) {
    throw new Error('sectionUrl: node was not recorded by remarkSectionIds');
  }
  const id = sectionIds.get(node);
  const postUrl = `${siteOrigin}/posts/${slug}`;
  return id ? `${postUrl}#${id}` : postUrl;
}
