import { SKIP, visit } from 'unist-util-visit';

const REMOVED_ELEMENTS = new Set(['script', 'style']);

/** @param {string} name hast property name */
const isStylingProperty = (name) => name === 'className' || name === 'style' || /^data[A-Z]/.test(name);

/**
 * Strip site styling: `class`, `style` and `data-*` attributes, `script` and
 * `style` elements, and HTML comments.
 */
export default function rehypeClean() {
  /** @param {import('hast').Root} tree */
  return (tree) => {
    visit(tree, (/** @type {any} */ node, index, /** @type {any} */ parent) => {
      const removable = node.type === 'comment'
        || (node.type === 'element' && REMOVED_ELEMENTS.has(node.tagName));
      if (removable && parent && typeof index === 'number') {
        parent.children.splice(index, 1);
        return [SKIP, index];
      }
      if (node.type === 'element' && node.properties) {
        for (const name of Object.keys(node.properties)) {
          if (isStylingProperty(name)) delete node.properties[name];
        }
      }
    });
  };
}
