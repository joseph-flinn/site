## 2026-03-16 - Added /series Page

Created new `/series` page that groups blog posts by their series from frontmatter.

### Files Created:
- `/app/src/lib/series.js` - Groups posts by series, sorts chronologically
- `/app/src/routes/series/+page.js` - Series listing loader
- `/app/src/routes/series/+page.svelte` - Series listing with clickable series links
- `/app/src/routes/series/[series]/+page.js` - Individual series detail loader
- `/app/src/routes/series/[series]/+page.svelte` - Posts in a series

### Features:
- `/series` shows all series with post counts (clickable links)
- `/series/[slug]` shows all posts in a specific series
- Posts sorted chronologically (newest first) within each series
- Responsive design (800px breakpoint)
- URL-friendly slugs from series names (e.g., `/series/engineering-portfolio-management`)
- Data handling matches `/posts` page pattern
- Build: ✅ Succeeded
