/* eslint-disable */
/* global WebImporter */

/**
 * Jackson.com cleanup transformer.
 *
 * Removes non-authorable chrome (header/footer experience fragments, toggle
 * container, consent / feedback widgets, session timeout panel, tracking
 * beacons, scripts/styles) from the source page. Main content inside the
 * page `.content-wrapper` (hero, spotlight, media highlight, cards, stat
 * spotlight, disclosures) is never touched. The <img> the scraper inserted
 * as first child of `.contents.bg-image-*` is preserved for the spotlight parser.
 */

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  });
}

function isEmpty(el) {
  return !el.textContent.trim() && !el.querySelector('img, picture, video, iframe, a');
}

export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    const doc = element.ownerDocument || element;

    // Header experience fragment (masthead + site selector/utility bar)
    element.querySelectorAll('.experiencefragment').forEach((xf) => {
      if (xf.querySelector('.masthead, .masthead__primary, .site-selector-bar')) xf.remove();
    });
    removeAll(element, [
      '.masthead',
      '.masthead__primary',
      '.masthead__site-selector-bar',
    ]);

    // Footer experience fragment
    element.querySelectorAll('.experiencefragment').forEach((xf) => {
      if (xf.querySelector('footer.global-footer-wrapper, .global-footer')) xf.remove();
    });
    removeAll(element, [
      'footer.global-footer-wrapper',
      '.global-footer',
    ]);

    // Remaining empty experience fragments (e.g. the empty top placeholder)
    element.querySelectorAll('.experiencefragment').forEach((xf) => {
      if (isEmpty(xf)) xf.remove();
    });

    // Toggle-container (profile selector form)
    removeAll(element, [
      '.toggle-container',
      'form.toggle-container__form',
    ]);

    // Consent, feedback, session and overlay widgets
    removeAll(element, [
      '#onetrust-consent-sdk',
      '.QSIFeedbackButton',
      '#QSIFeedbackButton-target-container',
      '#ZN_bgspWl9PRdHwCGN',
      '.session-timeout-panel',
      '#background-mask',
    ]);

    // Tracking iframes and beacons
    removeAll(element, [
      'iframe',
      '[id^="batBeacon"]',
      'img[src*="bat.bing.com"]',
      'img[src*="demdex.net"]',
      'img[src*="facebook.com/tr"]',
      'img[width="1"][height="1"]',
    ]);

    // Empty promo area between hero and spotlight
    element.querySelectorAll('.promo-area').forEach((el) => {
      if (isEmpty(el)) el.remove();
    });

    // Non-content elements
    removeAll(element, ['script', 'style', 'noscript', 'link']);

    // Source HTML comments (conditional IE comments, vendor snippet markers).
    // Safe here: parsers have not run yet, so no XWalk field hints exist.
    const walker = doc.createTreeWalker(element, 128 /* NodeFilter.SHOW_COMMENT */);
    const comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach((c) => c.remove());
  }

  if (hookName === 'afterTransform') {
    // Final safety net for leftover non-authorable elements.
    // Do NOT remove HTML comments here: XWalk field hints live in comments.
    removeAll(element, ['script', 'style', 'noscript', 'link', 'iframe']);
    element.querySelectorAll('[onclick], [onload]').forEach((el) => {
      el.removeAttribute('onclick');
      el.removeAttribute('onload');
    });
  }
}
