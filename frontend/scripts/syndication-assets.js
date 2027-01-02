#!/usr/bin/env node
// @ts-nocheck -- Node script; the project has no @types/node for svelte-check.
//
// Render the PNGs the syndicated (Substack) HTML points at, into
// ../data/images/syndication/<hash>.png (design D5). Which images a post
// needs comes from the syndication pipeline itself (`renderSyndicatedPost`
// returns `assets`), so names always match what the build checks for.
// Existing files are skipped: a second run changes nothing.
//
// Block math needs no browser. Mermaid diagrams and tables are rendered in
// the Chromium/Chrome already on the machine (see syndication/find-chromium.js:
// PUPPETEER_EXECUTABLE_PATH, then chromium/google-chrome on PATH, then the
// macOS Chrome location); nothing is downloaded.
//
// Usage: npm run syndication:assets

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderSyndicatedPost, ASSET_KINDS } from '../src/lib/syndication/index.js';
import { getSyndicationOrigins } from '../src/lib/syndication/origins.js';
import { closeBrowser } from './syndication/browser.js';
import { renderMath } from './syndication/render-math.js';
import { renderMermaid } from './syndication/render-mermaid.js';
import { renderTable } from './syndication/render-table.js';

const FRONTEND_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const POSTS_DIR = join(FRONTEND_DIR, 'posts');
const ASSETS_DIR = join(FRONTEND_DIR, '..', 'data', 'images');

/**
 * Renderer per asset kind: `(source) => Promise<Buffer>` (PNG bytes). Every
 * kind in ASSET_KINDS needs one.
 */
const RENDERERS = {
  math: renderMath,
  mermaid: renderMermaid,
  table: renderTable
};

for (const kind of Object.keys(ASSET_KINDS)) {
  if (!RENDERERS[kind]) throw new Error(`No renderer for syndication asset kind "${kind}"`);
}

/** Every asset the pipeline records across all posts, one entry per hash. */
function collectAssets() {
  const origins = getSyndicationOrigins(FRONTEND_DIR);
  const byHash = new Map();
  const files = readdirSync(POSTS_DIR).filter((name) => name.endsWith('.md')).sort();
  for (const name of files) {
    const source = readFileSync(join(POSTS_DIR, name), 'utf8');
    const { assets } = renderSyndicatedPost(source, {
      slug: basename(name, '.md'),
      ...origins,
      file: `posts/${name}`
    });
    for (const asset of assets) {
      if (!byHash.has(asset.hash)) byHash.set(asset.hash, asset);
    }
  }
  return [...byHash.values()];
}

async function main() {
  const assets = collectAssets();
  const counts = { created: 0, skipped: 0 };
  const createdByKind = {};
  const rel = (file) => relative(process.cwd(), file);

  for (const asset of assets) {
    const target = join(ASSETS_DIR, asset.path);
    const where = `${asset.post}${asset.line ? `:${asset.line}` : ''}`;
    if (existsSync(target)) {
      counts.skipped++;
      continue;
    }
    let png;
    try {
      png = await RENDERERS[asset.kind](asset.source);
    } catch (error) {
      throw new Error(`${where}: could not render ${ASSET_KINDS[asset.kind].label}: ${error.message}`);
    }
    mkdirSync(dirname(target), { recursive: true });
    const temp = `${target}.tmp`;
    writeFileSync(temp, png);
    renameSync(temp, target); // never leave a half-written PNG under the final name
    counts.created++;
    createdByKind[asset.kind] = (createdByKind[asset.kind] ?? 0) + 1;
    console.log(`created ${rel(target)} (${ASSET_KINDS[asset.kind].label}, ${where})`);
  }

  const totalByKind = {};
  for (const asset of assets) totalByKind[asset.kind] = (totalByKind[asset.kind] ?? 0) + 1;
  const breakdown = Object.keys(ASSET_KINDS)
    .map((kind) => `${ASSET_KINDS[kind].label}: ${createdByKind[kind] ?? 0}/${totalByKind[kind] ?? 0}`)
    .join(', ');
  console.log(`\nSyndication assets: ${counts.created} created, ${counts.skipped} skipped (already present), ${assets.length} total (created/total per kind: ${breakdown}).`);
  if (counts.created > 0) {
    console.log(`\nNext: commit the new files in ${rel(join(ASSETS_DIR, 'syndication'))}/ and publish them with \`task deploy:data:production\` before importing into Substack.`);
  }
}

main()
  .catch((error) => {
    console.error(`syndication:assets failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(closeBrowser);
