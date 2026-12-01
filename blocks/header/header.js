// desktop layout (inline nav + dropdowns) starts at this width
const isDesktop = window.matchMedia('(min-width: 1200px)');

// order of the top-level sections authored in nav.plain.html
const SECTION_NAMES = ['utility', 'brand', 'sections', 'tools', 'contact'];

/**
 * Fetches the nav fragment. Metadata-independent dual fetch:
 * /content/nav.plain.html (local aem up) first, then /nav.plain.html (DA/EDS).
 * @returns {Promise<Element|null>} container holding the fragment sections
 */
async function fetchNavFragment() {
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const html = await resp.text();
  const base = new URL(resp.url || '/nav.plain.html', window.location.href);
  const container = document.createElement('div');
  container.innerHTML = html;
  // resolve relative media against the fragment location so they work on any page path
  container.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), base).href;
  });
  return container;
}

/**
 * Flags a list that has an open item (collapsed menu shows only that item as a sub-panel).
 * @param {Element} trigger a dropdown trigger
 */
function syncListState(trigger) {
  const list = trigger.closest('li')?.parentElement;
  if (list) list.classList.toggle('has-open', !!list.querySelector(':scope > li.is-open'));
}

/**
 * Closes every open dropdown in the nav, optionally keeping one open.
 * @param {Element} nav the nav element
 * @param {Element} [except] trigger to leave untouched
 */
function closeAllDropdowns(nav, except = null) {
  nav.querySelectorAll('[data-dropdown-trigger][aria-expanded="true"]').forEach((trigger) => {
    if (trigger !== except) {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.classList.remove('nav-back');
      trigger.closest('li')?.classList.remove('is-open');
      nav.querySelector(`#${trigger.getAttribute('aria-controls')}`)?.classList.remove('is-open');
      syncListState(trigger);
    }
  });
}

/**
 * Toggles a dropdown trigger and closes any other open dropdown.
 * @param {Element} nav the nav element
 * @param {Element} trigger the trigger button
 * @param {boolean} [force] force expanded state
 */
function toggleDropdown(nav, trigger, force = null) {
  const expanded = force !== null ? force : trigger.getAttribute('aria-expanded') !== 'true';
  closeAllDropdowns(nav, trigger);
  trigger.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  // collapsed layout: the open heading becomes the sub-panel's back row
  trigger.classList.toggle('nav-back', expanded && !isDesktop.matches);
  trigger.closest('li')?.classList.toggle('is-open', expanded);
  const panel = nav.querySelector(`#${trigger.getAttribute('aria-controls')}`);
  panel?.classList.toggle('is-open', expanded);
  syncListState(trigger);
  if (expanded) panel?.querySelector('input')?.focus();
}

/**
 * Creates a dropdown trigger button from the authored label element.
 * Text labels become button text; an icon-only label uses its alt text as aria-label.
 * @param {Element} label the authored label (p or a)
 * @param {string} panelId id of the panel the trigger controls
 * @returns {HTMLButtonElement}
 */
function createTrigger(label, panelId) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nav-drop-trigger';
  button.dataset.dropdownTrigger = '';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', panelId);
  const img = label.querySelector('img');
  const text = label.textContent.trim();
  if (img && !text) {
    button.classList.add('nav-icon-trigger');
    button.setAttribute('aria-label', img.alt || 'menu');
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    button.append(img);
  } else {
    button.textContent = text;
  }
  return button;
}

/**
 * Decorates the utility (site selector) row: the strong-wrapped link is the active site.
 * @param {Element} section utility section
 */
function decorateUtility(section) {
  section.querySelectorAll('li').forEach((li) => {
    const strong = li.querySelector('strong');
    const link = li.querySelector('a');
    if (strong && link) {
      strong.replaceWith(link);
      li.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }
  });
  section.setAttribute('aria-label', 'Site selector');
}

/**
 * Decorates the nav sections: each li with a nested list becomes a click dropdown.
 * @param {Element} nav the nav element
 * @param {Element} section sections container
 */
