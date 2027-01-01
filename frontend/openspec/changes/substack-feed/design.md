# Design

## Context

- Posts are `frontend/posts/*.md`, compiled by mdsvex into Svelte components. `src/lib/posts.js` loads their metadata with `import.meta.glob`. The existing `src/routes/api/rss.xml/+server.js` builds the XML with template strings. This change follows the same pattern.
- The mdsvex output isn't portable. `remarkDynamicBlobLinks` makes image URLs absolute only for whichever env the build uses (`.env` points at `blog-images-dev`). KaTeX emits HTML that needs its CSS. `<Mermaid>` renders in the browser. Tailwind classes get added to inline code and tables.
- What's in the 100 posts today: 16 use root-relative images, 44 link to `/posts/...`, 12 have tables, 3 have `<details>`, 2 use `<Mermaid>` with a `<script>` import, and about 3 use `$`/`$$` math. There are no footnotes.
- Images live in `data/images/` (paths like `/posts/0095/…`). `task deploy:data:production` syncs them to the `flinnlab-blog-images` R2 bucket with rclone, which serves `https://blog-images.flinnlab.com`. The frontend CI build has no R2 credentials and uploads nothing.
- The build uses `adapter-static` with `strict: true`. A thrown error during prerender fails `task build:frontend:production` in `ci.yml` and `build-n-publish.yml`.

## Goals / Non-Goals

**Goals:**
- One pure function, `renderSyndicatedPost(source, { slug })`, that returns the HTML. The feed route, the preview route, the asset generator and the tests all call it, so their output can't differ.
- Builds stay deterministic and need no browser. Only generating assets needs Chromium.
- Phase 1 (feed + preview + URL rewriting + fallbacks) can ship before any PNG work.

**Non-Goals:**
- Automatically publishing to Substack through its API, or syncing on a schedule. Substack doesn't offer this for RSS, and importing stays manual.
- Changing how posts render on the site, or reusing this pipeline for the site.
- Pointing links between posts at their Substack copies. Links always go to the canonical site.

## Decisions

### D1. A dedicated unified pipeline instead of post-processing mdsvex output
Pipeline: `remark-parse → remark-gfm → remark-math → syndication remark plugins → remark-rehype (allowDangerousHtml) → rehype plugins → rehype-stringify`. It lives in `src/lib/syndication/` as plain ES modules, with no `$lib`, `$app` or `$env` imports, so Node scripts and tests can import it directly.
- *Alternative:* SSR-render the mdsvex component (`module.default.render()`) and clean up the HTML. Rejected: it would mean undoing Tailwind classes, the KaTeX DOM, layout wrappers and client-side Mermaid after the fact, and would break with every site change.

