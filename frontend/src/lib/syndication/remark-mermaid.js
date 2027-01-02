import { visit } from 'unist-util-visit';

import { hostedImage } from './assets.js';

/**
 * Title of a Mermaid diagram, if it has one: a `title` line (xychart, pie,
 * gantt, …; quotes removed) or a `title:` key in its front matter.
 * @param {string} definition
 * @returns {string | undefined}
 */
export function mermaidTitle(definition) {
  const match = definition.match(/^[ \t]*title:?[ \t]+(.+?)[ \t]*$/m);
  if (!match) return undefined;
  return match[1].replace(/^(["'])(.*)\1$/, '$2').trim() || undefined;
}

/**
 * Remark plugin: replace each ```` ```mermaid ```` code block (the pre-pass
 * turns `<Mermaid>` components into these) with a paragraph holding only an
 * image of the diagram, `{imageOrigin}/syndication/{hash}.png`. The alt text
 * is "Diagram", plus the diagram's title when it has one. Every diagram is
 * recorded on `file.data.assets`; a missing PNG (with `assetsDir`) throws,
 * as for block math.
 *
 * Runs after `remarkDetails`, so diagrams inside a linked-out `<details>`
 * block need no image.
 *
 * @param {{ imageOrigin: string, file: string, assetsDir?: string }} options
 */
export default function remarkMermaid({ imageOrigin, file: fileName, assetsDir }) {
  /**
   * @param {import('mdast').Root} tree
   * @param {import('vfile').VFile} file
   */
  return (tree, file) => {
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang !== 'mermaid' || !parent || index === undefined) return;
      const title = mermaidTitle(node.value);
      const image = hostedImage(file, {
        kind: 'mermaid',
        source: node.value,
        alt: title ? `Diagram: ${title}` : 'Diagram',
        post: fileName,
        line: node.position?.start.line,
        assetsDir,
        imageOrigin
      });
      parent.children.splice(index, 1, { type: 'paragraph', children: [image] });
    });
  };
}
