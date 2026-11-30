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
 * Product line card block: a grid of sand-coloured product teasers with a
 * red-underlined serif title, a description and an arrow CTA pinned to the bottom.
 * Row cells (by position): title | description | link
 * Rows with fewer cells are matched by content: a heading cell is the title,
 * a link-only cell the CTA.
 * @param {Element} block The block element
 */
export default function decorate(block) {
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
