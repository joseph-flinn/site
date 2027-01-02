/**
 * Pure RSS 2.0 builder for the Substack import feed (`/api/substack.xml`).
 *
 * No `$lib`, `$app`, `$env` or vite imports, so plain Node tests can use it.
 */

/** @type {Record<string, string>} */
const XML_ESCAPES = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
  "'": '&apos;',
  '"': '&quot;'
};

/** @param {string | undefined} unsafe */
export const escapeXml = (unsafe) => String(unsafe ?? '').replace(/[<>&'"]/g, (c) => XML_ESCAPES[c]);

/**
 * Wrap text in CDATA, splitting every `]]>` so the section can't end early.
 * @param {string} text
 */
export const cdata = (text) => `<![CDATA[${String(text).replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;

/**
 * @param {{
 *   siteOrigin: string,
 *   year?: number,
 *   posts: Array<{ slug: string, title: string, description?: string, published: string, html: string }>
 * }} options posts are emitted in the order given (newest first is the caller's job)
 * @returns {string}
 */
export function buildSubstackFeed({ siteOrigin, year = new Date().getFullYear(), posts }) {
  const items = posts
    .map((post) => {
      const url = `${siteOrigin}/posts/${post.slug}`;
      return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <description>${escapeXml(post.description)}</description>
      <pubDate>${new Date(post.published).toUTCString()}</pubDate>
      <content:encoded>${cdata(post.html)}</content:encoded>
    </item>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Joseph Flinn</title>
    <link>${escapeXml(siteOrigin)}</link>
    <description>Joseph Flinn's blog about optimizing technology organizations</description>
    <copyright>Copyright ${year} Joseph Flinn</copyright>${items}
  </channel>
</rss>
`;
}
