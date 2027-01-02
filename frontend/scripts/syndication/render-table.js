// @ts-nocheck -- Node script; the project has no @types/node for svelte-check.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeStringify from 'rehype-stringify';

import { ASSET_KINDS } from '../../src/lib/syndication/assets.js';
import { getBrowser } from './browser.js';

const FONTS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'static', 'fonts', 'Ubuntu');

// Widest the table may get, in CSS pixels; wider content wraps.
const MAX_WIDTH_PX = 1100;
// White margin around the table in the PNG, in CSS pixels.
const PADDING_PX = 8;

let fontCss;

/**
 * @font-face rules for the blog's font (Ubuntu, from static/fonts), inlined
 * as data URLs so the page loads nothing and every machine renders the same
 * glyphs.
 */
function getFontCss() {
  fontCss ??= [
    ['Regular', 400, 'normal'],
    ['Bold', 700, 'normal'],
    ['Italic', 400, 'italic'],
    ['BoldItalic', 700, 'italic']
  ]
    .map(([name, weight, style]) => {
      const data = readFileSync(join(FONTS_DIR, `Ubuntu-${name}.ttf`)).toString('base64');
      return `@font-face { font-family: 'Ubuntu'; font-weight: ${weight}; font-style: ${style}; src: url(data:font/ttf;base64,${data}) format('truetype'); }`;
    })
    .join('\n');
  return fontCss;
}

const TABLE_CSS = `
  html, body { margin: 0; padding: 0; background: #ffffff; }
  #shot { display: inline-block; padding: ${PADDING_PX}px; background: #ffffff; }
  table {
    border-collapse: collapse;
    max-width: ${MAX_WIDTH_PX}px;
    font-family: 'Ubuntu', 'Helvetica Neue', Arial, sans-serif;
    font-size: 16px;
    line-height: 1.45;
    color: #1f2328;
  }
  th, td { border: 1px solid #c8ccd1; padding: 8px 12px; text-align: left; vertical-align: top; }
  th { background: #eef0f3; font-weight: 700; }
  code {
    font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', Menlo, Consolas, monospace;
    font-size: 0.9em;
    background: #f3f4f6;
    border-radius: 3px;
    padding: 0 3px;
  }
  a { color: #1d4ed8; text-decoration: underline; }
`;

/**
 * Standalone HTML page showing one markdown table (GFM, inline formatting
 * and `<br>` rendered), in `<div id="shot">`.
 * @param {string} markdown the table's markdown source
 */
export function tableToHtml(markdown) {
  const body = String(
    unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypeRaw)
      .use(rehypeStringify)
      .processSync(markdown)
  );
  if (!/^<table>/.test(body.trim())) {
    throw new Error(`source does not parse as a single table:\n${markdown}`);
  }
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>${getFontCss()}${TABLE_CSS}</style></head>
<body><div id="shot">${body}</div></body></html>`;
}

/**
 * PNG of a markdown table on white, at ASSET_KINDS.table.scale, cropped to
 * the table plus a small margin.
 * @param {string} markdown
 * @returns {Promise<Buffer>}
 */
export async function renderTable(markdown) {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setViewport({
      width: MAX_WIDTH_PX + 2 * PADDING_PX,
      height: 600,
      deviceScaleFactor: ASSET_KINDS.table.scale
    });
    await page.setContent(tableToHtml(markdown), { waitUntil: 'load' });
    await page.evaluateHandle('document.fonts.ready');
    const shot = await page.$('#shot');
    const data = await shot.screenshot({ type: 'png', omitBackground: false, captureBeyondViewport: true });
    return Buffer.from(data);
  } finally {
    await page.close();
  }
}