function decorateSections(nav, section) {
  const list = section.querySelector(':scope > ul');
  if (!list) return;
  list.classList.add('nav-list');
  [...list.children].forEach((li, i) => {
    const subList = li.querySelector(':scope > ul');
    if (!subList) return;
    const label = li.querySelector(':scope > p') || li.firstElementChild;
    const panelId = `nav-dropdown-${i}`;
    const panel = document.createElement('div');
    panel.className = 'nav-dropdown';
    panel.id = panelId;
    panel.dataset.dropdownPanel = '';
    const column = document.createElement('div');
    column.className = 'nav-dropdown-column';
    column.append(subList);
    panel.append(column);
    const trigger = createTrigger(label, panelId);
    li.textContent = '';
    li.classList.add('nav-drop');
    if (trigger.classList.contains('nav-icon-trigger')) li.classList.add('nav-drop-icon');
    li.append(trigger, panel);
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleDropdown(nav, trigger);
    });
  });
}

/**
 * Builds the search control: the authored #search link becomes a trigger that
 * opens a full-width search band with a form. The band is returned so it can be
 * placed outside the list item (it spans the whole header width).
 * @param {Element} nav the nav element
 * @param {Element} li list item holding the #search link
 * @returns {Element} the search panel
 */
function decorateSearch(nav, li) {
  const link = li.querySelector('a[href="#search"]');
  const labelText = [...li.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent.trim())
    .join(' ')
    .trim() || 'Search';
  const trigger = createTrigger(link, 'nav-search-panel');
  trigger.classList.add('nav-search-trigger');

  const panel = document.createElement('div');
  panel.className = 'nav-search';
  panel.id = 'nav-search-panel';
  panel.dataset.dropdownPanel = '';
  const form = document.createElement('form');
  form.setAttribute('role', 'search');
  form.action = '/search';
  form.method = 'get';
  const field = document.createElement('div');
  field.className = 'nav-search-field';
  const input = document.createElement('input');
  input.type = 'search';
  input.name = 'q';
  input.id = 'nav-search-input';
  input.autocomplete = 'off';
  input.placeholder = ' ';
  const label = document.createElement('label');
  label.htmlFor = input.id;
  label.textContent = labelText;
  field.append(input, label);
  form.append(field);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'nav-search-close';
  close.setAttribute('aria-label', 'Close search');
  close.addEventListener('click', () => {
    toggleDropdown(nav, trigger, false);
    trigger.focus();
  });
  panel.append(form, close);

  li.textContent = '';
  li.classList.add('nav-drop', 'nav-search-item');
  li.append(trigger);
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleDropdown(nav, trigger);
  });
  return panel;
}

/**
 * Decorates the tools row (search + call-to-action links).
 * @param {Element} nav the nav element
 * @param {Element} section tools section
 */
function decorateTools(nav, section) {
  section.querySelectorAll(':scope > ul > li').forEach((li) => {
    if (li.querySelector('a[href="#search"]')) {
      section.append(decorateSearch(nav, li));
    } else {
      const link = li.querySelector('a');
      if (link) link.classList.add('nav-cta');
      li.classList.add('nav-cta-item');
    }
  });
}

/**
 * Decorates the contact / share row. The paragraph right before the share list is the
 * share label; share hrefs ending in "=" or "?" get the current page appended.
 * @param {Element} section contact section
 */
function decorateContact(section) {
  const shareList = section.querySelector(':scope > ul');
  const paragraphs = [...section.querySelectorAll(':scope > p')];
  const info = document.createElement('div');
  info.className = 'nav-contact-info';
  const share = document.createElement('div');
  share.className = 'nav-share';
  const shareLabel = shareList ? shareList.previousElementSibling : null;
  paragraphs.forEach((p) => {
    if (p.querySelector('img')) p.classList.add('has-icon');
    if (p === shareLabel) {
      p.classList.add('nav-share-label');
      share.append(p);
    } else {
      info.append(p);
    }
  });
  if (shareList) {
    shareList.classList.add('nav-share-links');
    const pageUrl = encodeURIComponent(window.location.href);
    const pageTitle = encodeURIComponent(document.title);
    shareList.querySelectorAll('a').forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (href.startsWith('mailto:')) {
        a.href = `${href.replace(/\?$/, '')}?subject=${pageTitle}&body=${pageUrl}`;
      } else if (href.endsWith('=')) {
        a.href = `${href}${pageUrl}`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      const img = a.querySelector('img');
      if (img && img.alt) {
        a.setAttribute('aria-label', img.alt);
        img.setAttribute('aria-hidden', 'true');
      }
    });
    share.append(shareList);
  }
  section.textContent = '';
  if (info.children.length) section.append(info);
  if (share.children.length) section.append(share);
}

/**
 * Toggles the collapsed (mobile) menu.
 * @param {Element} nav the nav element
 * @param {boolean} [force] force expanded state
 */
