#!/usr/bin/env node
// @ts-nocheck -- Node script; the project has no @types/node for svelte-check.

import { existsSync, readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import { renderSyndicatedPost, SyndicationError } from '../src/lib/syndication/index.js';
import { prepass } from '../src/lib/syndication/prepass.js';
import { getSyndicationOrigins } from '../src/lib/syndication/origins.js';
import { buildSubstackFeed } from '../src/lib/utils/substackFeed.js';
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

const render = (source, slug = 'fixture') =>
  renderSyndicatedPost(source, { slug, ...origins, file: `fixtures/${slug}.md` }).html;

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
      const { html, metadata } = renderSyndicatedPost(post.source, {
        slug: post.slug,
        ...origins,
        file: `posts/${post.name}`
      });
      rendered.set(post.slug, { ...post, html, metadata });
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
    assertIncludes(html, '<pre><code>xychart-beta\n  title "Communication Channel Growth"', 'html');
  });

  test('collaborative-remote-planning-tool: Mermaid becomes a code block', () => {
    const html = get('collaborative-remote-planning-tool');
    assert(!html.includes('Mermaid'), 'contains Mermaid');
    assertIncludes(html, '<pre><code>flowchart LR\n    A(Planning)', 'html');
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
      '<details>',
      '<summary>S</summary>',
      '',
      '[in details](/about)',
      '',
      '</details>',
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

  log(`\n${colors.blue}${colors.bold}Built feed and preview pages${colors.reset}`);
  if (!existsSync(FEED_FILE)) {
    log(`${colors.yellow}⏭️  skipped: run after build (APP_ENV=production npm run build); ${FEED_FILE} not found${colors.reset}`);
  } else {
    let items = [];
    test('build/api/substack.xml parses as RSS 2.0 with xmlns:content', () => {
      const feed = parseFeed(readFileSync(FEED_FILE, 'utf-8'));
      assert(feed.rss['@_version'] === '2.0', 'rss version');
      assert(feed.rss['@_xmlns:content'] === CONTENT_NS, `xmlns:content was ${feed.rss['@_xmlns:content']}`);
      items = feed.rss.channel.item ?? [];
    });

    test(`item count equals the number of posts (${posts.length})`, () => {
      assert(items.length === posts.length, `feed has ${items.length} items`);
    });

    // gray-matter gives YAML dates as Date objects, quoted ones as strings.
    const dateOf = ({ metadata: { published } }) =>
      published instanceof Date ? published.getTime() : new Date(String(published).split('T')[0]).getTime();

    test('items are newest first, first item is the newest post', () => {
      const times = items.map((item) => new Date(item.pubDate).getTime());
      const newest = Math.max(...[...rendered.values()].map(dateOf));
      assert(times[0] === newest, `first item ${items[0]?.pubDate} is not the newest (${new Date(newest).toUTCString()})`);
      const unordered = times.findIndex((t, i) => i > 0 && t > times[i - 1]);
      assert(unordered === -1, `item ${unordered} is newer than the one before it`);
    });

    const itemsBySlug = new Map(items.map((item) => [String(item.link).split('/posts/')[1], item]));

    test('every post has an item with correct link, guid, title and content:encoded', () => {
      const problems = [];
      for (const { slug, html, metadata } of rendered.values()) {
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

    test('every post has a noindex preview page whose article HTML equals content:encoded', () => {
      const problems = [];
      for (const { slug } of rendered.values()) {
        const file = join(BUILD_DIR, 'substack', `${slug}.html`);
        if (!existsSync(file)) { problems.push(`${slug}: ${file} missing`); continue; }
        const page = readFileSync(file, 'utf-8');
        if (!page.includes('<meta name="robots" content="noindex">')) problems.push(`${slug}: no noindex meta`);
        const article = extractPreviewHtml(page);
        if (article === null) problems.push(`${slug}: article#substack-html not found`);
        else if (article !== itemsBySlug.get(slug)?.['content:encoded']) problems.push(`${slug}: article HTML differs from content:encoded`);
      }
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
