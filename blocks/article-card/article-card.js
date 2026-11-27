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

const isEmpty = (el) => !el || (!el.textContent.trim() && !el.querySelector('picture, img'));

/**
 * Article card block: a grid of article teasers.
 * Row cells (by position): image | meta (category, date) | title | body (excerpt, read-more link)
 * Rows with fewer cells are matched by content: the picture cell is the image,
 * the first heading becomes the title, a trailing link-only paragraph the read-more.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'article-card-item';
    moveInstrumentation(row, li);

    const cells = [...row.children];
    const imageCell = cells.find((cell) => cell.querySelector('picture, img'));
    let metaCell;
    let titleCell;
    let bodyCell;
    if (cells.length >= 4) {
      [, metaCell, titleCell, bodyCell] = cells;
    } else {
      const rest = cells.filter((cell) => cell !== imageCell);
      titleCell = rest.find((cell) => cell.querySelector('h1, h2, h3, h4, h5, h6'));
      bodyCell = rest.filter((cell) => cell !== titleCell).pop();
      metaCell = rest.find((cell) => cell !== titleCell && cell !== bodyCell);
    }

    if (imageCell && !isEmpty(imageCell)) {
      imageCell.className = 'article-card-image';
      li.append(imageCell);
    }

    const content = document.createElement('div');
    content.className = 'article-card-content';

    if (!isEmpty(metaCell)) {
      metaCell.className = 'article-card-meta';
      const parts = metaCell.querySelectorAll(':scope > p');
      if (parts.length === 2) {
        parts[0].classList.add('article-card-category');
        parts[1].classList.add('article-card-date');
      }
      content.append(metaCell);
    }

    if (!isEmpty(titleCell)) {
      const existing = titleCell.querySelector('h1, h2, h3, h4, h5, h6');
      if (existing) {
        existing.classList.add('article-card-title');
        content.append(existing);
      } else {
        const heading = document.createElement('h3');
        moveInstrumentation(titleCell, heading);
        heading.className = 'article-card-title';
        heading.textContent = titleCell.textContent.trim();
        content.append(heading);
      }
    }

    if (!isEmpty(bodyCell)) {
      bodyCell.className = 'article-card-excerpt';
      // last link-only paragraph becomes the read-more link
      const last = bodyCell.querySelector(':scope > p:last-child');
      const link = last?.querySelector('a');
      if (link && last.textContent.trim() === link.textContent.trim()) {
        last.className = 'article-card-link';
        link.classList.remove('button');
        last.classList.remove('button-container');
      }
      content.append(bodyCell);
    }

    li.append(content);
    ul.append(li);
  });

  optimizeImages(ul);
  block.replaceChildren(ul);
}
