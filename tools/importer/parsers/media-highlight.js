/* eslint-disable */
/* global WebImporter */

/**
 * Parser for media-highlight. Source: https://www.jackson.com/ (.comparison-highlight-layout)
 * Model: simple block `media-highlight` (text, link, linkText, image, imageAlt, classes).
 * Rows (1 cell each): text | link | image. No class (image right default).
 */

function hint(frag, name, document) {
  frag.appendChild(document.createComment(` field:${name} `));
}

function cleanText(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const cells = [];
  const main = element.querySelector('.main-content') || element;

  // Row 1: text (h2 + description paragraph + list)
  const textFrag = document.createDocumentFragment();
  const heading = main.querySelector('.title h1, .title h2, .title h3, h2');
  const desc = main.querySelector('.description');
  const descNodes = desc
    ? Array.from(desc.children).filter((c) => cleanText(c.textContent))
    : [];
  if ((heading && cleanText(heading.textContent)) || descNodes.length) {
    hint(textFrag, 'text', document);
    if (heading && cleanText(heading.textContent)) {
      const h = document.createElement(heading.tagName.toLowerCase());
      h.textContent = cleanText(heading.textContent);
      textFrag.appendChild(h);
    }
    descNodes.forEach((n) => textFrag.appendChild(n));
  }
  cells.push([textFrag]);

  // Row 2: link + linkText
  const linkFrag = document.createDocumentFragment();
  const cta = main.querySelector('a.cta-arrow-button[href]') || main.querySelector('.small-links a[href]');
  if (cta) {
    hint(linkFrag, 'link', document);
    const a = document.createElement('a');
    a.setAttribute('href', cta.getAttribute('href'));
    a.textContent = cleanText(cta.textContent);
    linkFrag.appendChild(a);
  }
  cells.push([linkFrag]);

  // Row 3: image + imageAlt
  const imageFrag = document.createDocumentFragment();
  const img = element.querySelector('.secondary-content img');
  if (img) {
    hint(imageFrag, 'image', document);
    img.setAttribute('alt', cleanText(img.getAttribute('alt')));
    imageFrag.appendChild(img);
  }
  cells.push([imageFrag]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'media-highlight', cells });
  element.replaceWith(block);
}
