import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math-6';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeStringify from 'rehype-stringify';

import { SyndicationError } from './errors.js';
import { prepass } from './prepass.js';
import remarkCheckHtml from './remark-check-html.js';
import remarkSectionIds from './section-ids.js';
import remarkInlineMath from './remark-inline-math.js';
import remarkDetails from './remark-details.js';
import remarkBlockMath from './remark-block-math.js';
import remarkMermaid from './remark-mermaid.js';
import remarkTables from './remark-tables.js';
import rehypeUrls from './rehype-urls.js';
import rehypeClean from './rehype-clean.js';
import rehypeFooter from './rehype-footer.js';

export { SyndicationError };
export { sectionUrl } from './section-ids.js';
export { ASSET_KINDS, MAX_DISPLAY_WIDTH, assetHash, assetPath } from './assets.js';
export { tableAltText, tableSource } from './remark-tables.js';
export { mermaidTitle } from './remark-mermaid.js';

/** @param {string} origin */
const trimSlash = (origin) => origin.replace(/\/+$/, '');

/**
 * Render a markdown post into portable HTML for syndication (Substack, email).
 *
 * Pure: no `$lib`, `$app`, `$env` or vite imports, so plain Node can use it.
 * It reads the file system only to check generated PNGs when `assetsDir` is given.
 *
 * @param {string} source raw post file contents, front matter included
 * @param {{ slug: string, siteOrigin: string, imageOrigin: string, file?: string, assetsDir?: string }} options
 *   slug: post slug, used for the canonical footer link;
 *   siteOrigin / imageOrigin: origins for root-relative links / images;
 *   file: file name used in error messages (default `posts/<slug>.md`);
 *   assetsDir: image root holding the generated PNGs (`../data/images`). When
 *   given, a missing PNG throws and images get width/height attributes.
 * @returns {{ html: string, metadata: Record<string, any>, inlineMath: { text: string, line?: number }[], assets: import('./assets.js').Asset[] }}
 *   inlineMath: every inline math expression found (rendered as `<strong>`);
 *   assets: every generated image the HTML points at, by kind (block math,
 *   then Mermaid diagrams, then tables), each in document order, duplicates
 *   included
 * @throws {SyndicationError} when the post contains unsupported content, or
 *   (with assetsDir) an image asset is missing
 */
export function renderSyndicatedPost(source, { slug, siteOrigin, imageOrigin, file, assetsDir }) {
  if (!slug || !siteOrigin || !imageOrigin) {
    throw new TypeError('renderSyndicatedPost requires slug, siteOrigin and imageOrigin');
  }
  const fileName = file ?? `posts/${slug}.md`;
  const origins = { siteOrigin: trimSlash(siteOrigin), imageOrigin: trimSlash(imageOrigin) };

  const { markdown, metadata } = prepass(source);

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkCheckHtml, { file: fileName })
    // Before anything removes content: headings inside <details> count too.
    .use(remarkSectionIds)
    .use(remarkInlineMath)
    .use(remarkDetails, { siteOrigin: origins.siteOrigin, slug, file: fileName })
    // After remarkDetails: nothing inside a linked-out block needs an image.
    .use(remarkBlockMath, { imageOrigin: origins.imageOrigin, file: fileName, assetsDir })
    .use(remarkMermaid, { imageOrigin: origins.imageOrigin, file: fileName, assetsDir })
    .use(remarkTables, { ...origins, slug, file: fileName, assetsDir })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeUrls, origins)
    .use(rehypeClean)
    .use(rehypeFooter, { siteOrigin: origins.siteOrigin, slug })
    .use(rehypeStringify);

  const vfile = processor.processSync(markdown);
  const html = String(vfile).trim();
  const inlineMath = /** @type {{ text: string, line?: number }[]} */ (vfile.data.inlineMath ?? []);
  const assets = /** @type {import('./assets.js').Asset[]} */ (vfile.data.assets ?? []);

  return { html, metadata, inlineMath, assets };
}
