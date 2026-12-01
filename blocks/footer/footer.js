// hash links that should open the consent manager's preference center (class used by the CMP)
const CONSENT_LINK_HASH = '#showConsentPreferences';
const CONSENT_LINK_CLASS = 'ot-sdk-show-settings';

/**
 * Fetches the footer fragment. Metadata-independent dual fetch:
 * /content/footer.plain.html (local aem up) first, then /footer.plain.html (DA/EDS).
 * @returns {Promise<Element|null>} container holding the fragment sections
 */
async function fetchFooterFragment() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const html = await resp.text();
  const base = new URL(resp.url || '/footer.plain.html', window.location.href);
  const template = document.createElement('template');
  template.innerHTML = html;
  // resolve relative media against the fragment location so they work on any page path
  template.content.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), base).href;
  });
  return template.content;
}

/**
 * Checks whether a list contains only image links (icon list).
 * @param {Element} list a ul/ol element
 * @returns {boolean}
 */
function isIconList(list) {
  const items = [...list.children];
  return items.length > 0 && items.every((li) => {
    const link = li.querySelector('a');
    return link && link.querySelector('img') && !link.textContent.trim();
  });
}

/**
 * Checks whether an element holds only a linked image: a paragraph with one image link,
 * or a one-item list with one (authored that way so the image survives in AEM).
 * @param {Element} el paragraph or list
 * @returns {boolean}
 */
function isImageLinkBlock(el) {
  let holder = el;
  if (el.tagName === 'UL' || el.tagName === 'OL') {
    if (el.children.length !== 1) return false;
    [holder] = el.children;
  } else if (el.tagName !== 'P') {
    return false;
  }
  const link = holder.querySelector(':scope > a');
  return !!link && holder.children.length === 1 && !!link.querySelector('img')
    && !holder.textContent.trim();
}

/**
 * Checks whether a paragraph only contains strong text (a highlighted notice).
 * @param {Element} p paragraph
 * @returns {boolean}
 */
function isNoticeParagraph(p) {
  const strong = p.querySelector(':scope > strong');
  return !!strong && p.children.length === 1 && strong.textContent.trim() === p.textContent.trim();
}

/**
 * Replaces an SVG icon <img> with its inline markup so it can inherit currentColor.
 * Keeps the <img> when the file is not a clean SVG.
 * @param {HTMLImageElement} img icon image
 */
async function inlineSvgIcon(img) {
  if (!/\.svg(\?|$)/i.test(img.getAttribute('src') || '')) return;
  try {
    const resp = await fetch(img.src);
    if (!resp.ok) return;
    const template = document.createElement('template');
    template.innerHTML = (await resp.text()).trim();
    const svg = template.content.querySelector('svg');
    if (!svg || svg.querySelector('script, foreignObject')) return;
    // drop any inline event handler attributes before inserting into the document
    [svg, ...svg.querySelectorAll('*')].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name.toLowerCase().startsWith('on')) el.removeAttribute(attr.name);
      });
    });
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.classList.add('footer-icon');
    img.replaceWith(svg);
  } catch {
    // network/parse failure: keep the original <img>
  }
}

/**
 * Applies link behavior: external links open in a new tab, consent links get the CMP hook.
 * @param {Element} scope element containing links
 */
function decorateLinks(scope) {
  scope.querySelectorAll('a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    if (href === CONSENT_LINK_HASH) {
      link.classList.add(CONSENT_LINK_CLASS);
      return;
    }
    let url;
    try {
      url = new URL(href, window.location.href);
    } catch {
      return;
    }
    if (/^https?:$/.test(url.protocol) && url.origin !== window.location.origin) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
  });
}

/**
 * Builds a link-column/bottom-row section from flat fragment content:
 * heading + list pairs become columns; remaining paragraphs and lists form the bottom row.
 * @param {Element} source fragment section
 * @returns {Element} decorated section
 */
function buildLinksSection(source) {
  const inner = document.createElement('div');
  inner.className = 'footer-inner';
  const columns = document.createElement('div');
  columns.className = 'footer-columns';
  const bottom = document.createElement('div');
  bottom.className = 'footer-bottom';
  const legal = document.createElement('div');
  legal.className = 'footer-legal';

  [...source.children].forEach((el) => {
    if (/^H[1-6]$/.test(el.tagName)) {
      const column = document.createElement('div');
      column.className = 'footer-column';
      el.classList.add('footer-column-heading');
      column.append(el);
      columns.append(column);
      return;
    }
    if ((el.tagName === 'UL' || el.tagName === 'OL') && isIconList(el)) {
      el.classList.add('footer-social');
      el.querySelectorAll('a').forEach((link) => {
        const img = link.querySelector('img');
        if (img?.alt && !link.getAttribute('aria-label')) link.setAttribute('aria-label', img.alt);
        if (img) inlineSvgIcon(img);
      });
      bottom.append(el);
      return;
    }
    const lastColumn = columns.lastElementChild;
    const openColumn = lastColumn && lastColumn.children.length === 1 ? lastColumn : null;
    if ((el.tagName === 'UL' || el.tagName === 'OL') && openColumn) {
      el.classList.add('footer-column-links');
      openColumn.append(el);
      return;
    }
    if (el.tagName === 'UL' || el.tagName === 'OL') el.classList.add('footer-legal-links');
    if (el.tagName === 'P') el.classList.add('footer-copyright');
    legal.append(el);
  });

  if (columns.children.length) inner.append(columns);
  if (legal.children.length) bottom.prepend(legal);
  if (bottom.children.length) inner.append(bottom);
  return inner;
}

/**
 * Builds a text/disclosure section from flat fragment content.
 * @param {Element} source fragment section
 * @returns {Element} decorated section
 */
function buildTextSection(source) {
  const inner = document.createElement('div');
  inner.className = 'footer-inner';
  [...source.children].forEach((el) => {
    if (isImageLinkBlock(el)) el.classList.add('footer-badge');
    else if (el.tagName === 'P' && isNoticeParagraph(el)) el.classList.add('footer-notice');
    inner.append(el);
  });
  return inner;
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const fragment = await fetchFooterFragment();
  block.textContent = '';
  if (!fragment) return;

  const sections = [...fragment.children].filter((el) => el.tagName === 'DIV');
  sections.forEach((source, index) => {
    const section = document.createElement('div');
    section.className = `footer-section footer-section-${index + 1}`;
    const hasHeadedLists = !!source.querySelector(':scope > h1 + ul, :scope > h2 + ul, :scope > h3 + ul, :scope > h4 + ul, :scope > h5 + ul, :scope > h6 + ul');
    // a social-icon list; a lone linked image in a one-item list is a badge, not a link group
    const isIconOnly = [...source.children]
      .some((el) => el.tagName === 'UL' && isIconList(el) && !isImageLinkBlock(el));
    if (hasHeadedLists || isIconOnly) {
      section.classList.add('footer-links');
      section.append(buildLinksSection(source));
    } else {
      section.classList.add('footer-text');
      section.append(buildTextSection(source));
    }
    decorateLinks(section);
    block.append(section);
  });
}
