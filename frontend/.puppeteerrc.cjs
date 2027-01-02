/**
 * Puppeteer config (read by puppeteer's install step and at launch).
 *
 * Never download a bundled Chrome on `npm install` / `npm ci`: CI doesn't need
 * a browser, and on NixOS the downloaded binary doesn't run anyway. This also
 * covers the full `puppeteer` package that @mermaid-js/mermaid-cli depends on.
 * The Substack asset script (`npm run syndication:assets`) uses the Chromium or
 * Chrome already installed (see scripts/syndication/find-chromium.js).
 *
 * @type {import("puppeteer").Configuration}
 */
module.exports = {
  skipDownload: true,
};
