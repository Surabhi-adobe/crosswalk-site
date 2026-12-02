import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

let heroTabsCount = 0;

const isEmpty = (el) => !el || (!el.textContent.trim() && !el.querySelector('picture, img'));

/**
 * Replaces same-origin, non-SVG images with optimized, eagerly loaded pictures
 * (the hero image is the LCP candidate). External and SVG images keep the authored picture.
 * @param {Element} root container to search
 */
function optimizeImages(root) {
  root.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, true, [
      { media: '(min-width: 600px)', width: '2000' },
      { width: '750' },
    ]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

/**
 * Builds the panel heading (h1) from the title cell; keeps an authored heading.
 * @param {Element} cell title cell
 * @returns {Element} heading
 */
function buildTitle(cell) {
  const existing = cell.querySelector('h1, h2, h3, h4, h5, h6');
  const heading = document.createElement('h1');
  heading.className = 'tabs-content-title';
  moveInstrumentation(cell, heading);
  const source = existing || cell.querySelector('p') || cell;
  heading.append(...source.childNodes);
  return heading;
}

/**
 * Turns the link cell into an arrow call-to-action link.
 * @param {Element} cell link cell
 */
function decorateCta(cell) {
  cell.className = 'tabs-content-cta';
  cell.querySelectorAll('.button-wrapper, .button-container').forEach((el) => {
    el.classList.remove('button-wrapper', 'button-container');
  });
  cell.querySelectorAll('a').forEach((a) => {
    a.classList.remove('button', 'primary', 'secondary', 'accent');
    a.classList.add('tabs-content-link');
  });
}

/**
 * Activates one tab and hides the other panels.
 * @param {Element} block The block element
 * @param {Element} tab The tab button to activate
 * @param {boolean} focus Whether to move focus to the tab
 */
function activateTab(block, tab, focus = false) {
  block.querySelectorAll('.tabs-content-tab').forEach((t) => {
    const selected = t === tab;
    t.setAttribute('aria-selected', selected);
    t.tabIndex = selected ? 0 : -1;
  });
  block.querySelectorAll('.tabs-content-panel').forEach((panel) => {
    panel.hidden = panel.id !== tab.getAttribute('aria-controls');
  });
  if (focus) tab.focus();
}

/**
 * Hero tabs block: one shared background image with a content panel per tab
 * and a tab bar underneath. Implements the WAI-ARIA tabs pattern.
 * Block rows: image (single cell)
 * Item rows (by position): label | title | description | link
 * @param {Element} block The block element
 */
export default function decorate(block) {
  heroTabsCount += 1;
  const prefix = `tabs-content-${heroTabsCount}`;

  const media = document.createElement('div');
  media.className = 'tabs-content-media';

  const tablist = document.createElement('div');
  tablist.className = 'tabs-content-list';
  tablist.setAttribute('role', 'tablist');

  const panels = document.createElement('div');
  panels.className = 'tabs-content-panels';

  let index = 0;
  [...block.children].forEach((row) => {
    const cells = [...row.children];

    // block-level image row: a single cell (image / alt)
    if (cells.length < 2) {
      const picture = row.querySelector('picture');
      if (picture && !media.children.length) media.append(picture);
      return;
    }

    const [labelCell, titleCell, descCell, linkCell] = cells;
    const tabId = `${prefix}-tab-${index}`;
    const panelId = `${prefix}-panel-${index}`;
    index += 1;

    const panel = document.createElement('div');
    panel.className = 'tabs-content-panel';
    panel.id = panelId;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabId);
    panel.tabIndex = 0;
    moveInstrumentation(row, panel);

    if (!isEmpty(titleCell)) panel.append(buildTitle(titleCell));
    if (!isEmpty(descCell)) {
      descCell.className = 'tabs-content-description';
      panel.append(descCell);
    }
    if (linkCell?.querySelector('a')) {
      decorateCta(linkCell);
      panel.append(linkCell);
    }

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tabs-content-tab';
    tab.id = tabId;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panelId);
    if (labelCell) {
      moveInstrumentation(labelCell, tab);
      const source = labelCell.querySelector('p, h1, h2, h3, h4, h5, h6') || labelCell;
      tab.append(...source.childNodes);
    }
    if (!tab.textContent.trim()) tab.textContent = `Tab ${index}`;

    tab.addEventListener('click', () => activateTab(block, tab));
    tablist.append(tab);
    panels.append(panel);
  });

  tablist.addEventListener('keydown', (e) => {
    const tabs = [...tablist.querySelectorAll('.tabs-content-tab')];
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    let next;
    if (e.key === 'ArrowRight') next = tabs[(current + 1) % tabs.length];
    else if (e.key === 'ArrowLeft') next = tabs[(current - 1 + tabs.length) % tabs.length];
    else if (e.key === 'Home') [next] = tabs;
    else if (e.key === 'End') next = tabs[tabs.length - 1];
    if (!next) return;
    e.preventDefault();
    activateTab(block, next, true);
  });

  optimizeImages(media);
  if (!media.children.length) block.classList.add('no-image');

  const stage = document.createElement('div');
  stage.className = 'tabs-content-stage';
  stage.append(media, panels);
  block.replaceChildren(stage, tablist);
  // a single panel needs no tab bar
  if (tablist.children.length < 2) tablist.hidden = true;

  const first = tablist.querySelector('.tabs-content-tab');
  if (first) activateTab(block, first);

  // Universal Editor: show the panel of whatever the author selects
  block.addEventListener('aue:ui-select', (e) => {
    const panel = e.target.closest?.('.tabs-content-panel');
    if (!panel || !e.detail?.selected) return;
    const tab = tablist.querySelector(`[aria-controls="${panel.id}"]`);
    if (tab) activateTab(block, tab);
  });
}
