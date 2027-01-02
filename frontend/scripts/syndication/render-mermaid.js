// @ts-nocheck -- Node script; the project has no @types/node for svelte-check.
import { readFileSync } from 'node:fs';

import { renderMermaid as mermaidCliRender } from '@mermaid-js/mermaid-cli';

import { ASSET_KINDS } from '../../src/lib/syndication/assets.js';
import { getBrowser } from './browser.js';

/**
 * Mermaid config for every diagram (also usable with `mmdc -c`): the default
 * light theme, with a high-contrast xychart palette (the default theme draws
 * a second line in faint lavender). Changing it means bumping
 * ASSET_KINDS.mermaid.version.
 */
export const MERMAID_CONFIG = JSON.parse(readFileSync(new URL('./mermaid-config.json', import.meta.url), 'utf8'));

// Max diagram width in CSS pixels, as mmdc's default (`-w 800`). Puppeteer
// adds an 8px body margin on each side.
const SIZE_PX = 800;

/**
 * PNG of a Mermaid diagram on white, at ASSET_KINDS.mermaid.scale, using
 * mermaid-cli's Node API in the shared browser.
 * @param {string} definition
 * @returns {Promise<Buffer>}
 */
export async function renderMermaid(definition) {
  const browser = await getBrowser();
  const { data } = await mermaidCliRender(browser, definition, 'png', {
    backgroundColor: 'white',
    mermaidConfig: MERMAID_CONFIG,
    viewport: { width: SIZE_PX + 16, height: SIZE_PX + 16, deviceScaleFactor: ASSET_KINDS.mermaid.scale }
  });
  return Buffer.from(data);
}
