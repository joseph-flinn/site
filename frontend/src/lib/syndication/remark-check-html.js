import { visit } from 'unist-util-visit';

import { SyndicationError } from './errors.js';

const ALLOWED_TAGS = new Set(['details', 'summary', 'br']);

// Comments, declarations/CDATA/processing instructions, then tags.
const HTML_TOKEN_REGEX = /<!--[\s\S]*?-->|<![^>]*>|<\?[\s\S]*?\?>|<\/?([A-Za-z][\w.:-]*)[^>]*>/g;

/**
 * @param {string} value raw HTML of one mdast `html` node
 * @returns {string | null} the first unsupported tag name or token
 */
function findUnsupported(value) {
  for (const match of value.matchAll(HTML_TOKEN_REGEX)) {
    const [token, tagName] = match;
    if (token.startsWith('<!--')) continue;
    if (!tagName) return token;
    if (!ALLOWED_TAGS.has(tagName)) return tagName;
  }
  return null;
}

/**
 * Fail on raw HTML or Svelte components the pipeline can't render portably.
 * Only mdast `html` nodes are checked: tags inside code and inlineCode nodes
 * are plain text and never reach this plugin.
 *
 * @param {{ file: string }} options
 */
export default function remarkCheckHtml({ file }) {
  /** @param {import('mdast').Root} tree */
  return (tree) => {
    visit(tree, 'html', (node) => {
      const construct = findUnsupported(node.value);
      if (construct) {
        throw new SyndicationError(file, construct, { line: node.position?.start.line });
      }
    });
  };
}
