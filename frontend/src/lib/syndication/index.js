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
import rehypeUrls from './rehype-urls.js';
import rehypeClean from './rehype-clean.js';
import rehypeFooter from './rehype-footer.js';

export { SyndicationError };

/** @param {string} origin */
const trimSlash = (origin) => origin.replace(/\/+$/, '');

/**
 * Render a markdown post into portable HTML for syndication (Substack, email).
 *
 * Pure: no `$lib`, `$app`, `$env` or vite imports, so plain Node can use it.
 *
 * @param {string} source raw post file contents, front matter included
 * @param {{ slug: string, siteOrigin: string, imageOrigin: string, file?: string }} options
 *   slug: post slug, used for the canonical footer link;
 *   siteOrigin / imageOrigin: origins for root-relative links / images;
 *   file: file name used in error messages (default `posts/<slug>.md`)
 * @returns {{ html: string, metadata: Record<string, any> }}
 * @throws {SyndicationError} when the post contains unsupported content
 */
export function renderSyndicatedPost(source, { slug, siteOrigin, imageOrigin, file }) {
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
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeUrls, origins)
    .use(rehypeClean)
    .use(rehypeFooter, { siteOrigin: origins.siteOrigin, slug })
    .use(rehypeStringify);

  const html = String(processor.processSync(markdown)).trim();

  return { html, metadata };
}
