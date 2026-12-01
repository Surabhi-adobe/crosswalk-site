import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const isLinkOnly = (cell) => {
  const link = cell?.querySelector('a');
  return !!link && cell.textContent.trim() === link.textContent.trim();
};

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
 * Turns the link cell into an arrow call-to-action link.
 * @param {Element} cell link cell
 */
function decorateCta(cell) {
  cell.className = 'media-highlight-cta';
  cell.querySelectorAll('.button-wrapper, .button-container').forEach((el) => {
    el.classList.remove('button-wrapper', 'button-container');
  });
  cell.querySelectorAll('a').forEach((a) => {
    a.classList.remove('button', 'primary', 'secondary', 'accent');
    a.classList.add('media-highlight-link');
  });
}

/**
 * Media highlight block: a two-column panel with text (heading, paragraph,
 * list, arrow CTA) and an image; image on the right by default,
 * on the left with the "image-left" option.
 * Rows (single cell each): text | link | image
 * Rows are matched by content: the picture row is the image,
 * a link-only row the CTA, anything else the text.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const content = document.createElement('div');
  content.className = 'media-highlight-content';

  const media = document.createElement('div');
  media.className = 'media-highlight-media';

  [...block.children].forEach((row) => {
    const cell = row.firstElementChild;
    if (!cell) return;
    const picture = cell.querySelector('picture');
    if (picture && !cell.textContent.trim()) {
      if (!media.children.length) media.append(picture);
    } else if (isLinkOnly(cell)) {
      decorateCta(cell);
      content.append(cell);
    } else if (cell.textContent.trim()) {
      cell.className = 'media-highlight-text';
      content.append(cell);
    }
  });

  optimizeImages(media);
  if (media.children.length) {
    block.replaceChildren(content, media);
  } else {
    block.classList.add('no-image');
    block.replaceChildren(content);
  }
}
