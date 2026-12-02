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
    const optimized = createOptimizedPicture(img.src, img.alt, false, [
      { media: '(min-width: 600px)', width: '2000' },
      { width: '750' },
    ]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

/**
 * Turns the link cell into a primary button. Other-site links open in a new tab.
 * @param {Element} cell link cell
 */
function decorateCta(cell) {
  cell.className = 'hero-banner-cta';
  cell.querySelectorAll('a').forEach((a) => {
    a.classList.remove('secondary', 'accent');
    a.classList.add('button', 'primary');
    a.closest('p')?.classList.add('button-wrapper');
    const url = new URL(a.href, window.location.href);
    if (url.origin !== window.location.origin) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
  });
}

/**
 * Hero Banner block: a background image with a white content box
 * (heading, text, button) aligned left, or right with the "right" option.
 * Rows (single cell each): image | text | link
 * Rows are matched by content: the picture row is the image,
 * a link-only row the CTA, anything else the text.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const media = document.createElement('div');
  media.className = 'hero-banner-media';

  const content = document.createElement('div');
  content.className = 'hero-banner-content';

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
      cell.className = 'hero-banner-text';
      content.append(cell);
    }
  });

  optimizeImages(media);
  if (media.children.length) {
    block.replaceChildren(media, content);
  } else {
    block.classList.add('no-image');
    block.replaceChildren(content);
  }
}
