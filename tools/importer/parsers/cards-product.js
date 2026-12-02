/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-product. Source: https://www.jackson.com/
 * Instances: .cta-icon-card-wrapper -> option "icon", .promo-card-wrapper -> option "promo"
 * (block `classes` multiselect, expressed as the block-name variant).
 * Model: container block `cards-product` with `cards-product-item` children
 * (image, imageAlt, title, description, link, linkText).
 * Item rows (4 cells): image | title | description | link.
 * The section h3 is default content and is not part of the block.
 */

function hint(frag, name, document) {
  frag.appendChild(document.createComment(` field:${name} `));
}

function cleanText(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const isPromo = element.classList.contains('promo-card-wrapper') || !!element.querySelector('.promo-card');
  const option = isPromo ? 'promo' : 'icon';
  const cardSelector = isPromo ? '.promo-card' : '.cta-icon-card';

  const cells = [];
  const cards = Array.from(element.querySelectorAll(cardSelector));

  cards.forEach((card) => {
    // image + imageAlt
    const imageFrag = document.createDocumentFragment();
    const img = card.querySelector('.icon-image img, .promo-image img') || card.querySelector('img');
    if (img) {
      hint(imageFrag, 'image', document);
      img.setAttribute('alt', cleanText(img.getAttribute('alt')));
      imageFrag.appendChild(img);
    }

    // title (plain text)
    const titleFrag = document.createDocumentFragment();
    const titleEl = card.querySelector('.card-content .title') || card.querySelector('.title');
    const titleText = titleEl ? cleanText(titleEl.textContent) : '';
    if (titleText) {
      hint(titleFrag, 'title', document);
      titleFrag.appendChild(document.createTextNode(titleText));
    }

    // description (richtext)
    const descFrag = document.createDocumentFragment();
    const desc = card.querySelector('.card-content .description') || card.querySelector('.description');
    if (desc && cleanText(desc.textContent)) {
      hint(descFrag, 'description', document);
      const blocks = Array.from(desc.children).filter((c) => cleanText(c.textContent));
      if (blocks.length) {
        blocks.forEach((c) => descFrag.appendChild(c));
      } else {
        const p = document.createElement('p');
        p.innerHTML = desc.innerHTML.trim();
        descFrag.appendChild(p);
      }
    }

    // link + linkText
    const linkFrag = document.createDocumentFragment();
    const cta = card.querySelector('a.cta-arrow-button[href], a.primary-cta-button[href]') || card.querySelector('a[href]');
    if (cta) {
      hint(linkFrag, 'link', document);
      const a = document.createElement('a');
      a.setAttribute('href', cta.getAttribute('href'));
      a.textContent = cleanText(cta.textContent);
      linkFrag.appendChild(a);
    }

    cells.push([imageFrag, titleFrag, descFrag, linkFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: `cards-product (${option})`, cells });
  element.replaceWith(block);
}
