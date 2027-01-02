# Spec Delta

## Purpose

Publishes every blog post, with its full Substack-ready HTML, as an RSS feed Substack can import, plus a per-post preview page for checking and copying that same HTML.

## ADDED Requirements

### Requirement: Substack feed endpoint
The site SHALL serve a prerendered RSS 2.0 document at `/api/substack.xml` with an `application/xml` (or `application/rss+xml`) content type, declaring the `content` namespace (`http://purl.org/rss/1.0/modules/content/`).

#### Scenario: Feed is generated at build time
- **WHEN** the production build runs
- **THEN** the build output contains `api/substack.xml`
- **AND** the document parses as XML with root `<rss version="2.0">` declaring `xmlns:content="http://purl.org/rss/1.0/modules/content/"`

### Requirement: Feed includes every post
Unless `SUBSTACK_FEED=minimal` is set at build time, the feed SHALL contain exactly one `<item>` for every markdown post in `frontend/posts/`, sorted by published date, newest first, with no item-count limit. `SUBSTACK_FEED` SHALL accept `full` (the same as unset) and `minimal`; any other value SHALL fail the build.

#### Scenario: All posts present
- **WHEN** `frontend/posts/` contains N markdown posts
- **THEN** the feed contains N `<item>` elements, the first being the most recently published post

#### Scenario: Minimal test feed
- **WHEN** the site is built with `SUBSTACK_FEED=minimal`
- **THEN** the feed contains only the six posts in `MINIMAL_FEED_SLUGS`, newest first: together they include a table, block math, a Mermaid flowchart and a Mermaid line chart (`xychart-beta`), a `<details>` section, and one post with none of these
- **AND** every post is still rendered, so a missing image still fails the build

#### Scenario: Invalid value
- **WHEN** the site is built with `SUBSTACK_FEED` set to anything other than `full` or `minimal`
- **THEN** the build fails with a message naming the allowed values

### Requirement: Item metadata
Each item SHALL include `<title>` (the displayed post title, including the series prefix when present), `<link>` and `<guid isPermaLink="true">` set to the canonical post URL `<site URL>/posts/<slug>`, `<description>` from the post's description, and `<pubDate>` in RFC 822 format from the post's published date.

#### Scenario: Item fields match the post
- **WHEN** a post has slug `after-hours-deployment-symptom`, published `2024-02-12`, and no series
- **THEN** its item has `<link>` and `<guid>` equal to `https://joseph.flinnlab.com/posts/after-hours-deployment-symptom`
- **AND** `<pubDate>` represents 12 Feb 2024

#### Scenario: Series prefix in title
- **WHEN** a post's front matter has a non-empty `series`
- **THEN** the item `<title>` is `[<series>] <title>`, matching the title shown on the site

### Requirement: Full content in content:encoded
Each item SHALL include a `<content:encoded>` element whose CDATA content is the post's syndicated HTML as defined by the `syndicated-post-rendering` capability.

#### Scenario: Content is wrapped safely
- **WHEN** a post's syndicated HTML contains the sequence `]]>`
- **THEN** the feed still parses as valid XML and the decoded `content:encoded` text equals the syndicated HTML exactly

#### Scenario: Metadata is escaped
- **WHEN** a post title or description contains `&`, `<`, `>`, `'` or `"`
- **THEN** those characters are XML-escaped and the feed parses as valid XML

### Requirement: Existing feed unchanged
Adding the Substack feed SHALL NOT change the output of `/api/rss.xml`.

#### Scenario: Legacy feed stable
- **WHEN** the site is built before and after this change
- **THEN** `/api/rss.xml` has the same items and fields (apart from date-dependent values such as the copyright year)

### Requirement: Substack preview page
In staging and local builds (any `APP_ENV` other than `production`), the site SHALL serve a prerendered page at `/substack/<slug>` for every post. The page displays that post's syndicated HTML, exactly as it appears in the feed, rendered as HTML for copying into Substack's editor. A production build SHALL NOT include the preview pages.

#### Scenario: Preview matches feed
- **WHEN** a user opens `/substack/<slug>` for an existing post
- **THEN** the rendered article body comes from HTML identical to that post's `<content:encoded>` content in `/api/substack.xml`

#### Scenario: Not in production
- **WHEN** the site is built with `APP_ENV=production` and a user requests `/substack/<slug>`, for any slug
- **THEN** the build contains no `substack/` pages and the site shows the standard 404 error page
- **AND** `/api/substack.xml` is still served

#### Scenario: Unknown slug
- **WHEN** a user requests `/substack/<slug>` for a slug with no post
- **THEN** the site responds with the standard 404 error page

### Requirement: Preview page is not promoted
The preview pages SHALL NOT appear in the site's navigation, and SHALL tell search engines not to index them.

#### Scenario: Preview not indexed
- **WHEN** a preview page is rendered
- **THEN** its head contains `<meta name="robots" content="noindex">`
- **AND** no site navigation link points to `/substack/`
