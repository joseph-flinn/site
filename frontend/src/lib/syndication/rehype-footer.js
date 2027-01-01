/**
 * @param {string} value
 * @returns {import('hast').Text}
 */
const text = (value) => ({ type: 'text', value });

/**
 * @param {string} tagName
 * @param {import('hast').Properties} properties
 * @param {import('hast').ElementContent[]} [children]
 * @returns {import('hast').Element}
 */
const element = (tagName, properties, children = []) => ({ type: 'element', tagName, properties, children });

/**
 * Append the canonical "Originally published at" footer as the last element.
 *
 * @param {{ siteOrigin: string, slug: string }} options
 */
export default function rehypeFooter({ siteOrigin, slug }) {
  /** @param {import('hast').Root} tree */
  return (tree) => {
    const url = `${siteOrigin}/posts/${slug}`;
    tree.children.push(
      text('\n'),
      element('hr', {}),
      text('\n'),
      element('p', {}, [text('Originally published at '), element('a', { href: url }, [text(url)])])
    );
  };
}
