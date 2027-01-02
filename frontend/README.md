# site - frontend

## Project Overview
This is a single page SveltKit website. It's purpose is to support my personal leadership brand and
be a way for people to get to know who I am.

A static single-page SvelteKit website for personal website, featuring four main pages: Home,
Blog, Drip and About. The site is set up with GitHub Actions CI/CD automation and hosted on
Cloudflare Pages.

## Writing

### Mirroring a new post to Substack
1. Write the post, following the rules above.
2. If it has tables, `$$` math or Mermaid diagrams: `npm run syndication:assets`, then commit the new PNGs in `../data/images/syndication/`. The build fails, naming the file, if one is missing.
3. Publish the images: `task deploy:data:production`. Do this before importing, or Substack gets broken images.
4. `npm run build && npm run test:syndication`, then merge; the deploy publishes `/api/substack.xml`.
5. Check `/substack/<slug>` on staging (or locally: `APP_ENV=staging npm run build && npm run preview`) by eye: images load, link-outs land on the right heading. Production has no preview pages.
6. Get it into Substack: paste from the staging preview page's "Copy HTML", or import the feed again. Choose whether to email subscribers when publishing there.

---

## Technical Stack
- **Framework**: SvelteKit (static site generation)
- **Hosting**: Cloudflare Pages
- **CI/CD**: GitHub Actions (or Cloudflare's built-in CI/CD)
- **Styling**: TailwindCSS (recommended for rapid development)

## Configuration

There are two configuration files used: `.env` and `.env.production`. Vite automatically uses `.env` when running `vite
dev` and uses `.env.production` when running `vite build`.

### Environment Variables

| Name | Supported Values | Description |
| ---- | ---------------- | ----------- |
| `PUBLIC_DATASOURCE_TYPE` | `network_static`, `network_dynamic` | The datasource type
teslls the `$lib/helper.js:getPosts()` where to load posts from. It is helpful to load posts from the local machine
while writing the article to make sure the formatting is as intended |
| `PUBLIC_DATASOURCE` | `$string` | Where to load the data from with the given type. For `network_*`, an URL is
expected. for `local`, the post.json filepath is hard coded because of a constraint with the JS `import()` function |
| `PUBLIC_LOGGING_ENABLED` | `true`, `false` | Enables verbose console logging throughout the app. Anything other than
`true` will evaluate to `false`|


## Development
### Code style
- Use ES modules (import/export) syntax, not CommonJS (require)
- Destructure imports when possible (eg. import { foo } from 'bar')


## Substack mirror

Posts are mirrored to Substack from a separate feed. `/api/rss.xml` is unchanged.

| URL | What it is |
| --- | ---------- |
| `/api/substack.xml` | RSS 2.0 feed with every post's full HTML in `<content:encoded>`, for Substack's importer. Set `SUBSTACK_FEED=minimal` at build time for a 6-post test feed (see below) |
| `/substack/<slug>` | Preview of exactly that post's feed HTML, with a "Copy HTML" button for pasting into Substack's editor. Not in the nav, marked `noindex`. **Staging and local builds only:** an `APP_ENV=production` build writes none, and the URL shows the site's 404 page |

The feed HTML is built by its own pipeline in `src/lib/syndication/`, not by mdsvex. It:
- always uses production URLs for images and links, whatever `APP_ENV` is;
- removes classes, styles and scripts;
- turns block math, Mermaid diagrams and tables into PNG images, each table followed by a link to its section on the blog;
- shows inline math as bold LaTeX source;
- replaces `<details>` sections with their summary and a link to the section on the blog;
- ends each post with "Originally published at …".

A post with an unsupported component or tag, or a missing image, fails the build.

### Test feed (`SUBSTACK_FEED`)

```bash
SUBSTACK_FEED=minimal APP_ENV=production npm run build   # 6 posts
SUBSTACK_FEED=full    APP_ENV=production npm run build   # every post (same as unset)
```

`minimal` is for trial imports into a throwaway Substack publication. Its posts are listed in `MINIMAL_FEED_SLUGS` in `src/lib/syndication/feed-selection.js`: one each with tables, block math, a Mermaid line chart (plus an equation), a Mermaid flowchart and `<details>`, and one ordinary post. Any other value fails the build. Only the feed changes: every post is still rendered and checked, and the preview pages still cover every post. Don't deploy a `minimal` build to production unless you mean to: the live feed would shrink to 6 posts. `npm run test:syndication` tells the two modes apart from the built feed's items.

### Generated images

```bash
npm run syndication:assets   # render missing PNGs into ../data/images/syndication/
```

- Images are named by a hash of their source, so existing ones are never re-rendered.
- Tables and Mermaid need a Chromium or Chrome on the machine: `PUPPETEER_EXECUTABLE_PATH`, or `chromium`/`google-chrome` on `PATH`. Math needs no browser.
- `npm ci` never downloads a browser (`.puppeteerrc.cjs`).
- Commit the new PNGs, then publish them with `task deploy:data:production` before importing into Substack.

```bash
npm run test:syndication     # pipeline tests; run after `APP_ENV=staging npm run build` for the feed/preview checks too
                             # (after a production build the preview check is skipped: there are no preview pages)
```

## Deployment
Every push to `main` will auto deploy 
