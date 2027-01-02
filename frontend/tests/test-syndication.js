#!/usr/bin/env node
// @ts-nocheck -- Node script; the project has no @types/node for svelte-check.

import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { VFile } from 'vfile';

import { renderSyndicatedPost, SyndicationError, assetHash, MAX_DISPLAY_WIDTH } from '../src/lib/syndication/index.js';
import { findChromium } from '../scripts/syndication/find-chromium.js';
import remarkSectionIds, { sectionUrl } from '../src/lib/syndication/section-ids.js';
import { prepass } from '../src/lib/syndication/prepass.js';
import { readPngSize } from '../src/lib/syndication/assets.js';
import { getSyndicationOrigins } from '../src/lib/syndication/origins.js';
import { buildSubstackFeed } from '../src/lib/utils/substackFeed.js';
import { feedMode, selectFeedPosts, MINIMAL_FEED_SLUGS } from '../src/lib/syndication/feed-selection.js';
import { buildTitle } from '../src/lib/utils/postTitle.js';
import { XMLParser, XMLValidator } from 'fast-xml-parser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration
const FRONTEND_DIR = join(__dirname, '..');
const POSTS_DIR = join(FRONTEND_DIR, 'posts');
const EXPECTED_SITE_ORIGIN = 'https://joseph.flinnlab.com';
const EXPECTED_IMAGE_ORIGIN = 'https://blog-images.flinnlab.com';
const BUILD_DIR = join(FRONTEND_DIR, 'build');
const FEED_FILE = join(BUILD_DIR, 'api', 'substack.xml');
const CONFIG_FILE = join(FRONTEND_DIR, 'src', 'lib', 'config.js');
// Generated PNGs (npm run syndication:assets); the build checks the same directory.
const ASSETS_DIR = join(FRONTEND_DIR, '..', 'data', 'images');
const CONTENT_NS = 'http://purl.org/rss/1.0/modules/content/';
const FORBIDDEN_PATTERNS = [/class=/, /style=/, /<script/i, /<style/i];

// Colors for console output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

const results = { passed: 0, failed: 0, failures: [] };

