import { visit } from 'unist-util-visit';

/**
 * Replace inline math (`$…$`) with `<strong>` holding the LaTeX source, no
 * dollar signs. Every expression is recorded on `file.data.inlineMath`
 * (`{ text, line }`) so callers can warn about dollar amounts misread as math.
 */
export default function remarkInlineMath() {
  /**
   * @param {import('mdast').Root} tree
   * @param {import('vfile').VFile} file
   */
  return (tree, file) => {
    /** @type {{ text: string, line?: number }[]} */
    const found = [];
    visit(tree, 'inlineMath', (node, index, parent) => {
      if (!parent || index === undefined) return;
      found.push({ text: node.value, line: node.position?.start.line });
      /** @type {import('mdast').Strong} */
      const strong = { type: 'strong', children: [{ type: 'text', value: node.value }] };
      parent.children.splice(index, 1, strong);
    });
    file.data.inlineMath = found;
  };
}
