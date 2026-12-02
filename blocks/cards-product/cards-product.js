import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Replaces same-origin, non-SVG images with optimized pictures.
 * External (not yet uploaded) and SVG images keep the authored picture.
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
 * Feature card block: a grid of cards, each with an icon/image, title,
 * description and an optional call-to-action link.
 * Row cells (by position): image | title | description | link
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-product-item';
    moveInstrumentation(row, li);

    const cells = [...row.children];
    const imageCell = cells.find((cell) => cell.querySelector('picture, img'));
    // Universal Editor always emits all four cells: image | title | description | link
    const titleCell = cells.length >= 4 ? cells[1] : null;

    if (imageCell) {
      imageCell.className = 'cards-product-image';
      li.append(imageCell);
    }

    const body = document.createElement('div');
    body.className = 'cards-product-body';
    let hasTitle = false;

    cells.filter((cell) => cell !== imageCell).forEach((cell) => {
      if (!cell.textContent.trim()) return;
      const link = cell.querySelector('a');
      const onlyLink = link && cell.textContent.trim() === link.textContent.trim();
      const isTitle = titleCell ? cell === titleCell : (!hasTitle && !onlyLink);

      if (onlyLink && !isTitle) {
        cell.className = 'cards-product-cta';
        cell.querySelectorAll('a').forEach((a) => a.classList.add('button'));
        body.append(cell);
      } else if (isTitle) {
        hasTitle = true;
        const existing = cell.querySelector('h1, h2, h3, h4, h5, h6');
        if (existing) {
          existing.classList.add('cards-product-title');
          body.append(existing);
          return;
        }
        const heading = document.createElement('h3');
        moveInstrumentation(cell, heading);
        heading.className = 'cards-product-title';
        heading.textContent = cell.textContent.trim();
        body.append(heading);
      } else {
        cell.className = 'cards-product-description';
        body.append(cell);
      }
    });

    li.append(body);
    ul.append(li);
  });

  optimizeImages(ul);
  block.replaceChildren(ul);
}
