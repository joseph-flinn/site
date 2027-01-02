// @ts-nocheck -- Node script; MathJax's deep imports have no usable types here.
import { mathjax } from '@mathjax/src/js/mathjax.js';
import { TeX } from '@mathjax/src/js/input/tex.js';
import { SVG } from '@mathjax/src/js/output/svg.js';
import { liteAdaptor } from '@mathjax/src/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from '@mathjax/src/js/handlers/html.js';
import '@mathjax/src/js/input/tex/base/BaseConfiguration.js';
import '@mathjax/src/js/input/tex/ams/AmsConfiguration.js';
// Lets the default font (mathjax-newcm) load its extra glyph ranges on demand.
import '@mathjax/src/js/util/asyncLoad/esm.js';
import { Resvg } from '@resvg/resvg-js';

import { ASSET_KINDS } from '../../src/lib/syndication/assets.js';

// CSS pixels per ex: MathJax's default (16px font, ex = em / 2). The PNG is
// rendered at ASSET_KINDS.math.scale device pixels per CSS pixel.
const EX_PX = 8;
// White margin around the expression, in CSS pixels.
const PADDING_PX = 4;

let document;
let adaptor;

function getDocument() {
  if (!document) {
    adaptor = liteAdaptor();
    RegisterHTMLHandler(adaptor);
    document = mathjax.document('', {
      // No equation numbers (tags: 'none'), as on the blog (KaTeX).
      InputJax: new TeX({ packages: ['base', 'ams'], tags: 'none' }),
      OutputJax: new SVG({ fontCache: 'none' })
    });
  }
  return document;
}

/**
 * Standalone SVG for display-mode LaTeX, sized in px, padded, black on
 * transparent.
 * @param {string} latex
 */
export async function mathToSvg(latex) {
  const doc = getDocument();
  const container = await mathjax.handleRetriesFor(() => doc.convert(latex, { display: true }));
  const svgNode = adaptor.firstChild(container);
  const svg = adaptor.outerHTML(svgNode);
  if (svg.includes('data-mjx-error') || svg.includes('data-mml-node="merror"')) {
    const title = svg.match(/data-mjx-error="([^"]*)"/)?.[1] ?? 'TeX error';
    throw new Error(`MathJax could not render ${JSON.stringify(latex)}: ${title}`);
  }

  const widthEx = Number(svg.match(/\bwidth="([\d.]+)ex"/)?.[1]);
  const heightEx = Number(svg.match(/\bheight="([\d.]+)ex"/)?.[1]);
  const viewBox = svg.match(/\bviewBox="([^"]+)"/)?.[1].split(/\s+/).map(Number);
  if (!widthEx || !heightEx || viewBox?.length !== 4) {
    throw new Error(`Unexpected MathJax SVG for ${JSON.stringify(latex)}`);
  }

  const [x, y, w, h] = viewBox;
  const width = widthEx * EX_PX + 2 * PADDING_PX;
  const height = heightEx * EX_PX + 2 * PADDING_PX;
  const pad = (PADDING_PX * w) / (widthEx * EX_PX); // padding in viewBox units
  const newViewBox = [x - pad, y - pad, w + 2 * pad, h + 2 * pad].join(' ');

  return svg
    .replace(/\bwidth="[\d.]+ex"/, `width="${width}"`)
    .replace(/\bheight="[\d.]+ex"/, `height="${height}"`)
    .replace(/\bviewBox="[^"]+"/, `viewBox="${newViewBox}"`)
    .replace(/\s*style="[^"]*"/, '')
    .replaceAll('currentColor', '#000');
}

/**
 * PNG of display-mode LaTeX on white, at ASSET_KINDS.math.scale.
 * @param {string} latex
 * @returns {Promise<Buffer>}
 */
export async function renderMath(latex) {
  const svg = await mathToSvg(latex);
  const resvg = new Resvg(svg, {
    background: '#ffffff',
    fitTo: { mode: 'zoom', value: ASSET_KINDS.math.scale }
  });
  return resvg.render().asPng();
}
