// @ts-nocheck -- Node script; the project has no @types/node for svelte-check.
//
// Which Chromium/Chrome the Mermaid and table renderers launch (design D5).
// Nothing is downloaded: `.puppeteerrc.cjs` sets skipDownload, so this uses
// whatever browser the machine already has.

import { accessSync, constants, statSync } from 'node:fs';
import { delimiter, join } from 'node:path';

/** Executable names tried on PATH, in order. */
export const PATH_CANDIDATES = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable'];

/** Absolute locations tried last, in order. */
export const FIXED_CANDIDATES = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];

/** @param {string} file */
function isExecutable(file) {
  try {
    if (!statSync(file).isFile()) return false;
    accessSync(file, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Path of the browser to launch: `PUPPETEER_EXECUTABLE_PATH` if set, else the
 * first of PATH_CANDIDATES found on `PATH`, else the standard macOS Chrome.
 *
 * @param {{ env?: Record<string, string | undefined>, fixed?: string[] }} [options]
 *   env: environment to read (default `process.env`); fixed: absolute
 *   locations to try last (default FIXED_CANDIDATES). Both are for tests.
 * @returns {string}
 * @throws {Error} naming what to install or set when nothing is found
 */
export function findChromium({ env = process.env, fixed = FIXED_CANDIDATES } = {}) {
  const override = env.PUPPETEER_EXECUTABLE_PATH;
  if (override) {
    if (isExecutable(override)) return override;
    throw new Error(`PUPPETEER_EXECUTABLE_PATH is set to ${override}, which is not an executable file.`);
  }

  const dirs = (env.PATH ?? '').split(delimiter).filter(Boolean);
  for (const name of PATH_CANDIDATES) {
    for (const dir of dirs) {
      const file = join(dir, name);
      if (isExecutable(file)) return file;
    }
  }
  for (const file of fixed) {
    if (isExecutable(file)) return file;
  }

  throw new Error(
    'No Chromium or Chrome found to render Mermaid diagrams and tables. ' +
      `Looked for PUPPETEER_EXECUTABLE_PATH, then ${PATH_CANDIDATES.join(', ')} on PATH, then ${fixed.join(', ') || '(no fixed locations)'}. ` +
      'Install Chromium or Google Chrome, or set PUPPETEER_EXECUTABLE_PATH to the browser executable.'
  );
}
