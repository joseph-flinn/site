import { hostedImage } from './assets.js';
import { sectionUrl } from './section-ids.js';

/**
 * Plain text of an mdast node: text and code as written, image alt text,
 * `<br>` as a space, other raw HTML dropped, whitespace collapsed.
 *
 * @param {import('mdast').Nodes} node
 * @returns {string}
 */
function plainText(node) {
  /** @param {import('mdast').Nodes} n @returns {string} */
  const walk = (n) => {
    if (n.type === 'text' || n.type === 'inlineCode') return n.value;
    if (n.type === 'html') return /^<br\b/i.test(n.value.trim()) ? ' ' : '';
    if (n.type === 'break') return ' ';
    if (n.type === 'image') return n.alt ?? '';
    if ('children' in n) return n.children.map(walk).join('');
    return '';
  };
  return walk(node).replace(/\s+/g, ' ').trim();
}

/**
 * Alt text for a table: one `Header: value; Header: value` group per body
 * row, rows separated by ` | `. Empty cells are left out; a cell under an
 * empty header is given as its value alone.
 *
 * @param {import('mdast').Table} table
 */
export function tableAltText(table) {
  const [head, ...body] = table.children;
  const headers = head ? head.children.map(plainText) : [];
  return body
    .map((row) =>
      row.children
        .map((cell, i) => {
          const value = plainText(cell);
          if (!value) return '';
          return headers[i] ? `${headers[i]}: ${value}` : value;
        })
        .filter(Boolean)
        .join('; ')
    )
    .filter(Boolean)
    .join(' | ');
}

/**
 * Markdown source of a table: its lines in the parsed markdown, with the
 * container prefix (blockquote `> ` or list indentation, as wide as the
 * table's start column) removed from each, so it parses standalone. This is
 * what gets hashed and rendered, so any cell edit gives a new image.
 *
 * @param {string} markdown the markdown the tree was parsed from
 * @param {import('mdast').Table} table
 */
export function tableSource(markdown, table) {
  const { start, end } = table.position ?? {};
  if (!start || !end) throw new Error('tableSource: table has no position');
  const prefix = start.column - 1;
  return markdown
    .split('\n')
    .slice(start.line - 1, end.line)
    .map((line) => line.slice(prefix).trimEnd())
    .join('\n');
}

/**
 * Remark plugin: replace each table with a paragraph holding only an image of
 * it, `{imageOrigin}/syndication/{hash}.png` (alt: `tableAltText`), followed
 * by a paragraph linking to the table's section on the blog ("View the table
 * on the blog", see `remarkSectionIds`). Every table is recorded on
 * `file.data.assets` with its markdown source (`tableSource`); a missing PNG
 * (with `assetsDir`) throws, as for block math.
 *
 * Runs after `remarkDetails`, so tables inside a linked-out `<details>` block
 * need no image.
 *
 * @param {{ siteOrigin: string, imageOrigin: string, slug: string, file: string, assetsDir?: string }} options
 */
export default function remarkTables({ siteOrigin, imageOrigin, slug, file: fileName, assetsDir }) {
  /**
   * @param {import('mdast').Parent} parent
   * @param {import('vfile').VFile} file
   * @param {string} markdown
   */
  const walk = (parent, file, markdown) => {
    for (let i = 0; i < parent.children.length; i++) {
      const node = parent.children[i];
      if (node.type !== 'table') {
        if ('children' in node) walk(/** @type {import('mdast').Parent} */ (node), file, markdown);
        continue;
      }
      const image = hostedImage(file, {
        kind: 'table',
        source: tableSource(markdown, node),
        alt: tableAltText(node),
        post: fileName,
        line: node.position?.start.line,
        assetsDir,
        imageOrigin
      });
      /** @type {import('mdast').Paragraph} */
      const link = {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            url: sectionUrl(file, node, { siteOrigin, slug }),
            children: [{ type: 'text', value: 'View the table on the blog' }]
          }
        ]
      };
      parent.children.splice(i, 1, { type: 'paragraph', children: [image] }, link);
      i++;
    }
  };

  /**
   * @param {import('mdast').Root} tree
   * @param {import('vfile').VFile} file
   */
  return (tree, file) => walk(tree, file, String(file.value));
}
