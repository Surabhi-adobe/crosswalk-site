/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-banner. Source: https://www.jackson.com/ (.hero-banner)
 * Model: simple block `hero-banner` (image, imageAlt, text, link, linkText, classes).
 * Rows (1 cell each): image | text | link. No class (Left default).
 *
 * The background image lives OUTSIDE .spotlight: it is the <img> that is a
 * direct child of the closest ancestor `.contents` (class bg-image-*). When
 * that <img> is missing, the url() of the ancestor's background-image is used.
 */

function hint(frag, name, document) {
  frag.appendChild(document.createComment(` field:${name} `));
}

function cleanText(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function bgUrl(el, document) {
  const fromStyle = (value) => {
    const m = /url\((['"]?)(.*?)\1\)/.exec(value || '');
    return m && m[2] ? m[2] : null;
  };
  let url = fromStyle(el.style && el.style.backgroundImage);
  if (!url) {
    try {
      const view = document.defaultView || (typeof window !== 'undefined' ? window : null);
      if (view && view.getComputedStyle) url = fromStyle(view.getComputedStyle(el).backgroundImage);
    } catch (e) {
      // computed style unavailable
    }
  }
  return url;
}

function findBackgroundImage(element, document) {
  let ancestor = element.closest('.contents');
  if (!ancestor) {
    ancestor = element.parentElement;
    while (ancestor && !Array.from(ancestor.classList).some((c) => c.startsWith('bg-image-'))) {
      ancestor = ancestor.parentElement;
    }
  }
  if (!ancestor) return null;

  const img = Array.from(ancestor.children).find((c) => c.tagName === 'IMG');
  if (img) return img;

  const url = bgUrl(ancestor, document);
  if (!url) return null;
  // The image now lives in the block: clear the CSS background so the importer's
  // background-image rule doesn't add a second copy of it to the section.
  ancestor.style.backgroundImage = 'none';
  const created = document.createElement('img');
  created.setAttribute('src', url);
  created.setAttribute('alt', '');
  return created;
}

export default function parse(element, { document }) {
  const cells = [];

  // Row 1: image
  const imageFrag = document.createDocumentFragment();
  const img = findBackgroundImage(element, document);
  if (img) {
    hint(imageFrag, 'image', document);
    img.setAttribute('alt', cleanText(img.getAttribute('alt')));
    imageFrag.appendChild(img); // moves the source <img> so it is not left behind in the section
  }
  cells.push([imageFrag]);

  // Row 2: text (h2 + paragraphs)
  const textFrag = document.createDocumentFragment();
  const header = element.querySelector('.header') || element;
  const heading = header.querySelector('h1, h2, h3, h4, h5, h6');
  const paragraphs = Array.from(header.querySelectorAll('p')).filter((p) => cleanText(p.textContent));
  if ((heading && cleanText(heading.textContent)) || paragraphs.length) {
    hint(textFrag, 'text', document);
    if (heading && cleanText(heading.textContent)) {
      const h = document.createElement(heading.tagName.toLowerCase());
      h.textContent = cleanText(heading.textContent);
      textFrag.appendChild(h);
    }
    paragraphs.forEach((p) => textFrag.appendChild(p));
  }
  cells.push([textFrag]);

  // Row 3: link + linkText
  const linkFrag = document.createDocumentFragment();
  const cta = element.querySelector('.action a[href]') || element.querySelector('a.primary-cta-button[href]');
  if (cta) {
    hint(linkFrag, 'link', document);
    const a = document.createElement('a');
    a.setAttribute('href', cta.getAttribute('href'));
    a.textContent = cleanText(cta.textContent);
    linkFrag.appendChild(a);
  }
  cells.push([linkFrag]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-banner', cells });
  element.replaceWith(block);
}
