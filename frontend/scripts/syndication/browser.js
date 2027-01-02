// @ts-nocheck -- Node script; the project has no @types/node for svelte-check.
//
// One headless Chromium shared by the Mermaid and table renderers, launched
// on first use (a run with nothing to render never starts a browser).

import puppeteer from 'puppeteer-core';

import { findChromium } from './find-chromium.js';

let browserPromise;

/** @returns {Promise<import('puppeteer-core').Browser>} */
export function getBrowser() {
  browserPromise ??= puppeteer.launch({
    executablePath: findChromium(),
    headless: true,
    // The pages are built from our own posts and local files only. The
    // sandbox fails to start in containers and some Linux setups.
    args: ['--no-sandbox', '--disable-gpu']
  });
  return browserPromise;
}

/** Close the shared browser if it was started. */
export async function closeBrowser() {
  if (!browserPromise) return;
  const browser = await browserPromise.catch(() => undefined);
  browserPromise = undefined;
  await browser?.close();
}
