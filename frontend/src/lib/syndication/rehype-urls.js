import { visit } from 'unist-util-visit';

/** @param {unknown} url */
const isRootRelative = (url) => typeof url === 'string' && url.startsWith('/') && !url.startsWith('//');

/**
 * Make root-relative URLs absolute: images point at the image host, links at
 * the canonical site. Absolute, protocol-relative, mailto: and fragment
 * URLs are left alone.
 *
 * @param {{ siteOrigin: string, imageOrigin: string }} options
 */
export default function rehypeUrls({ siteOrigin, imageOrigin }) {
  /** @param {import('hast').Root} tree */
  return (tree) => {
    visit(tree, 'element', (node) => {
      const { properties } = node;
      if (!properties) return;
      if (node.tagName === 'img' && isRootRelative(properties.src)) {
        properties.src = imageOrigin + properties.src;
      } else if (node.tagName === 'a' && isRootRelative(properties.href)) {
        properties.href = siteOrigin + properties.href;
      }
    });
  };
}
