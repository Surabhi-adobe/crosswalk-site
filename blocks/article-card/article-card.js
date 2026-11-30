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
 * Links to other sites and to PDFs open in a new tab, as on jackson.com.
 * @param {string} href the resolved link URL
 * @returns {boolean} whether the link should open in a new tab
 */
function opensInNewTab(href) {
  try {
    const url = new URL(href, window.location.href);
    if (!/^https?:$/.test(url.protocol)) return false;
    return url.origin !== window.location.origin || /\.pdf$/i.test(url.pathname);
  } catch {
    return false;
  }
}

const isEmpty = (el) => !el || (!el.textContent.trim() && !el.querySelector('picture, img'));

const looksLikeDate = (text) => /\d/.test(text) && !Number.isNaN(Date.parse(text));

/**
 * Marks the category and date paragraphs of the meta cell.
 * Two paragraphs: category then date. One paragraph: a date-like text is the date.
 * @param {Element} metaCell the meta cell
 */
function decorateMeta(metaCell) {
  // a single plain-text field is delivered as bare text: wrap it so it can be classed
  if (!metaCell.querySelector(':scope > p') && metaCell.textContent.trim()) {
    const p = document.createElement('p');
    p.append(...metaCell.childNodes);
    metaCell.append(p);
  }
  const parts = [...metaCell.querySelectorAll(':scope > p')];
  if (parts.length >= 2) {
    parts[0].classList.add('article-card-category');
    parts[1].classList.add('article-card-date');
  } else if (parts.length === 1) {
    parts[0].classList.add(looksLikeDate(parts[0].textContent.trim())
      ? 'article-card-date'
      : 'article-card-category');
  }
}

/**
 * Removes the trailing link-only paragraph of the body cell and returns its link.
 * @param {Element} bodyCell the body cell
 * @returns {HTMLAnchorElement|null} the card link
 */
function extractCardLink(bodyCell) {
  if (!bodyCell) return null;
  const paragraphs = [...bodyCell.querySelectorAll(':scope > p')].reverse();
  const linkParagraph = paragraphs.find((p) => {
    const a = p.querySelector('a[href]');
    return a && p.textContent.trim() === a.textContent.trim();
  });
  if (!linkParagraph) return null;
  const link = linkParagraph.querySelector('a[href]');
  linkParagraph.remove();
  return link;
}

/**
 * Article card block, modelled on the jackson.com "Article library" cards:
 * the whole card is one link to the article; the category sits on the image,
 * the date is right-aligned above the title, followed by the excerpt.
 * Row cells (by position): image | meta (category, date) | title | body (excerpt, card link)
 * Rows with fewer cells are matched by content: the picture cell is the image,
 * the first heading becomes the title, a trailing link-only paragraph the card link.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'article-card-list';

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

    const link = extractCardLink(bodyCell);
    const card = document.createElement(link ? 'a' : 'div');
    card.className = 'article-card-link';
    if (link) {
      card.href = link.href;
      if (link.target) card.target = link.target;
      if (opensInNewTab(card.href)) {
        card.target = '_blank';
        card.rel = 'noopener';
      }
      moveInstrumentation(link, card);
    }

    const media = document.createElement('div');
    media.className = 'article-card-media';
    if (imageCell && !isEmpty(imageCell)) {
      imageCell.className = 'article-card-image';
      media.append(imageCell);
    }

    const content = document.createElement('div');
    content.className = 'article-card-content';

    if (!isEmpty(metaCell)) {
      decorateMeta(metaCell);
      const category = metaCell.querySelector('.article-card-category');
      // the category badge sits on the image corner when there is an image
      const badgeOnImage = category && media.children.length > 0;
      if (badgeOnImage) media.prepend(category);
      metaCell.className = 'article-card-meta';
      if (!isEmpty(metaCell)) content.append(metaCell);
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
      // a card is a single link: unwrap any links left in the excerpt
      bodyCell.querySelectorAll('a').forEach((a) => a.replaceWith(...a.childNodes));
      content.append(bodyCell);
    }

    if (media.children.length) card.append(media);
    card.append(content);
    li.append(card);
    ul.append(li);
  });

  optimizeImages(ul);
  block.replaceChildren(ul);
}