### D2. A text pre-pass for Svelte-only syntax
Before parsing, a small source pre-pass:
1. removes front matter (`gray-matter`, which also returns the metadata),
2. removes `<script>…</script>` blocks,
3. rewrites `<Mermaid>…</Mermaid>` into a ```` ```mermaid ```` fence.

CommonMark ends an HTML block at a blank line, so a `<Mermaid>` body with blank lines would be split into separate nodes. Turning it into a fence first avoids that, and from there on there's only one diagram form to handle.

### D3. Transforms as remark/rehype plugins
- **`<details>`/`<summary>`:** remark sees them as `html` nodes around normal markdown. A remark plugin turns `<summary>X</summary>` into `**X**` in its own paragraph and drops the `<details>` / `</details>` nodes. The content in between is already parsed markdown.
- **Tables:** a remark plugin replaces each `table` node with a `list`. Each item is `Header: value; Header: value`, taken from the header row. After the list comes a paragraph linking "View the original table at …" to the canonical URL.
- **URLs:** a rehype plugin rewrites root-relative `img[src]` to `IMAGE_ORIGIN + path` and `a[href]` to `SITE_ORIGIN + path`.
- **Cleanup:** a rehype plugin removes every `class`/`style` attribute and any remaining `style`/`script` elements. As a last step it checks that none are left.
- **Footer:** a rehype plugin adds `<hr><p>Originally published at <a href="…">…</a></p>`.
- **Unsupported-content check:** remark visits `html` nodes only. Code and inlineCode nodes are separate node types, so `<app>` inside a code block is never flagged. Anything not in the allow-list (`script`, `details`, `summary`, `br`, closing tags for these) throws `SyndicationError(file, construct)`.

### D4. Always use production origins
`SITE_ORIGIN` and `IMAGE_ORIGIN` are read from `.env.production` (`loadEnv('production', …)` → `PUBLIC_SITE`, `PUBLIC_IMAGESOURCE`), whatever `APP_ENV` is. The pure pipeline takes them as options. A staging or dev build of the feed therefore still points Substack at images it can fetch.

### D5. Generated PNGs: render locally, commit to `data/images/`, verify in CI
Rasterizing happens in a separate command, `npm run syndication:assets`. It walks every post, collects each diagram and math node, and writes `data/images/syndication/<hash>.png`, where `hash = sha256(kind | displayMode | source | RENDER_VERSION)` truncated to 16 hex characters. Files that already exist are skipped, so running it again changes nothing. The PNGs get committed and published by the existing `task deploy:data:production`. During the build, the pipeline replaces each node with `<img src="IMAGE_ORIGIN/syndication/<hash>.png" alt="…">`. If `../data/images/syndication/<hash>.png` doesn't exist, the build fails and names the post and the path.
- **Mermaid:** rendered with `@mermaid-js/mermaid-cli` (Puppeteer/Chromium), light theme, white background, scale 2.
- **Math:** MathJax (TeX → SVG, no browser), then `@resvg/resvg-js` converts to PNG at scale 3 on white. Inline expressions sit on the same baseline height as the text. `alt` is the LaTeX source.
- `RENDER_VERSION` is a constant to bump whenever theme or scale settings change, which forces every image to regenerate.
- *Alternative considered: render in CI and upload to R2 during the frontend build.* Rejected for now. It would add Chromium and R2 write credentials to the frontend build, make a content build depend on a network upload, and make PR builds write to the production bucket. The assets change rarely (about 3 posts today), so committing them costs little. Hash-based names plus the build check give the same guarantee: the feed can't point at a missing image. If diagrams become common, this can move into `build-n-publish.yml` later without changing the specs.
- **Chromium on NixOS:** Puppeteer's bundled Chromium doesn't run on NixOS. The flake devShell should provide Chromium and set `PUPPETEER_EXECUTABLE_PATH` (or use nixpkgs' `mermaid-cli`). Math rendering needs none of this.

### D6. Routes
- `src/routes/api/substack.xml/+server.js`: `prerender = true`. It loads raw sources with `import.meta.glob('/posts/*.md', { query: '?raw', import: 'default', eager: true })` and gets metadata and title from the existing `getPosts()`/`buildTitle`. It wraps the HTML in CDATA and splits any `]]>` into `]]]]><![CDATA[>`. It's added to `prerender.entries` in `svelte.config.js`.
- `src/routes/substack/[slug]/+page.server.js` + `+page.svelte`: `prerender = true`, with `entries()` returning every slug, because nothing links to these pages and the crawler wouldn't find them. The page renders `{@html html}` inside a plain `prose` container, with a "Copy HTML" button and `<meta name="robots" content="noindex">`. It isn't added to `siteNav`.

### D7. Tests
`tests/test-syndication.js`, written in the style of `test-links.js` and run by `task test:frontend:all`. It renders every post, checks for forbidden attributes and elements, checks that the feed XML parses, and runs fixture cases that map to the spec scenarios (table, details, script, `]]>`, unknown component, tags in code).

## Risks / Trade-offs

- [Substack's editor may not support **inline** images, and could move inline math images into their own blocks and break sentences] → No current post uses inline math (content review, tasks 0.3–0.5), so this is only a risk for future posts. If it's confirmed in a trial import, change the spec so inline math falls back to Unicode or the LaTeX source in `<code>`.
- [remark-math reads text between two `$` signs (dollar amounts) as inline math] → Content review item 0.5 lists the affected posts. Escape them as `\$` in the posts; this also fixes them on the site if they're broken there.
- [Substack may strip or reformat elements (e.g. `<hr>`, nested lists, `<pre>` language hints)] → Trial import into a throwaway Substack publication before the real one. The preview page makes fixes quick.
- [Someone edits a diagram and forgets `syndication:assets`] → The build fails with the exact command to run. The AGENTS.md checklist covers it.
- [Images are committed but the data deploy hasn't run, so the feed points at 404s] → The checklist orders it: generate → commit → `task deploy:data:production` → import. The asset generator also prints a reminder.
- [Old images pile up in `data/images/syndication/` when diagrams change] → Acceptable (small files). A `--prune` flag can delete hashes no post uses.
- [Tables turned into lists lose some readability] → The list keeps every value and the link leads to the real table. Tables can be re-rendered as images later if wanted.
- [The two renderers drift: a post looks right on the site but breaks in the feed] → The unsupported-content check and per-post tests run in CI on every PR.

## Migration Plan

1. **Phase 1:** pipeline (D1–D4), feed route, preview route, unsupported-content check, tests. Until phase 2, Mermaid fences and math stay as `<pre><code>` with the source. They're valid, just not pretty, and affect about 3 posts.
2. **Trial import:** import `/api/substack.xml` into a throwaway Substack publication and review the tricky posts (tables, details, images).
3. **Phase 2:** math PNGs, then Mermaid PNGs (D5), plus flake devShell changes. Generate, commit, deploy data, and import into the throwaway publication again.
4. **Real import**, then add the new-post checklist to `frontend/AGENTS.md`.
5. **Rollback:** the feed and preview routes are additive. Removing them and their prerender entry brings the site back to its current state. Imported Substack posts can be deleted in Substack.

## Open Questions

- Does importing into Substack again skip posts already imported (by `guid`/link), or create duplicates? This only affects the manual checklist for new posts (import again vs. paste from the preview), not the design.
- Does Substack re-host imported images or hotlink them? Either works with the bucket as-is. Re-hosting would mean pruning old images can't break already-imported posts.