function toggleMenu(nav, force = null) {
  const expanded = force !== null ? force : nav.getAttribute('aria-expanded') !== 'true';
  const button = nav.querySelector('.nav-hamburger button');
  nav.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  if (button) {
    button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    button.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  }
  // reopening the collapsed menu always starts from the top-level list
  if (!expanded) closeAllDropdowns(nav);
}

/**
 * Builds the header row of the collapsed menu panel from the authored brand and
 * call-to-action links (copies, hidden on desktop) plus a close button.
 * @param {Element} nav the nav element
 * @param {Object} sections decorated nav sections
 * @returns {Element}
 */
function buildMenuHeader(nav, sections) {
  const header = document.createElement('div');
  header.className = 'nav-menu-header';
  const brandLink = sections.brand?.querySelector('a');
  if (brandLink) {
    const logo = brandLink.cloneNode(true);
    logo.className = 'nav-menu-logo';
    header.append(logo);
  }
  const cta = sections.tools?.querySelector('a.nav-cta');
  if (cta) {
    const ctaCopy = cta.cloneNode(true);
    ctaCopy.classList.add('nav-menu-cta');
    header.append(ctaCopy);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'nav-menu-close';
  close.setAttribute('aria-label', 'Close navigation');
  close.addEventListener('click', () => {
    toggleMenu(nav, false);
    nav.querySelector('.nav-hamburger button')?.focus();
  });
  header.append(close);
  return header;
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const fragment = await fetchNavFragment();
  if (!fragment) return;

  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main');
  nav.setAttribute('aria-expanded', 'false');

  const sections = {};
  [...fragment.children].forEach((section, i) => {
    const name = SECTION_NAMES[i] || `extra-${i}`;
    section.classList.add(`nav-${name}`);
    sections[name] = section;
  });

  if (sections.utility) decorateUtility(sections.utility);
  if (sections.sections) decorateSections(nav, sections.sections);
  if (sections.tools) decorateTools(nav, sections.tools);
  if (sections.contact) decorateContact(sections.contact);

  // main bar: brand + collapsed-menu toggle + menu panel (sections) + tools
  const main = document.createElement('div');
  main.className = 'nav-main';
  const hamburger = document.createElement('li');
  hamburger.className = 'nav-hamburger';
  hamburger.innerHTML = `<button type="button" aria-controls="nav-menu" aria-expanded="false" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span><span class="nav-hamburger-label">Menu</span>
    </button>`;
  hamburger.querySelector('button').addEventListener('click', () => toggleMenu(nav));
  const menu = document.createElement('div');
  menu.className = 'nav-menu';
  menu.id = 'nav-menu';
  menu.append(buildMenuHeader(nav, sections));
  if (sections.sections) menu.append(sections.sections);
  if (sections.brand) main.append(sections.brand);
  main.append(menu);
  // the Menu button leads the tools row (Menu, search, sign in) in the collapsed layout
  const toolsList = sections.tools?.querySelector(':scope > ul');
  if (toolsList) {
    toolsList.prepend(hamburger);
    main.append(sections.tools);
  } else {
    const list = document.createElement('ul');
    list.append(hamburger);
    const tools = sections.tools || document.createElement('div');
    tools.classList.add('nav-tools');
    tools.prepend(list);
    main.append(tools);
  }

  if (sections.utility) nav.append(sections.utility);
  nav.append(main);
  if (sections.contact) nav.append(sections.contact);
  Object.keys(sections)
    .filter((name) => !SECTION_NAMES.includes(name))
    .forEach((name) => nav.append(sections[name]));

  // close dropdowns on outside click and Escape
  document.addEventListener('click', (e) => {
    const inside = nav.contains(e.target) && e.target.closest('.nav-drop, [data-dropdown-panel]');
    if (!inside) closeAllDropdowns(nav);
  });
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape') return;
    const open = nav.querySelector('[data-dropdown-trigger][aria-expanded="true"]');
    if (open) {
      closeAllDropdowns(nav);
      open.focus();
    } else if (nav.getAttribute('aria-expanded') === 'true' && !isDesktop.matches) {
      toggleMenu(nav, false);
      nav.querySelector('.nav-hamburger button')?.focus();
    }
  });

  // reset state when crossing the desktop breakpoint
  isDesktop.addEventListener('change', () => {
    closeAllDropdowns(nav);
    toggleMenu(nav, false);
  });

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);
}
