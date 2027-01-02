import { visit } from 'unist-util-visit';

import { hostedImage } from './assets.js';

/**
 * Remark plugin: replace each block math node (`$$…$$`) with a paragraph
 * holding only an image of it, `{imageOrigin}/syndication/{hash}.png`, with
 * the LaTeX source as alt text. Every expression is recorded on
 * `file.data.assets` (see `assets.js`).
 *
 * With `assetsDir`, a missing PNG throws a `SyndicationError` naming the post
 * and the expected path, and the image gets width/height attributes from the
 * PNG (its size divided by the render scale, capped for email width).
 *
 * Runs after `remarkDetails`, so math inside a linked-out `<details>` block
 * needs no image.
 *
 * @param {{ imageOrigin: string, file: string, assetsDir?: string }} options
 */
export default function remarkBlockMath({ imageOrigin, file: fileName, assetsDir }) {
  /**
   * @param {import('mdast').Root} tree
   * @param {import('vfile').VFile} file
   */
  return (tree, file) => {
    visit(tree, 'math', (node, index, parent) => {
      if (!parent || index === undefined) return;
      const image = hostedImage(file, {
        kind: 'math',
        source: node.value,
        alt: node.value,
        post: fileName,
        line: node.position?.start.line,
        assetsDir,
        imageOrigin
      });
      parent.children.splice(index, 1, { type: 'paragraph', children: [image] });
    });
  };
}