function test(name, fn) {
  try {
    fn();
    results.passed++;
    log(`${colors.green}✅ ${name}${colors.reset}`);
  } catch (error) {
    results.failed++;
    results.failures.push({ name, message: error.message });
    log(`${colors.red}❌ ${name}${colors.reset}`);
    log(`    ${colors.red}• ${error.message}${colors.reset}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertIncludes(haystack, needle, context) {
  assert(haystack.includes(needle), `${context}: expected to contain ${JSON.stringify(needle)}`);
}

function assertThrowsSyndicationError(fn, construct) {
  try {
    fn();
  } catch (error) {
    assert(error instanceof SyndicationError, `expected SyndicationError, got ${error.name}: ${error.message}`);
    assert(error.construct === construct, `expected construct ${construct}, got ${error.construct}`);
    assert(error.file && error.message.includes(error.file), `error message should name the file: ${error.message}`);
    assert(error.message.includes(construct), `error message should name ${construct}: ${error.message}`);
    return;
  }
  throw new Error(`expected SyndicationError naming ${construct}, nothing was thrown`);
}

const origins = getSyndicationOrigins(FRONTEND_DIR);

const renderFull = (source, slug = 'fixture', options = {}) =>
  renderSyndicatedPost(source, { slug, ...origins, file: `fixtures/${slug}.md`, ...options });
const render = (source, slug = 'fixture') => renderFull(source, slug).html;

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Keep values exactly as written (no trimming or number parsing), so
// content:encoded can be compared byte for byte with the rendered HTML.
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  trimValues: false,
  parseTagValue: false,
  parseAttributeValue: false,
  isArray: (name) => name === 'item'
});

function parseFeed(xml) {
  const valid = XMLValidator.validate(xml);
  assert(valid === true, `feed is not valid XML: ${JSON.stringify(valid)}`);
  return xmlParser.parse(xml);
}

// Article HTML of a prerendered preview page: the {@html} block inside
// <article id="substack-html">, between Svelte's HTML_TAG markers.
function extractPreviewHtml(page) {
  const match = page.match(/<article id="substack-html"[^>]*><!-- HTML_TAG_START -->([\s\S]*?)<!-- HTML_TAG_END --><\/article>/);
  return match ? match[1] : null;
}

function loadPosts() {
  return readdirSync(POSTS_DIR)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => {
      const slug = name.replace(/\.md$/, '');
      const source = readFileSync(join(POSTS_DIR, name), 'utf-8');
      return { name, slug, source };
    });
}

function renderPosts(posts) {
  const rendered = new Map();
  const errors = [];
  for (const post of posts) {
    try {
      const { html, metadata, inlineMath, assets } = renderSyndicatedPost(post.source, {
        slug: post.slug,
        ...origins,
        file: `posts/${post.name}`,
        assetsDir: ASSETS_DIR
      });
      rendered.set(post.slug, { ...post, html, metadata, inlineMath, assets });
    } catch (error) {
      errors.push(`${post.name}: ${error.message}`);
    }
  }
  return { rendered, errors };
}

// Front matter lines that don't also occur in the post body (e.g. a post
// that shows front matter in a code block), so any hit is a real leak.
function frontMatterLines(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return [];
  const body = source.slice(match[0].length);
  return match[1]
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 5 && !body.includes(line));
}

// Run remarkSectionIds on a fixture and return the tree's table/<details>
// nodes with their link-out URLs (the helper the link-out plugins use).
function sectionUrls(markdown, slug = 'fixture') {
  let file;
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSectionIds)
    .use(() => (_, vfile) => { file = vfile; });
  const tree = processor.runSync(processor.parse(markdown), markdown);
  const urls = [];
  const walk = (node) => {
    if (node.type === 'table' || (node.type === 'html' && /^<details/.test(node.value))) {
      urls.push(sectionUrl(file, node, { siteOrigin: EXPECTED_SITE_ORIGIN, slug }));
    }
    node.children?.forEach(walk);
  };
  walk(tree);
  return { urls, headingIds: file.data.headingIds };
}

// Lines of a post between `<details>` (line `start`, 1-based) and its `</details>`.
function detailsBodyLines(source, start) {
  const lines = source.split('\n');
  const end = lines.findIndex((line, i) => i >= start && line.trim() === '</details>');
  return lines.slice(start, end).map((line) => line.trim()).filter((line) => line.length > 20);
}

function runTests() {
  log(`${colors.bold}📰 Syndicated Post Rendering${colors.reset}\n`);
  log(`APP_ENV=${process.env.APP_ENV ?? '(unset)'}\n`);

  const posts = loadPosts();
  log(`Found ${posts.length} posts to render\n`);
  const { rendered, errors } = renderPosts(posts);
  const get = (slug) => {
    const post = rendered.get(slug);
    assert(post, `post ${slug} did not render`);
    return post.html;
  };

  log(`${colors.blue}${colors.bold}Origins${colors.reset}`);
  test('origins come from .env.production whatever APP_ENV is', () => {
    assert(origins.siteOrigin === EXPECTED_SITE_ORIGIN, `siteOrigin was ${origins.siteOrigin}`);
    assert(origins.imageOrigin === EXPECTED_IMAGE_ORIGIN, `imageOrigin was ${origins.imageOrigin}`);
  });

  log(`\n${colors.blue}${colors.bold}All posts${colors.reset}`);
  test(`every post renders (${posts.length})`, () => {
    assert(errors.length === 0, `${errors.length} failed:\n      ${errors.join('\n      ')}`);
  });

  test('no front matter leaks into the HTML', () => {
    const leaks = [];
    for (const { name, source, html } of rendered.values()) {
      if (html.startsWith('<hr>') || html.startsWith('---')) leaks.push(`${name}: starts with a front matter delimiter`);
      for (const line of frontMatterLines(source)) {
        if (html.includes(line)) leaks.push(`${name}: ${line}`);
      }
    }
    assert(leaks.length === 0, `leaked:\n      ${leaks.join('\n      ')}`);
  });

  test('no class/style attributes or script/style elements in any post', () => {
    const offenders = [];
    for (const { name, html } of rendered.values()) {
      for (const pattern of FORBIDDEN_PATTERNS) {
        if (pattern.test(html)) offenders.push(`${name}: ${pattern}`);
      }
    }
    assert(offenders.length === 0, `found:\n      ${offenders.join('\n      ')}`);
  });

  test('every post ends with the canonical footer', () => {
    const missing = [...rendered.values()]
      .filter(({ slug, html }) => !html.endsWith(`<a href="${EXPECTED_SITE_ORIGIN}/posts/${slug}">${EXPECTED_SITE_ORIGIN}/posts/${slug}</a></p>`))
      .map(({ name }) => name);
    assert(missing.length === 0, `missing footer: ${missing.join(', ')}`);
  });

  log(`\n${colors.blue}${colors.bold}Pre-pass${colors.reset}`);
  test('graph-theory-of-org-comms: script removed, Mermaid becomes a mermaid code block', () => {
    const post = rendered.get('graph-theory-of-org-comms');
    assert(post, 'post did not render');
    const { html, source } = post;
    assert(!html.includes('<script'), 'contains <script');
    assert(!html.includes('import Mermaid'), 'contains import Mermaid');
    assert(!html.includes('Mermaid'), 'contains Mermaid');
    assertIncludes(prepass(source).markdown, '```mermaid\nxychart-beta\n  title "Communication Channel Growth"', 'pre-pass');
  });

  test('pre-pass leaves <script> and <Mermaid> inside fenced code alone', () => {
    const source = '```svelte\n<script>\n  let x = 1;\n</script>\n<Mermaid>\ngraph TD\n</Mermaid>\n```\n';
    const html = render(source);
    assertIncludes(html, '&#x3C;script>\n  let x = 1;\n&#x3C;/script>', 'html');
    assertIncludes(html, '&#x3C;Mermaid>\ngraph TD\n&#x3C;/Mermaid>', 'html');
  });

  test('metadata is returned from front matter', () => {
    const { metadata } = renderSyndicatedPost('---\ntitle: "Hello"\nslug: hello\n---\n\nBody\n', {
      slug: 'hello',
      ...origins
    });
    assert(metadata.title === 'Hello' && metadata.slug === 'hello', `metadata was ${JSON.stringify(metadata)}`);
  });

  log(`\n${colors.blue}${colors.bold}Markdown constructs${colors.reset}`);
  test('headings, lists, blockquotes, code and emphasis survive', () => {
    const source = [
      '## Second', '', '### Third', '', '###### Sixth', '',
      '- one', '- two', '', '1. first', '2. second', '',
      '> quoted *words*', '',
      'Some _em_, **strong** and `inline` code.', '',
      '```js', 'const x = 1;', '```', ''
    ].join('\n');
    const html = render(source);
    for (const expected of [
      '<h2>Second</h2>', '<h3>Third</h3>', '<h6>Sixth</h6>',
      '<ul>\n<li>one</li>\n<li>two</li>\n</ul>', '<ol>\n<li>first</li>\n<li>second</li>\n</ol>',
      '<blockquote>\n<p>quoted <em>words</em></p>\n</blockquote>',
      '<em>em</em>', '<strong>strong</strong>', '<code>inline</code>',
      '<pre><code>const x = 1;\n</code></pre>'
    ]) {
      assertIncludes(html, expected, 'fixture');
    }
  });

  log(`\n${colors.blue}${colors.bold}URLs${colors.reset}`);
  test('root-relative image → production image host, alt kept', () => {
    assertIncludes(get('consuming-books'), `<img src="${EXPECTED_IMAGE_ORIGIN}/posts/0095/consumed-book.jpg" alt="Tabbed Book">`, 'consuming-books');
  });

  test('root-relative post link → production site', () => {
    assertIncludes(get('after-hours-deployment-symptom'), `href="${EXPECTED_SITE_ORIGIN}/posts/e2m-st-addiction"`, 'after-hours-deployment-symptom');
  });

  test('external link untouched', () => {
    assertIncludes(get('e2m-management-and-leadership'), 'href="https://simonsinek.com/books/leaders-eat-last/"', 'e2m-management-and-leadership');
  });

  test('URL rewrite fixture (raw HTML too; mailto, fragment, protocol-relative untouched)', () => {
    const source = [
      '[a](/posts/x) [b](mailto:me@example.com) [c](#top) [d](//cdn.example.com/y) [e](https://example.com/z)',
      '',
      '![img](/posts/1/a.png) ![abs](https://example.com/b.png)',
      '',
      '<br/>[after raw html](/about)',
      ''
    ].join('\n');
    const html = render(source);
    for (const expected of [
      `href="${EXPECTED_SITE_ORIGIN}/posts/x"`, 'href="mailto:me@example.com"', 'href="#top"',
      'href="//cdn.example.com/y"', 'href="https://example.com/z"',
      `src="${EXPECTED_IMAGE_ORIGIN}/posts/1/a.png"`, 'src="https://example.com/b.png"',
      `href="${EXPECTED_SITE_ORIGIN}/about"`
    ]) {
      assertIncludes(html, expected, 'fixture');
    }
  });

  log(`\n${colors.blue}${colors.bold}Cleanup${colors.reset}`);
  test('raw HTML class/style/data-* attributes and style elements are stripped', () => {
    const source = 'Text with <br class="x" style="color:red" data-foo="1"/> break.\n\n```js\nconst y = 2;\n```\n';
    const html = render(source);
    for (const pattern of FORBIDDEN_PATTERNS) assert(!pattern.test(html), `matched ${pattern}: ${html}`);
    assert(!html.includes('data-foo'), 'data-* attribute kept');
    assertIncludes(html, '<br>', 'fixture');
  });

  log(`\n${colors.blue}${colors.bold}Footer${colors.reset}`);
  test('learning-through-writing ends with the canonical footer paragraph', () => {
    const url = `${EXPECTED_SITE_ORIGIN}/posts/learning-through-writing`;
    const html = get('learning-through-writing');
    assert(
      html.endsWith(`<hr>\n<p>Originally published at <a href="${url}">${url}</a></p>`),
      `ends with: ${html.slice(-200)}`
    );
  });

  log(`\n${colors.blue}${colors.bold}Unsupported content${colors.reset}`);
  test('<Chart data={x} /> fails and names Chart', () => {
    assertThrowsSyndicationError(() => render('Intro\n\n<Chart data={x} />\n\nOutro\n'), 'Chart');
  });

  test('inline unknown tag fails and names it', () => {
    assertThrowsSyndicationError(() => render('Some <span>inline</span> text.\n'), 'span');
  });

  test('<app> inside a fenced block passes and is escaped', () => {
    const html = render('```html\n<app>\n```\n\nAnd `<app>` inline.\n');
    assertIncludes(html, '<pre><code>&#x3C;app>\n</code></pre>', 'fixture');
    assertIncludes(html, '<code>&#x3C;app></code>', 'fixture');
  });

  test('details, summary, br and comments are allowed', () => {
    render('<details>\n<summary>S</summary>\n\nBody<br/>more<br>end\n\n</details>\n\n<!-- note -->\n');
  });

  log(`\n${colors.blue}${colors.bold}Math${colors.reset}`);
  test('inline math $f(n)$ becomes <strong>f(n)</strong> inside its paragraph', () => {
    const html = render('The cost is $f(n)$ per node.\n');
    assertIncludes(html, '<p>The cost is <strong>f(n)</strong> per node.</p>', 'fixture');
  });

  test('block math becomes a paragraph holding only a hosted <img> (alt = LaTeX)', () => {
    const { html, assets } = renderFull('Before.\n\n$$\nx^2 + 1\n$$\n\nAfter $y$.\n');
    const hash = assetHash('math', 'x^2 + 1');
    assert(/^[0-9a-f]{16}$/.test(hash), `hash ${hash}`);
    assertIncludes(html, `<p><img src="${EXPECTED_IMAGE_ORIGIN}/syndication/${hash}.png" alt="x^2 + 1"></p>`, 'fixture');
    assertIncludes(html, '<p>After <strong>y</strong>.</p>', 'inline math next to block math');
    assert(!/<pre|<code|math-display/.test(html), `math source left as code: ${html}`);
    assert(assets.length === 1, `assets: ${JSON.stringify(assets)}`);
    const [asset] = assets;
    assert(asset.kind === 'math' && asset.hash === hash && asset.path === `syndication/${hash}.png`
      && asset.post === 'fixtures/fixture.md' && asset.source === 'x^2 + 1' && asset.line === 3,
      `asset: ${JSON.stringify(asset)}`);
  });

  test('editing an equation changes its image URL; inline math records no asset', () => {
    const a = renderFull('$$\nx^2\n$$\n').assets[0].hash;
    const b = renderFull('$$\nx^3\n$$\n').assets[0].hash;
    assert(a !== b, 'same hash for different equations');
    assert(renderFull('Only $x$ inline.\n').assets.length === 0, 'inline math recorded an asset');
  });

  test('block math inside a linked-out <details> needs no image', () => {
    const { assets } = renderFull('<details>\n<summary>S</summary>\n\n$$\nx^2\n$$\n\n</details>\n');
    assert(assets.length === 0, `assets: ${JSON.stringify(assets)}`);
  });

  test('graph-theory-of-org-comms: single-line E_K(n) block is an image, not text', () => {
    const post = rendered.get('graph-theory-of-org-comms');
    assert(post, 'post did not render');
    const latex = 'E_K(n) = \\frac{n(n-1)} 2';
    const hash = assetHash('math', latex);
    const img = new RegExp(`<p><img src="${escapeRegExp(EXPECTED_IMAGE_ORIGIN)}/syndication/${hash}\\.png" alt="${escapeRegExp(latex)}" width="\\d+" height="\\d+"></p>`);
    assert(img.test(post.html), `no image paragraph for ${latex}`);
    assert(post.html.split(latex).length === 2, 'LaTeX appears outside the alt text');
    assert(post.assets.filter((a) => a.kind === 'math').length === 1, `math assets: ${post.assets.length}`);
  });

  test('language-of-mathematics: 7 block images, align blocks included, all with a size', () => {
    const post = rendered.get('language-of-mathematics');
    assert(post, 'post did not render');
    const images = post.html.match(/<p><img src="https:\/\/blog-images\.flinnlab\.com\/syndication\/[0-9a-f]{16}\.png" alt="[^"]*" width="\d+" height="\d+"><\/p>/g) ?? [];
    assert(images.length === 7, `${images.length} images`);
    assert(post.assets.length === 7, `${post.assets.length} assets`);
    assert(post.assets.filter((a) => a.source.includes('\\begin{align}')).length === 5, 'expected 5 align blocks');
    assert(!post.html.includes('\\begin{align}</'), 'align source left as text');
  });

  test('every generated image the posts use exists in data/images (8 math, 2 Mermaid, 20 table PNGs)', () => {
    const all = [...rendered.values()].flatMap((post) => post.assets);
    const unique = new Map(all.map((a) => [a.path, a]));
    const missing = [...unique.keys()].filter((path) => !existsSync(join(ASSETS_DIR, path)));
    assert(missing.length === 0, `missing: ${missing.join(', ')}`);
    const counts = {};
    for (const { kind } of unique.values()) counts[kind] = (counts[kind] ?? 0) + 1;
    assert(counts.math === 8 && counts.mermaid === 2 && counts.table === 20 && Object.keys(counts).length === 3,
      `unique assets: ${JSON.stringify(counts)}`);
  });

  test(`no image is displayed wider than ${MAX_DISPLAY_WIDTH}px; wide images keep their aspect ratio`, () => {
    const problems = [];
    let capped = 0;
    for (const { name, html, assets } of rendered.values()) {
      for (const [, src, w, h] of html.matchAll(/<img src="([^"]*\/syndication\/[0-9a-f]{16}\.png)"[^>]* width="(\d+)" height="(\d+)"/g)) {
        const width = Number(w), height = Number(h);
        if (width > MAX_DISPLAY_WIDTH) problems.push(`${name}: ${src} width ${width}`);
        if (width === MAX_DISPLAY_WIDTH) {
          capped++;
          const asset = assets.find((a) => src.endsWith(a.path));
          const png = readPngSize(join(ASSETS_DIR, asset.path));
          const expected = Math.round((png.height / png.width) * MAX_DISPLAY_WIDTH);
          if (Math.abs(height - expected) > 1) problems.push(`${name}: ${src} height ${height}, expected ${expected}`);
        }
      }
    }
    assert(problems.length === 0, `${problems.length} problems:\n      ${problems.join('\n      ')}`);
    assert(capped > 0, 'no image was capped (expected the 7-column tables to be)');
  });

  test('missing PNG fails with the post, the expected path and the command to run', () => {
    const emptyDir = mkdtempSync(join(tmpdir(), 'syndication-assets-'));
    try {
      const source = readFileSync(join(POSTS_DIR, 'graph-theory-of-org-comms.md'), 'utf-8');
      const expected = join(emptyDir, 'syndication', `${assetHash('math', 'E_K(n) = \\frac{n(n-1)} 2')}.png`);
      let error;
      try {
        renderSyndicatedPost(source, {
          slug: 'graph-theory-of-org-comms', ...origins,
          file: 'posts/graph-theory-of-org-comms.md', assetsDir: emptyDir
        });
      } catch (e) { error = e; }
      assert(error instanceof SyndicationError, `expected SyndicationError, got ${error}`);
      assertIncludes(error.message, 'posts/graph-theory-of-org-comms.md:47', 'message');
      assertIncludes(error.message, expected, 'message');
      assertIncludes(error.message, 'npm run syndication:assets', 'message');
    } finally {
      rmSync(emptyDir, { recursive: true, force: true });
    }
  });

  test('what-how-negotiation: escaped dollar amounts are text, not math', () => {
    const post = rendered.get('what-how-negotiation');
    assert(post, 'post did not render');
    assert(post.inlineMath.length === 0, `inline math found: ${JSON.stringify(post.inlineMath)}`);
    assertIncludes(post.html, 'with the $100\nincrease when the apartment around the corner is $25 cheaper', 'html');
  });

  const inlineMath = [...rendered.values()].flatMap(({ name, inlineMath: found }) =>
    found.map(({ text, line }) => `posts/${name}${line ? `:${line}` : ''}: ${text}`));
  if (inlineMath.length) {
    log(`${colors.yellow}⚠️  ${inlineMath.length} inline math expression(s) rendered as bold LaTeX (check for misread dollar amounts; escape them as \\$):${colors.reset}`);
    for (const entry of inlineMath) log(`${colors.yellow}    • ${entry}${colors.reset}`);
  } else {
    log('    no inline math in any post');
  }

  log(`\n${colors.blue}${colors.bold}Section ids (link-out targets)${colors.reset}`);
  test('duplicate headings get notes, notes-1; link-out targets the nearest heading', () => {
    const { urls, headingIds } = sectionUrls('## Notes\n\n<details>\n<summary>A</summary>\n\nx\n\n</details>\n\n## Notes\n\n| A | B |\n| - | - |\n| 1 | 2 |\n');
    assert(JSON.stringify(headingIds) === '["notes","notes-1"]', `heading ids: ${JSON.stringify(headingIds)}`);
    const base = `${EXPECTED_SITE_ORIGIN}/posts/fixture`;
    assert(JSON.stringify(urls) === JSON.stringify([`${base}#notes`, `${base}#notes-1`]), `urls: ${JSON.stringify(urls)}`);
  });

  test('an element before any heading links to the post with no fragment', () => {
    const { urls } = sectionUrls('| A | B |\n| - | - |\n| 1 | 2 |\n\n## Later\n');
    assert(urls.length === 1 && urls[0] === `${EXPECTED_SITE_ORIGIN}/posts/fixture`, `urls: ${JSON.stringify(urls)}`);
  });

  test('headings inside <details> and blockquotes consume slugs, as on the blog', () => {
    const { urls, headingIds } = sectionUrls('<details>\n<summary>S</summary>\n\n## Notes\n\n</details>\n\n> ## Notes\n\n## Notes\n\n<details>\n<summary>T</summary>\n\n</details>\n');
    assert(JSON.stringify(headingIds) === '["notes","notes-1","notes-2"]', `heading ids: ${JSON.stringify(headingIds)}`);
    assert(urls[0] === `${EXPECTED_SITE_ORIGIN}/posts/fixture`, `first details: ${urls[0]}`);
    assert(urls[1] === `${EXPECTED_SITE_ORIGIN}/posts/fixture#notes-2`, `second details: ${urls[1]}`);
  });

  test('heading text matches the blog: smartypants dashes, inline code, emphasis, links', () => {
    const { headingIds } = sectionUrls("## Plan -- v2\n\n## Use `npm run` *now*\n\n## See [the docs](/docs) isn't it...\n\n## a---b\n");
    const expected = ['plan--v2', 'use-npm-run-now', 'see-the-docs-isnt-it', 'a---b'];
    assert(JSON.stringify(headingIds) === JSON.stringify(expected), `heading ids: ${JSON.stringify(headingIds)}`);
  });

  log(`\n${colors.blue}${colors.bold}Collapsible sections${colors.reset}`);
  test('consuming-books: lit note replaced by a link to #zettelkasten-method-my-flavor', () => {
    const post = rendered.get('consuming-books');
    assert(post, 'post did not render');
    const url = `${EXPECTED_SITE_ORIGIN}/posts/consuming-books#zettelkasten-method-my-flavor`;
    assertIncludes(post.html, `<p><em>Example of a Lit Note</em>: <a href="${url}">view it on the blog</a></p>`, 'html');
    const start = post.source.split('\n').findIndex((line) => line.trim() === '<details>') + 1;
    const leaked = detailsBodyLines(post.source, start).filter((line) => post.html.includes(line));
    assert(start > 0, 'no <details> in source');
    assert(leaked.length === 0, `lit note contents leaked: ${leaked.slice(0, 3).join(' | ')}`);
  });

  test('gen-ai-development-1: "Raw project notes" without "[click to expand]"', () => {
    const html = get('gen-ai-development-1');
    assertIncludes(html, '<em>Raw project notes</em>', 'html');
    assert(!html.includes('click to expand'), 'contains the [click to expand] hint');
  });

  test('no post contains <details or <summary', () => {
    const offenders = [...rendered.values()]
      .filter(({ html }) => html.includes('<details') || html.includes('<summary'))
      .map(({ name }) => name);
    assert(offenders.length === 0, `found in: ${offenders.join(', ')}`);
  });

  test('details fixture: whole block replaced, content dropped, nested details handled', () => {
    const html = render('## Intro\n\n<details>\n<summary>Outer [more]</summary>\n\nsecret one\n\n<details>\n<summary>Inner</summary>\n\nsecret two\n\n</details>\n\nsecret three\n\n</details>\n\nAfter.\n');
    assertIncludes(html, `<p><em>Outer</em>: <a href="${EXPECTED_SITE_ORIGIN}/posts/fixture#intro">view it on the blog</a></p>`, 'fixture');
    assert(!/secret|Inner|<details|<summary/.test(html), `content kept: ${html}`);
    assertIncludes(html, '<p>After.</p>', 'fixture');
  });

  log(`\n${colors.blue}${colors.bold}Mermaid diagrams${colors.reset}`);
  test('graph-theory-of-org-comms: diagram is a hosted image with a size, no Mermaid source left', () => {
    const post = rendered.get('graph-theory-of-org-comms');
    assert(post, 'post did not render');
    const [diagram] = post.assets.filter((a) => a.kind === 'mermaid');
    assert(diagram, 'no Mermaid asset recorded');
    const img = `<p><img src="${EXPECTED_IMAGE_ORIGIN}/syndication/${diagram.hash}.png" alt="Diagram: Communication Channel Growth" width="`;
    assertIncludes(post.html, img, 'html');
    for (const text of ['xychart-beta', 'x-axis', 'line [', '<pre>']) {
      assert(!post.html.includes(text), `contains ${JSON.stringify(text)}`);
    }
  });

  test('collaborative-remote-planning-tool: flowchart is an image with alt "Diagram"', () => {
    const post = rendered.get('collaborative-remote-planning-tool');
    assert(post, 'post did not render');
    assert(post.assets.filter((a) => a.kind === 'mermaid').length === 1, 'expected one Mermaid asset');
    assert(/<p><img src="[^"]*\/syndication\/[0-9a-f]{16}\.png" alt="Diagram" width="\d+" height="\d+"><\/p>/.test(post.html), 'no diagram image');
    assert(!post.html.includes('flowchart') && !post.html.includes('fa:fa-'), 'Mermaid source left');
  });

  test('mermaid fence fixture → image; editing the diagram changes its URL', () => {
    const a = renderFull('```mermaid\nflowchart LR\n  A --> B\n```\n');
    const b = renderFull('```mermaid\nflowchart LR\n  A --> C\n```\n');
    const hash = assetHash('mermaid', 'flowchart LR\n  A --> B');
    assertIncludes(a.html, `<p><img src="${EXPECTED_IMAGE_ORIGIN}/syndication/${hash}.png" alt="Diagram"></p>`, 'fixture');
    assert(a.assets.length === 1 && a.assets[0].kind === 'mermaid' && a.assets[0].line === 1, `assets: ${JSON.stringify(a.assets)}`);
    assert(b.assets[0].hash !== hash, 'same hash for different diagrams');
    assert(!a.html.includes('flowchart'), 'source left in HTML');
  });

  test('<Mermaid> inside a linked-out <details> needs no image; other code blocks are untouched', () => {
    const { assets, html } = renderFull('<details>\n<summary>S</summary>\n\n<Mermaid>\nflowchart LR\n  A --> B\n</Mermaid>\n\n</details>\n\n```js\nconst m = 1;\n```\n');
    assert(assets.length === 0, `assets: ${JSON.stringify(assets)}`);
    assertIncludes(html, '<pre><code>const m = 1;\n</code></pre>', 'fixture');
  });

  test('missing Mermaid PNG fails with the post, line and expected path', () => {
    const emptyDir = mkdtempSync(join(tmpdir(), 'syndication-assets-'));
    try {
      const definition = 'flowchart LR\n  A --> B';
      let error;
      try { renderFull(`Intro\n\n\`\`\`mermaid\n${definition}\n\`\`\`\n`, 'fixture', { assetsDir: emptyDir }); } catch (e) { error = e; }
      assert(error instanceof SyndicationError, `expected SyndicationError, got ${error}`);
      assertIncludes(error.message, 'fixtures/fixture.md:3', 'message');
      assertIncludes(error.message, join(emptyDir, 'syndication', `${assetHash('mermaid', definition)}.png`), 'message');
      assertIncludes(error.message, 'Mermaid diagram', 'message');
    } finally {
      rmSync(emptyDir, { recursive: true, force: true });
    }
  });

  log(`\n${colors.blue}${colors.bold}Tables${colors.reset}`);
  test('no post contains <table', () => {
    const offenders = [...rendered.values()].filter(({ html }) => html.includes('<table')).map(({ name }) => name);
    assert(offenders.length === 0, `found in: ${offenders.join(', ')}`);
  });

  test('every table image is followed by a "View the table on the blog" link to its post', () => {
    const problems = [];
    let tables = 0;
    for (const { slug, name, html, assets } of rendered.values()) {
      for (const asset of assets.filter((a) => a.kind === 'table')) {
        tables++;
        const re = new RegExp(`<p><img src="${escapeRegExp(`${EXPECTED_IMAGE_ORIGIN}/${asset.path}`)}" alt="[^"]+" width="\\d+" height="\\d+"></p>\\n<p><a href="${escapeRegExp(`${EXPECTED_SITE_ORIGIN}/posts/${slug}`)}(#[^"]+)?">View the table on the blog</a></p>`);
        if (!re.test(html)) problems.push(`${name}:${asset.line}`);
      }
    }
    assert(tables === 21, `${tables} tables (expected 21: 22 in the posts, one inside a linked-out <details>)`);
    assert(problems.length === 0, `${problems.length} problems:\n      ${problems.join('\n      ')}`);
  });

  test('A|B / 1|2 fixture: image alt "A: 1; B: 2", link to the nearest heading', () => {
    const { html, assets } = renderFull('# Title\n\n## Results\n\n| A | B |\n| - | - |\n| 1 | 2 |\n');
    const hash = assetHash('table', '| A | B |\n| - | - |\n| 1 | 2 |');
    assert(assets.length === 1 && assets[0].hash === hash && assets[0].line === 5, `assets: ${JSON.stringify(assets)}`);
    assertIncludes(html, `<p><img src="${EXPECTED_IMAGE_ORIGIN}/syndication/${hash}.png" alt="A: 1; B: 2"></p>\n<p><a href="${EXPECTED_SITE_ORIGIN}/posts/fixture#results">View the table on the blog</a></p>`, 'fixture');
  });

  test('a table before any heading links to the post with no fragment', () => {
    const html = render('| A | B |\n| - | - |\n| 1 | 2 |\n\n## Later\n');
    assertIncludes(html, `<a href="${EXPECTED_SITE_ORIGIN}/posts/fixture">View the table on the blog</a>`, 'fixture');
  });

  test('alt text: rows joined by " | ", formatting flattened, <br> → space, empty cells left out', () => {
    const { html } = renderFull('| Name | Notes |\n| - | - |\n| **Bold** `code` | [link](/x)<br/>second |\n| Only | |\n');
    assertIncludes(html, 'alt="Name: Bold code; Notes: link second | Name: Only"', 'fixture');
  });

  test('editing a cell changes the image URL; a table in a blockquote hashes as a standalone table', () => {
    const a = renderFull('| A | B |\n| - | - |\n| 1 | 2 |\n').assets[0].hash;
    const b = renderFull('| A | B |\n| - | - |\n| 1 | 3 |\n').assets[0].hash;
    const quoted = renderFull('> | A | B |\n> | - | - |\n> | 1 | 2 |\n').assets[0];
    assert(a !== b, 'same hash after editing a cell');
    assert(quoted.source === '| A | B |\n| - | - |\n| 1 | 2 |' && quoted.hash === a, `blockquote source: ${JSON.stringify(quoted.source)}`);
  });

  test('a table inside a linked-out <details> needs no image (daily-journaling-report-3)', () => {
    const post = rendered.get('daily-journaling-report-3');
    assert(post, 'post did not render');
    assert(post.assets.filter((a) => a.kind === 'table').length === 0, 'table asset recorded');
    assert(!post.html.includes('View the table on the blog'), 'table link-out present');
  });

  test('missing table PNG fails with the post, line and expected path', () => {
    const emptyDir = mkdtempSync(join(tmpdir(), 'syndication-assets-'));
    try {
      let error;
      try { renderFull('Intro\n\n| A | B |\n| - | - |\n| 1 | 2 |\n', 'fixture', { assetsDir: emptyDir }); } catch (e) { error = e; }
      assert(error instanceof SyndicationError, `expected SyndicationError, got ${error}`);
      assertIncludes(error.message, 'fixtures/fixture.md:3', 'message');
      assertIncludes(error.message, join(emptyDir, 'syndication', `${assetHash('table', '| A | B |\n| - | - |\n| 1 | 2 |')}.png`), 'message');
    } finally {
      rmSync(emptyDir, { recursive: true, force: true });
    }
  });

  log(`\n${colors.blue}${colors.bold}Chromium lookup${colors.reset}`);
  test('finds a browser on this machine (PUPPETEER_EXECUTABLE_PATH or PATH)', () => {
    const found = findChromium();
    assert(existsSync(found), `found ${found}, which does not exist`);
  });

  test('lookup order: PUPPETEER_EXECUTABLE_PATH, then PATH names in order, then fixed locations', () => {
    const dir = mkdtempSync(join(tmpdir(), 'find-chromium-'));
    try {
      const make = (name) => {
        const file = join(dir, name);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, '#!/bin/sh\n');
        chmodSync(file, 0o755);
        return file;
      };
      const chrome = make('bin1/google-chrome');
      const chromium = make('bin2/chromium');
      const fixed = make('Applications/Chrome');
      const override = make('custom/browser');
      const PATH = `${join(dir, 'bin1')}:${join(dir, 'bin2')}`;
      assert(findChromium({ env: { PATH }, fixed: [fixed] }) === chromium, 'chromium should win over google-chrome');
      assert(findChromium({ env: { PATH: join(dir, 'bin1') }, fixed: [fixed] }) === chrome, 'google-chrome on PATH');
      assert(findChromium({ env: { PATH: '' }, fixed: [fixed] }) === fixed, 'fixed location');
      assert(findChromium({ env: { PATH, PUPPETEER_EXECUTABLE_PATH: override }, fixed: [fixed] }) === override, 'override');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('empty PATH and no browser anywhere → clear error saying what to install or set', () => {
    let error;
    try { findChromium({ env: { PATH: '' }, fixed: ['/nonexistent/chrome'] }); } catch (e) { error = e; }
    assert(error, 'nothing thrown');
    for (const text of ['No Chromium or Chrome found', 'Install Chromium or Google Chrome', 'PUPPETEER_EXECUTABLE_PATH']) {
      assertIncludes(error.message, text, 'message');
    }
  });

  log(`\n${colors.blue}${colors.bold}Substack feed builder${colors.reset}`);
  const fixtureFeed = (post) =>
    buildSubstackFeed({
      siteOrigin: EXPECTED_SITE_ORIGIN,
      year: 2024,
      posts: [{ slug: 'fixture', title: 'T', description: 'D', published: '2024-02-12', html: '<p>x</p>', ...post }]
    });

  test('title and description escape & < > \' "', () => {
    const nasty = `Tom & Jerry <b>'quoted'</b> "double"`;
    const xml = fixtureFeed({ title: nasty, description: nasty });
    assertIncludes(xml, '<title>Tom &amp; Jerry &lt;b&gt;&apos;quoted&apos;&lt;/b&gt; &quot;double&quot;</title>', 'title');
    assertIncludes(xml, '<description>Tom &amp; Jerry &lt;b&gt;&apos;quoted&apos;&lt;/b&gt; &quot;double&quot;</description>', 'description');
    const [item] = parseFeed(xml).rss.channel.item;
    assert(item.title === nasty, `title round trip: ${item.title}`);
    assert(item.description === nasty, `description round trip: ${item.description}`);
  });

  test('"]]>" in the HTML survives the CDATA round trip', () => {
    const html = '<pre><code>a[b[0]]>c ]]> and ]]]]> &amp; &lt;x&gt;</code></pre>\n<p>end]]></p>';
    const xml = fixtureFeed({ html });
    assertIncludes(xml, ']]]]><![CDATA[>', 'split CDATA');
    const [item] = parseFeed(xml).rss.channel.item;
    assert(item['content:encoded'] === html, `decoded: ${JSON.stringify(item['content:encoded'])}`);
  });

  test('item fields: link, permalink guid, RFC 822 pubDate, content namespace', () => {
    const feed = parseFeed(fixtureFeed({ slug: 'after-hours-deployment-symptom' }));
    const url = `${EXPECTED_SITE_ORIGIN}/posts/after-hours-deployment-symptom`;
    assert(feed.rss['@_version'] === '2.0', 'rss version');
    assert(feed.rss['@_xmlns:content'] === CONTENT_NS, 'xmlns:content');
    const [item] = feed.rss.channel.item;
    assert(item.link === url, `link: ${item.link}`);
    assert(item.guid['#text'] === url && item.guid['@_isPermaLink'] === 'true', `guid: ${JSON.stringify(item.guid)}`);
    assert(item.pubDate === 'Mon, 12 Feb 2024 00:00:00 GMT', `pubDate: ${item.pubDate}`);
  });

  log(`\n${colors.blue}${colors.bold}Feed selection (SUBSTACK_FEED)${colors.reset}`);
  test('unset or "full" means every post; "minimal" is accepted; anything else throws', () => {
    assert(feedMode(undefined) === 'full' && feedMode('') === 'full' && feedMode('full') === 'full', 'full');
    assert(feedMode('minimal') === 'minimal' && feedMode(' Minimal ') === 'minimal', 'minimal');
    let threw = false;
    try { feedMode('mini'); } catch (e) { threw = /SUBSTACK_FEED must be one of full, minimal/.test(e.message); }
    assert(threw, 'feedMode("mini") should throw naming the allowed values');
  });

  test(`minimal list has ${MINIMAL_FEED_SLUGS.length} existing posts, kept newest first`, () => {
    const all = [...rendered.values()];
    assert(MINIMAL_FEED_SLUGS.length === 6, `expected 6 slugs, got ${MINIMAL_FEED_SLUGS.length}`);
    const picked = selectFeedPosts(all, 'minimal').map((p) => p.slug);
    assert(picked.length === 6, `selected ${picked.length}: ${picked.join(', ')}`);
    const order = all.map((p) => p.slug).filter((s) => picked.includes(s));
    assert(picked.join() === order.join(), 'order differs from the full feed');
    assert(selectFeedPosts(all, 'full').length === all.length, 'full should keep every post');
    let threw = false;
    try { selectFeedPosts(all.filter((p) => p.slug !== MINIMAL_FEED_SLUGS[0]), 'minimal'); } catch (e) { threw = e.message.includes(MINIMAL_FEED_SLUGS[0]); }
    assert(threw, 'a missing minimal slug should throw naming it');
  });

  test('minimal list covers tables, block math, Mermaid flowchart + xychart, <details> and one plain post', () => {
    const picked = MINIMAL_FEED_SLUGS.map((slug) => rendered.get(slug));
    const kinds = new Set(picked.flatMap((p) => (p.assets ?? []).map((a) => a.kind)));
    for (const kind of ['table', 'math', 'mermaid']) assert(kinds.has(kind), `no ${kind} image in the minimal feed`);
    const diagrams = picked.flatMap((p) => (p.assets ?? []).filter((a) => a.kind === 'mermaid').map((a) => a.source.trim().split(/\s/)[0]));
    for (const type of ['flowchart', 'xychart-beta']) assert(diagrams.includes(type), `no Mermaid ${type} in the minimal feed (have: ${diagrams.join(', ')})`);
    assert(picked.some((p) => /<details/.test(p.source)), 'no <details> post in the minimal feed');
    const plain = picked.filter((p) => !(p.assets ?? []).length && !/<details/.test(p.source));
    assert(plain.length >= 1, 'no ordinary post (no converted content) in the minimal feed');
  });

  log(`\n${colors.blue}${colors.bold}Built feed and preview pages${colors.reset}`);
  if (!existsSync(FEED_FILE)) {
    log(`${colors.yellow}⏭️  skipped: run after build (APP_ENV=staging npm run build); ${FEED_FILE} not found${colors.reset}`);
  } else {
    let items = [];
    test('build/api/substack.xml parses as RSS 2.0 with xmlns:content', () => {
      const feed = parseFeed(readFileSync(FEED_FILE, 'utf-8'));
      assert(feed.rss['@_version'] === '2.0', 'rss version');
      assert(feed.rss['@_xmlns:content'] === CONTENT_NS, `xmlns:content was ${feed.rss['@_xmlns:content']}`);
      items = feed.rss.channel.item ?? [];
    });

    // The build doesn't record SUBSTACK_FEED, so tell the modes apart by content:
    // a minimal build has exactly the minimal slugs, anything else must be full.
    const builtSlugs = items.map((item) => String(item.link).split('/posts/')[1]);
    const builtMode = builtSlugs.length === MINIMAL_FEED_SLUGS.length
      && MINIMAL_FEED_SLUGS.every((slug) => builtSlugs.includes(slug)) ? 'minimal' : 'full';
    const feedPosts = selectFeedPosts([...rendered.values()], builtMode);
    log(`  built feed looks like SUBSTACK_FEED=${builtMode} (${items.length} items)`);

    test(`item count equals the number of posts for SUBSTACK_FEED=${builtMode} (${feedPosts.length})`, () => {
      assert(items.length === feedPosts.length, `feed has ${items.length} items`);
    });

    // gray-matter gives YAML dates as Date objects, quoted ones as strings.
    const dateOf = ({ metadata: { published } }) =>
      published instanceof Date ? published.getTime() : new Date(String(published).split('T')[0]).getTime();

    test('items are newest first, first item is the newest post', () => {
      const times = items.map((item) => new Date(item.pubDate).getTime());
      const newest = Math.max(...feedPosts.map(dateOf));
      assert(times[0] === newest, `first item ${items[0]?.pubDate} is not the newest (${new Date(newest).toUTCString()})`);
      const unordered = times.findIndex((t, i) => i > 0 && t > times[i - 1]);
      assert(unordered === -1, `item ${unordered} is newer than the one before it`);
    });

    const itemsBySlug = new Map(items.map((item) => [String(item.link).split('/posts/')[1], item]));

    test('every post has an item with correct link, guid, title and content:encoded', () => {
      const problems = [];
      for (const { slug, html, metadata } of feedPosts) {
        const item = itemsBySlug.get(slug);
        const url = `${EXPECTED_SITE_ORIGIN}/posts/${slug}`;
        if (!item) { problems.push(`${slug}: no item`); continue; }
        if (item.link !== url) problems.push(`${slug}: link ${item.link}`);
        if (item.guid?.['#text'] !== url || item.guid?.['@_isPermaLink'] !== 'true') problems.push(`${slug}: guid ${JSON.stringify(item.guid)}`);
        if (item.title !== buildTitle(metadata)) problems.push(`${slug}: title ${item.title}`);
        if (item['content:encoded'] !== html) problems.push(`${slug}: content:encoded differs from renderSyndicatedPost`);
      }
      assert(problems.length === 0, `${problems.length} problems:\n      ${problems.join('\n      ')}`);
    });

    // Preview pages are staging-only: a production build writes no build/substack/.
    const PREVIEW_DIR = join(BUILD_DIR, 'substack');
    if (!existsSync(PREVIEW_DIR)) {
      log(`${colors.yellow}⏭️  preview pages skipped: ${PREVIEW_DIR} not found (production build; build with APP_ENV=staging to check them)${colors.reset}`);
    } else test('every post has a noindex preview page whose article HTML equals its feed HTML', () => {
      // Previews cover every post whatever SUBSTACK_FEED is, so compare with the
      // rendered HTML (which the test above checks equals content:encoded).
      const problems = [];
      for (const { slug, html } of rendered.values()) {
        const file = join(BUILD_DIR, 'substack', `${slug}.html`);
        if (!existsSync(file)) { problems.push(`${slug}: ${file} missing`); continue; }
        const page = readFileSync(file, 'utf-8');
        if (!page.includes('<meta name="robots" content="noindex">')) problems.push(`${slug}: no noindex meta`);
        const article = extractPreviewHtml(page);
        if (article === null) problems.push(`${slug}: article#substack-html not found`);
        else if (article !== html) problems.push(`${slug}: article HTML differs from the feed HTML`);
      }
      assert(problems.length === 0, `${problems.length} problems:\n      ${problems.join('\n      ')}`);
    });
    test('every link-out fragment in the feed is an id on the built blog page (D8)', () => {
      const problems = [];
      let checked = 0;
      for (const [slug, item] of itemsBySlug) {
        const postUrl = `${EXPECTED_SITE_ORIGIN}/posts/${slug}#`;
        const fragments = [...String(item['content:encoded']).matchAll(/href="([^"]*)"/g)]
          .map((m) => m[1])
          .filter((href) => href.startsWith(postUrl))
          .map((href) => href.slice(postUrl.length));
        if (!fragments.length) continue;
        const file = join(BUILD_DIR, 'posts', `${slug}.html`);
        if (!existsSync(file)) { problems.push(`${slug}: ${file} missing`); continue; }
        const ids = new Set([...readFileSync(file, 'utf-8').matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]));
        for (const fragment of fragments) {
          checked++;
          if (!ids.has(fragment)) problems.push(`${slug}: #${fragment} not found on build/posts/${slug}.html`);
        }
      }
      assert(checked > 0, 'no link-out fragments found in the feed');
      assert(problems.length === 0, `${problems.length} problems:\n      ${problems.join('\n      ')}`);
    });
  }

  test('siteNav has no /substack entry', () => {
    const config = readFileSync(CONFIG_FILE, 'utf-8');
    const nav = config.match(/export const siteNav = \[([\s\S]*?)\];/);
    assert(nav, 'siteNav not found in src/lib/config.js');
    assert(!nav[1].includes('/substack'), 'siteNav links to /substack');
  });

  // Summary
  log(`\n${colors.bold}📊 Summary${colors.reset}`);
  log(`${colors.green}Passed: ${results.passed}${colors.reset}`);
  log(`${colors.red}Failed: ${results.failed}${colors.reset}`);

  if (results.failed > 0) {
    log(`\n${colors.bold}🔧 Failures${colors.reset}`);
    for (const failure of results.failures) {
      log(`  ${colors.yellow}${failure.name}${colors.reset}`);
    }
    process.exit(1);
  } else {
    log(`\n${colors.green}🎉 All syndication tests passed!${colors.reset}`);
    process.exit(0);
  }
}

// Run the tests
runTests();
