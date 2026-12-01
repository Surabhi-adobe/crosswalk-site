/* eslint-disable */
/* global WebImporter */

/**
 * Parser for stat-spotlight. Source: https://www.jackson.com/ (.stat-spotlight)
 * Model: container block `stat-spotlight` (text, primaryLink, primaryLinkText,
 * secondaryLink, secondaryLinkText) with `stat-spotlight-item` children (value, label).
 * Block rows (1 cell each): text | primaryLink | secondaryLink.
 * Item rows (2 cells): value | label. Headers and descriptions pair by document order.
 * Color <span> wrappers are unwrapped; their text and <sup> footnotes are kept.
 */

function hint(frag, name, document) {
  frag.appendChild(document.createComment(` field:${name} `));
}

function cleanText(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function unwrapSpans(root) {
  Array.from(root.querySelectorAll('span')).reverse().forEach((span) => {
    span.replaceWith(...Array.from(span.childNodes));
  });
  // drop empty <sup> left behind by unwrapping
  Array.from(root.querySelectorAll('sup')).forEach((sup) => {
    if (!cleanText(sup.textContent)) sup.remove();
  });
  return root;
}

function richParagraph(p, document) {
  const out = document.createElement('p');
  out.innerHTML = unwrapSpans(p.cloneNode(true)).innerHTML.replace(/\s+/g, ' ').trim();
  return out;
}

function linkCell(anchor, name, document) {
  const frag = document.createDocumentFragment();
  if (anchor && anchor.getAttribute('href')) {
    hint(frag, name, document);
    const a = document.createElement('a');
    a.setAttribute('href', anchor.getAttribute('href'));
    a.textContent = cleanText(anchor.textContent);
    frag.appendChild(a);
  }
  return frag;
}

export default function parse(element, { document }) {
  const cells = [];
  const content = element.querySelector('.stat-spotlight-content') || element;

  // Row 1: text (h2 + description paragraphs)
  const textFrag = document.createDocumentFragment();
  const heading = content.querySelector('h1, h2, h3');
  const paragraphs = Array.from(content.querySelectorAll('.description p')).filter((p) => cleanText(p.textContent));
  if ((heading && cleanText(heading.textContent)) || paragraphs.length) {
    hint(textFrag, 'text', document);
    if (heading && cleanText(heading.textContent)) {
      const h = document.createElement(heading.tagName.toLowerCase());
      h.textContent = cleanText(heading.textContent);
      textFrag.appendChild(h);
    }
    paragraphs.forEach((p) => textFrag.appendChild(richParagraph(p, document)));
  }
  cells.push([textFrag]);

  // Rows 2-3: primary and secondary links
  const actions = content.querySelector('.action') || content;
  const primary = actions.querySelector('a.primary-cta-button[href]');
  const secondary = actions.querySelector('a.secondary-cta-button[href]');
  const others = Array.from(actions.querySelectorAll('a[href]')).filter((a) => a !== primary && a !== secondary);
  const primaryLink = primary || others.shift() || null;
  const secondaryLink = secondary || others.shift() || null;
  cells.push([linkCell(primaryLink, 'primaryLink', document)]);
  cells.push([linkCell(secondaryLink, 'secondaryLink', document)]);

  // Item rows: one per stat (value | label)
  const statsRoot = element.querySelector('.stats-container') || element;
  const headers = Array.from(statsRoot.querySelectorAll('.stat-header'));
  const descriptions = Array.from(statsRoot.querySelectorAll('.stat-description'));
  const count = Math.max(headers.length, descriptions.length);
  for (let i = 0; i < count; i += 1) {
    const valueFrag = document.createDocumentFragment();
    const header = headers[i];
    const valueText = header ? cleanText((header.querySelector('h1, h2, h3, h4, h5, h6') || header).textContent) : '';
    if (valueText) {
      hint(valueFrag, 'value', document);
      valueFrag.appendChild(document.createTextNode(valueText));
    }

    const labelFrag = document.createDocumentFragment();
    const description = descriptions[i];
    if (description && cleanText(description.textContent)) {
      hint(labelFrag, 'label', document);
      const ps = Array.from(description.querySelectorAll('p')).filter((p) => cleanText(p.textContent));
      if (ps.length) {
        ps.forEach((p) => labelFrag.appendChild(richParagraph(p, document)));
      } else {
        const p = document.createElement('p');
        p.innerHTML = description.innerHTML;
        labelFrag.appendChild(richParagraph(p, document));
      }
    }

    cells.push([valueFrag, labelFrag]);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'stat-spotlight', cells });
  element.replaceWith(block);
}
