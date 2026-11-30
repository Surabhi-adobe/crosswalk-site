import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const isEmpty = (el) => !el || (!el.textContent.trim() && !el.querySelector('picture, img'));

const isLinkOnly = (cell) => {
  const link = cell?.querySelector('a');
  return !!link && cell.textContent.trim() === link.textContent.trim();
};

/**
 * Replaces same-origin, non-SVG images (e.g. pasted into the description)
 * with optimized pictures. External and SVG images keep the authored picture.
 * @param {Element} root container to search
 */
function optimizeImages(root) {
  root.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

/**
 * Turns the title cell into a heading (keeps an authored heading as-is).
 * @param {Element} cell title cell
 * @returns {Element} heading element
 */
function buildTitle(cell) {
  const existing = cell.querySelector('h1, h2, h3, h4, h5, h6');
  if (existing) {
    existing.classList.add('product-line-card-title');
    return existing;
  }
  const heading = document.createElement('h3');
  moveInstrumentation(cell, heading);
  heading.className = 'product-line-card-title';
  const source = cell.querySelector('p') || cell;
  heading.append(...source.childNodes);
  return heading;
}

/**
 * Accessible name for a whole-card link: the authored Link Title, else the
 * Link Text (ignored when it is only the URL, which xwalk renders when empty).
 * @param {HTMLAnchorElement} a authored link
 * @returns {string} name or empty string
 */
function linkName(a) {
  const title = (a.getAttribute('title') || '').trim();
  if (title) return title;
  const text = a.textContent.trim();
  if (!text || text === a.getAttribute('href') || text === a.href || /^(https?:)?\/\//i.test(text)) return '';
  return text;
}

/**
 * Compact variant: turns the item content into one card-wide link.
 * Other-site and PDF links open in a new tab.
 * @param {Element} li card item
 * @param {Element} content title + description wrapper
 * @param {Element} ctaCell authored link cell (optional)
 */
function buildCardLink(li, content, ctaCell) {
  const authored = ctaCell?.querySelector('a[href]');
  if (!authored) {
    li.append(content);
    return;
  }
  // a fresh anchor, so the link cell's editor instrumentation does not wrap the text fields
  const a = document.createElement('a');
  a.className = 'product-line-card-card-link';
  a.href = authored.getAttribute('href');
  const name = linkName(authored);
  if (name) a.setAttribute('aria-label', name);
  a.append(content);
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin || /\.pdf$/i.test(url.pathname)) {
    a.target = '_blank';
    a.rel = 'noopener';
  }
  li.append(a);
}

/**
 * Product line card block: a grid of sand-coloured product teasers with a
 * red-underlined serif title, a description and an arrow CTA pinned to the bottom.
 * Variant "compact": white cards with a bold sans title, where the whole card
 * is a single link marked by a red circled arrow.
 * Row cells (by position): title | description | link
 * Rows with fewer cells are matched by content: a heading cell is the title,
 * a link-only cell the CTA.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const compact = block.classList.contains('compact');
  const ul = document.createElement('ul');
  ul.className = 'product-line-card-list';

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'product-line-card-item';
    moveInstrumentation(row, li);

    const cells = [...row.children].filter((cell) => !isEmpty(cell));
    let titleCell;
    let descCell;
    let ctaCell;
    if (cells.length >= 3) {
      [titleCell, descCell, ctaCell] = cells;
    } else {
      // a trailing link-only cell is the CTA (a lone cell is always the title)
      const last = cells[cells.length - 1];
      if (cells.length > 1 && isLinkOnly(last)) ctaCell = last;
      const rest = cells.filter((cell) => cell !== ctaCell);
      titleCell = rest.find((cell) => cell.querySelector('h1, h2, h3, h4, h5, h6')) || rest[0];
      descCell = rest.find((cell) => cell !== titleCell);
    }

    const content = document.createElement('div');
    content.className = 'product-line-card-content';

    if (titleCell) content.append(buildTitle(titleCell));

    if (descCell) {
      descCell.className = 'product-line-card-description';
      content.append(descCell);
    }

    if (compact) {
      buildCardLink(li, content, ctaCell);
      ul.append(li);
      return;
    }

    li.append(content);

    if (ctaCell) {
      ctaCell.className = 'product-line-card-cta';
      ctaCell.querySelectorAll('.button-wrapper, .button-container').forEach((el) => {
        el.classList.remove('button-wrapper', 'button-container');
      });
      ctaCell.querySelectorAll('a').forEach((a) => {
        a.classList.remove('button', 'primary', 'secondary', 'accent');
        a.classList.add('product-line-card-link');
        if (a.title && !a.getAttribute('aria-label')) a.setAttribute('aria-label', a.title);
      });
      li.append(ctaCell);
    }

    ul.append(li);
  });

  optimizeImages(ul);
  block.replaceChildren(ul);
}
