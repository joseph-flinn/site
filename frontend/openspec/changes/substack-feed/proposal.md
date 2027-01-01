# Proposal

## Why

I want to mirror the posts in `frontend/posts/` into Substack, and Substack's importer needs an RSS feed with the full post HTML in `<content:encoded>`. The existing `/api/rss.xml` only has a `<description>`. The posts also use features that break outside the site: Svelte components, KaTeX math, Mermaid diagrams drawn in the browser, root-relative image and link URLs, and Tailwind classes. So the mirror needs its own HTML built for Substack.

## What Changes

- Add a new prerendered `/api/substack.xml` RSS 2.0 feed. It declares the `content` namespace and puts each post's full HTML in `<content:encoded>` (CDATA). `/api/rss.xml` stays as it is.
- Add a separate markdown → HTML pipeline (remark/rehype) that reads the same `.md` files as mdsvex and produces plain HTML Substack can use:
  - Front matter, `<script>` blocks and Tailwind classes are removed.
  - Root-relative image URLs become absolute using the **production** image host. Root-relative links to `/posts/...` become absolute using the site URL.
  - Tables, and `<details>`/`<summary>`, get a fallback Substack can display.
  - Each post ends with an "Originally published at …" footer that links to the canonical post.
- Render Mermaid diagrams (`<Mermaid>` component) and LaTeX math (inline and block) to PNG images automatically. Images are named by content hash and hosted on the existing `blog-images` bucket, so the feed points at them with `<img>`.
- Add a `/substack/[slug]` preview page that shows exactly the HTML that goes into the feed. It is for checking posts by eye and for copying and pasting into Substack's editor.
- Add a build-time check that fails the build when a post contains a component or tag the pipeline can't convert, or a diagram or equation whose PNG hasn't been generated.
- Add a checklist to `frontend/AGENTS.md` for mirroring new posts.
- Delivered in phases: the basic feed (absolute URLs, scripts removed, no math or diagrams) works on its own and covers about 95 of the 100 posts before any PNG work is done.

## Capabilities

### New Capabilities
- `substack-feed`: Delivers the Substack feed. Covers the `/api/substack.xml` endpoint (channel and item fields, `content:encoded`, ordering, escaping) and the `/substack/[slug]` preview page, which serves the same per-post HTML.
- `syndicated-post-rendering`: Turns a markdown post into self-contained, portable HTML. Covers URL rewriting, removing scripts and Svelte components, fallbacks for tables and `<details>`, the canonical footer, Mermaid and math rendered to hosted PNGs, and the check that fails the build on unsupported content.

### Modified Capabilities
- None. No specs exist yet under `openspec/specs/`, and `/api/rss.xml` keeps working the same way.

## Impact

- **New code (frontend):** a feed route `src/routes/api/substack.xml/+server.js`, a preview route `src/routes/substack/[slug]/`, the pipeline and plugins under `src/lib/syndication/`, an asset-rendering script under `tools/` or `frontend/scripts/`, and a prerender entry in `svelte.config.js`.
- **New dev dependencies:** `unified`, `remark-parse`, `remark-gfm`, `remark-rehype`, `rehype-stringify`, `gray-matter` (or similar), and a MathJax SVG renderer with `@resvg/resvg-js` for math. `remark-math` is already a dependency. `@mermaid-js/mermaid-cli` needs headless Chromium. It only runs where PNGs are rendered, not in every build (see design.md).
- **Data:** generated PNGs are committed under `data/images/` and published by the existing `task deploy:data:production` (rclone to R2).
- **Build:** the new check can fail CI (`ci.yml` → `task build:frontend:production`) when a post needs PNGs that haven't been generated.
- **Process:** Substack import is a manual, one-time action, not a live sync. New posts reach Substack by running the import again or by pasting from the preview page.
- **Not changing:** `/api/rss.xml`, how posts render on the site, and the mdsvex config.
