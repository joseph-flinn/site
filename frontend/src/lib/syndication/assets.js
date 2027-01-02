// @ts-ignore -- the project has no @types/node
import { createHash } from 'node:crypto';
// @ts-ignore -- the project has no @types/node
import { existsSync, readFileSync } from 'node:fs';
// @ts-ignore -- the project has no @types/node
import { join } from 'node:path';

import { SyndicationError } from './errors.js';

/**
 * Kinds of generated image assets (design D5). The pipeline records one
 * asset per node it replaces with a hosted PNG; `npm run syndication:assets`
 * renders them. Add a kind here, record it from a pipeline plugin with
 * `recordAsset`, and add a renderer for it in `scripts/syndication-assets.js`.
 *
 * - `version`: bump it whenever that kind's rendering (theme, scale, fonts,
 *   padding) changes; it is part of the hash, so every image of that kind
 *   gets a new name and is rendered again.
 * - `scale`: device pixels per CSS pixel in the PNG. The pipeline divides the
 *   PNG size by it for the `<img>` width/height attributes.
 * - `label`: used in messages.
 */
export const ASSET_KINDS = {
  math: { version: 1, scale: 3, label: 'block math' },
  mermaid: { version: 1, scale: 2, label: 'Mermaid diagram' },
  table: { version: 1, scale: 2, label: 'table' }
};

/**
 * Widest an image is displayed at, in CSS pixels: wider images get their
 * width/height attributes scaled down proportionally, so a wide table or
 * diagram doesn't blow out an email layout (Substack's column is ~600px).
 * The PNG keeps its full resolution for zooming.
 */
export const MAX_DISPLAY_WIDTH = 600;

/** Directory under the image root (and URL path) holding generated assets. */
export const ASSET_SUBDIR = 'syndication';

/** @typedef {keyof typeof ASSET_KINDS} AssetKind */

/**
 * @typedef {object} Asset
 * @property {AssetKind} kind
 * @property {string} hash 16 hex characters
 * @property {string} path path under the image root, e.g. `syndication/<hash>.png`
 * @property {string} post post file, e.g. `posts/foo.md`
 * @property {string} source what gets rendered and hashed: LaTeX for math,
 *   the diagram for Mermaid, the table's markdown for tables
 * @property {number} [line] 1-based line in the post file
 */

/**
 * `sha256(kind | source | version)`, first 16 hex characters.
 * @param {AssetKind} kind
 * @param {string} source
 */
export function assetHash(kind, source) {
  const spec = ASSET_KINDS[kind];
  if (!spec) throw new Error(`Unknown syndication asset kind: ${kind}`);
  return createHash('sha256').update(`${kind}|${source}|${spec.version}`).digest('hex').slice(0, 16);
}

/** @param {string} hash */
export const assetPath = (hash) => `${ASSET_SUBDIR}/${hash}.png`;

/**
 * Width and height of a PNG, from its IHDR chunk; `undefined` if the file
 * isn't a PNG.
 * @param {string} file
 */
export function readPngSize(file) {
  const header = readFileSync(file).subarray(0, 24);
  if (header.length < 24 || header.toString('latin1', 12, 16) !== 'IHDR') return undefined;
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}

/**
 * Record an asset on the vfile (`file.data.assets`) and return it with the
 * size the `<img>` should display at when `assetsDir` is given.
 *
 * @param {import('vfile').VFile} file
 * @param {{ kind: AssetKind, source: string, post: string, line?: number, assetsDir?: string }} options
 * @returns {{ asset: Asset, fullPath?: string, size?: { width: number, height: number } }}
 */
export function recordAsset(file, { kind, source, post, line, assetsDir }) {
  const hash = assetHash(kind, source);
  /** @type {Asset} */
  const asset = { kind, hash, path: assetPath(hash), post, source, line };
  const data = /** @type {{ assets?: Asset[] }} */ (file.data);
  (data.assets ??= []).push(asset);

  if (!assetsDir) return { asset };
  const fullPath = join(assetsDir, asset.path);
  if (!existsSync(fullPath)) return { asset, fullPath };
  const png = readPngSize(fullPath);
  const scale = ASSET_KINDS[kind].scale;
  const size = png && displaySize(png.width / scale, png.height / scale);
  return { asset, fullPath, size };
}

/**
 * Display size for an image of `width` x `height` CSS pixels: capped at
 * MAX_DISPLAY_WIDTH, aspect ratio kept, rounded.
 * @param {number} width
 * @param {number} height
 */
export function displaySize(width, height) {
  const factor = width > MAX_DISPLAY_WIDTH ? MAX_DISPLAY_WIDTH / width : 1;
  return { width: Math.round(width * factor), height: Math.round(height * factor) };
}

/**
 * Record an asset (see `recordAsset`) and return the mdast image pointing at
 * its hosted PNG, `{imageOrigin}/syndication/{hash}.png`. With `assetsDir`, a
 * missing PNG throws a `SyndicationError` naming the post, line and expected
 * path, and the image gets width/height attributes (see `displaySize`).
 *
 * @param {import('vfile').VFile} file
 * @param {{ kind: AssetKind, source: string, alt: string, post: string, line?: number, assetsDir?: string, imageOrigin: string }} options
 * @returns {import('mdast').Image}
 */
export function hostedImage(file, { kind, source, alt, post, line, assetsDir, imageOrigin }) {
  const { asset, fullPath, size } = recordAsset(file, { kind, source, post, line, assetsDir });
  if (fullPath && !size) {
    throw new SyndicationError(post, fullPath, {
      line,
      reason: `missing ${ASSET_KINDS[kind].label} image (run \`npm run syndication:assets\`):`
    });
  }
  /** @type {import('mdast').Image} */
  const image = { type: 'image', url: `${imageOrigin}/${asset.path}`, alt };
  if (size) image.data = { hProperties: { width: size.width, height: size.height } };
  return image;
}
