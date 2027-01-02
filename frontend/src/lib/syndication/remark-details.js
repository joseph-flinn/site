import { SyndicationError } from './errors.js';
import { isDetailsOpen, sectionUrl } from './section-ids.js';

const TAG_REGEX = /<(\/?)details\b[^>]*>/gi;
const SUMMARY_REGEX = /<summary\b[^>]*>([\s\S]*?)<\/summary>/i;
const TRAILING_HINT_REGEX = /\s*\[[^\]]*\]\s*$/;

/**
 * Net `<details>` depth change of one html node's value.
 * @param {string} value
 */
function depthChange(value) {
  let change = 0;
  for (const [, closing] of value.matchAll(TAG_REGEX)) change += closing ? -1 : 1;
  return change;
}

/**
 * Summary text of an opening `<details>` node, tags stripped and a trailing
 * bracketed hint such as `[click to expand]` dropped.
 * @param {string} value
 */
function summaryText(value) {
  const match = value.match(SUMMARY_REGEX);
  if (!match) return 'Details';
  return match[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').replace(TRAILING_HINT_REGEX, '').trim() || 'Details';
}

/**
 * Remark plugin: replace each `<details>` block, everything up to its
 * matching `</details>` included, with one paragraph:
 * `*<summary>*: view it on the blog`, linking to the section (see
 * `remarkSectionIds`, which must run first).
 *
 * @param {{ siteOrigin: string, slug: string, file: string }} options
 */
export default function remarkDetails({ siteOrigin, slug, file: fileName }) {
  /**
   * @param {import('mdast').Parent} parent
   * @param {import('vfile').VFile} file
   */
  const walk = (parent, file) => {
    for (let i = 0; i < parent.children.length; i++) {
      const node = parent.children[i];
      if (!isDetailsOpen(node)) {
        if ('children' in node) walk(/** @type {import('mdast').Parent} */ (node), file);
        continue;
      }

      let depth = 0;
      let end = i;
      for (; end < parent.children.length; end++) {
        const sibling = parent.children[end];
        if (sibling.type === 'html') depth += depthChange(sibling.value);
        if (depth <= 0) break;
      }
      if (depth > 0) {
        throw new SyndicationError(fileName, '<details>', {
          line: node.position?.start.line,
          reason: 'no matching </details> at the same level for'
        });
      }

      const html = /** @type {import('mdast').Html} */ (node);
      /** @type {import('mdast').Paragraph} */
      const paragraph = {
        type: 'paragraph',
        children: [
          { type: 'emphasis', children: [{ type: 'text', value: summaryText(html.value) }] },
          { type: 'text', value: ': ' },
          {
            type: 'link',
            url: sectionUrl(file, node, { siteOrigin, slug }),
            children: [{ type: 'text', value: 'view it on the blog' }]
          }
        ]
      };
      parent.children.splice(i, end - i + 1, paragraph);
    }
  };

  /**
   * @param {import('mdast').Root} tree
   * @param {import('vfile').VFile} file
   */
  return (tree, file) => walk(tree, file);
}
