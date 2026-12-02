/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-content. Source: https://www.jackson.com/ (.hero-space.v3)
 * Model: container block `tabs-content` (image, imageAlt) with `tabs-content-item`
 * children (label, title, description, link, linkText).
 *
 * Block row (1 cell): shared background image (alt -> imageAlt).
 * Item rows (4 cells): label | title | description | link (text -> linkText).
 * Only the `.wide` copy of each panel is used; `.narrow` is a mobile duplicate.
 */

function hint(frag, name, document) {
  frag.appendChild(document.createComment(` field:${name} `));
}

function cleanText(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const cells = [];

  // Block-level row: shared background image
  const imageFrag = document.createDocumentFragment();
  const bgImg = element.querySelector('.background img');
  if (bgImg) {
    hint(imageFrag, 'image', document);
    bgImg.setAttribute('alt', cleanText(bgImg.getAttribute('alt')));
    imageFrag.appendChild(bgImg);
  }
  cells.push([imageFrag]);

  // Tabs and panels
  let tabs = Array.from(element.querySelectorAll('li[role="tab"]'));
  if (!tabs.length) tabs = Array.from(element.querySelectorAll('.tab-container li'));
  const panels = Array.from(element.querySelectorAll('.tab-content'));

  const findPanel = (tab, index) => {
    const key = tab.getAttribute('aria-controls') || tab.getAttribute('id');
    if (key) {
      const match = panels.find((p) => p.getAttribute('id') === key);
      if (match) return match;
    }
    return panels[index] || null;
  };

  const count = Math.max(tabs.length, panels.length);
  for (let i = 0; i < count; i += 1) {
    const tab = tabs[i] || null;
    const panel = tab ? findPanel(tab, i) : panels[i];
    const wide = panel ? (panel.querySelector('.wide') || panel) : null;

    // label (richtext, keeps <sup> marks)
    const labelFrag = document.createDocumentFragment();
    if (tab && cleanText(tab.textContent)) {
      hint(labelFrag, 'label', document);
      const p = document.createElement('p');
      p.innerHTML = tab.innerHTML.trim();
      labelFrag.appendChild(p);
    }

    // title (plain text)
    const titleFrag = document.createDocumentFragment();
    const headline = wide ? wide.querySelector('h1.headline, .headline') : null;
    const titleText = headline ? cleanText(headline.textContent) : '';
    if (titleText) {
      hint(titleFrag, 'title', document);
      titleFrag.appendChild(document.createTextNode(titleText));
    }

    // description (richtext)
    const descFrag = document.createDocumentFragment();
    const desc = wide ? wide.querySelector('.description') : null;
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
    const cta = wide ? wide.querySelector('a.cta-arrow-button, a[href]') : null;
    if (cta && cta.getAttribute('href')) {
      hint(linkFrag, 'link', document);
      const a = document.createElement('a');
      a.setAttribute('href', cta.getAttribute('href'));
      a.textContent = cleanText(cta.textContent);
      linkFrag.appendChild(a);
    }

    cells.push([labelFrag, titleFrag, descFrag, linkFrag]);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'tabs-content', cells });
  element.replaceWith(block);
}
