import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Accordion block: expandable/collapsible items built on native
 * <details>/<summary> for built-in keyboard and screen reader support.
 * Row cells (by position): label | body
 * Options (block classes):
 *   - single: opening one item closes the others
 *   - open-first: first item is expanded on load
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const single = block.classList.contains('single');
  const items = [];

  [...block.children].forEach((row) => {
    const [labelCell, bodyCell] = row.children;
    if (!labelCell) return;

    const details = document.createElement('details');
    details.className = 'accordion-item';
    moveInstrumentation(row, details);

    const summary = document.createElement('summary');
    summary.className = 'accordion-item-label';
    moveInstrumentation(labelCell, summary);
    summary.append(...labelCell.childNodes);

    const body = bodyCell || document.createElement('div');
    body.className = 'accordion-item-body';

    details.append(summary, body);
    items.push(details);
  });

  if (single) {
    items.forEach((details) => {
      details.addEventListener('toggle', () => {
        if (!details.open) return;
        items.forEach((other) => {
          if (other !== details) other.open = false;
        });
      });
    });
  }

  if (block.classList.contains('open-first') && items[0]) items[0].open = true;

  block.replaceChildren(...items);
}
