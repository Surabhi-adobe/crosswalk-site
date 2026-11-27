import { moveInstrumentation } from '../../scripts/scripts.js';

let tabsCount = 0;

/**
 * Activates one tab and hides the other panels.
 * @param {Element} block The block element
 * @param {Element} tab The tab button to activate
 * @param {boolean} focus Whether to move focus to the tab
 */
function activateTab(block, tab, focus = false) {
  block.querySelectorAll('.tabs-tab').forEach((t) => {
    const selected = t === tab;
    t.setAttribute('aria-selected', selected);
    t.tabIndex = selected ? 0 : -1;
  });
  block.querySelectorAll('.tabs-panel').forEach((panel) => {
    panel.hidden = panel.id !== tab.getAttribute('aria-controls');
  });
  if (focus) tab.focus();
}

/**
 * Tabs block: tab list with one content panel per tab.
 * Implements the WAI-ARIA tabs pattern (roles, aria-selected,
 * roving tabindex, arrow/Home/End keyboard navigation).
 * Row cells (by position): tab label | tab content
 * @param {Element} block The block element
 */
export default function decorate(block) {
  tabsCount += 1;
  const prefix = `tabs-${tabsCount}`;

  const tablist = document.createElement('div');
  tablist.className = 'tabs-list';
  tablist.setAttribute('role', 'tablist');

  const panels = [];

  [...block.children].forEach((row, i) => {
    const [labelCell, contentCell] = row.children;
    if (!labelCell) return;

    const tabId = `${prefix}-tab-${i}`;
    const panelId = `${prefix}-panel-${i}`;

    // wrap the content cell so row (component) and cell (richtext)
    // Universal Editor instrumentation stay on separate elements
    const panel = document.createElement('div');
    panel.className = 'tabs-panel';
    if (contentCell) {
      contentCell.className = 'tabs-panel-content';
      panel.append(contentCell);
    }
    panel.id = panelId;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabId);
    panel.tabIndex = 0;
    moveInstrumentation(row, panel);

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tabs-tab';
    tab.id = tabId;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panelId);
    moveInstrumentation(labelCell, tab);
    const heading = labelCell.querySelector('h1, h2, h3, h4, h5, h6, p');
    tab.textContent = (heading || labelCell).textContent.trim() || `Tab ${i + 1}`;

    tab.addEventListener('click', () => activateTab(block, tab));
    tablist.append(tab);
    panels.push(panel);
  });

  tablist.addEventListener('keydown', (e) => {
    const tabs = [...tablist.querySelectorAll('.tabs-tab')];
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    let next;
    if (e.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
    else if (e.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
    else if (e.key === 'Home') [next] = tabs;
    else if (e.key === 'End') next = tabs[tabs.length - 1];
    if (!next) return;
    e.preventDefault();
    activateTab(block, next, true);
  });

  block.replaceChildren(tablist, ...panels);

  const first = tablist.querySelector('.tabs-tab');
  if (first) activateTab(block, first);

  // Universal Editor: show the panel of whatever the author selects
  block.addEventListener('aue:ui-select', (e) => {
    const panel = e.target.closest?.('.tabs-panel');
    if (!panel || !e.detail?.selected) return;
    const tab = tablist.querySelector(`[aria-controls="${panel.id}"]`);
    if (tab) activateTab(block, tab);
  });
}
