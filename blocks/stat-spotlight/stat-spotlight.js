import { moveInstrumentation } from '../../scripts/scripts.js';

const isLinkOnly = (cell) => {
  const link = cell?.querySelector('a');
  return !!link && cell.textContent.trim() === link.textContent.trim();
};

/**
 * Turns a link cell into a button wrapper with the given button style.
 * @param {Element} cell link cell
 * @param {string} style "primary" or "secondary"
 * @returns {Element|null} the button wrapper, or null if the cell has no link
 */
function buildButton(cell, style) {
  const a = cell?.querySelector('a[href]');
  if (!a) return null;
  const wrapper = document.createElement('p');
  wrapper.className = 'button-wrapper';
  moveInstrumentation(cell, wrapper);
  a.classList.remove('primary', 'secondary', 'accent');
  a.classList.add('button', style);
  wrapper.append(a);
  return wrapper;
}

/**
 * Builds one stat list item from an item row.
 * @param {Element} row item row: value | label
 * @returns {Element} list item
 */
function buildStat(row) {
  const [valueCell, labelCell] = row.children;
  const li = document.createElement('li');
  li.className = 'stat-spotlight-stat';
  moveInstrumentation(row, li);

  if (valueCell?.textContent.trim()) {
    const value = document.createElement('p');
    value.className = 'stat-spotlight-value';
    moveInstrumentation(valueCell, value);
    value.textContent = valueCell.textContent.trim();
    li.append(value);
  }
  if (labelCell?.textContent.trim()) {
    labelCell.className = 'stat-spotlight-label';
    li.append(labelCell);
  }
  return li;
}

/**
 * Stat spotlight block: a grey panel with copy and two buttons on the left
 * and a vertical list of key figures on the right.
 * Block rows (single cell each): text | primary link | secondary link
 * Item rows (by position): value | label
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const content = document.createElement('div');
  content.className = 'stat-spotlight-content';

  const actions = document.createElement('div');
  actions.className = 'stat-spotlight-actions';

  const stats = document.createElement('ul');
  stats.className = 'stat-spotlight-stats';

  const fieldCells = [];
  [...block.children].forEach((row) => {
    if (row.children.length >= 2) {
      stats.append(buildStat(row));
    } else if (row.firstElementChild) {
      fieldCells.push(row.firstElementChild);
    }
  });

  let textCell;
  let primaryCell;
  let secondaryCell;
  if (fieldCells.length === 3) {
    // Universal Editor emits every block field: text | primary link | secondary link
    [textCell, primaryCell, secondaryCell] = fieldCells;
  } else {
    const links = fieldCells.filter(isLinkOnly);
    [primaryCell, secondaryCell] = links;
    textCell = fieldCells.find((cell) => !links.includes(cell));
  }

  if (textCell?.textContent.trim()) {
    textCell.className = 'stat-spotlight-text';
    content.append(textCell);
  }

  const primary = buildButton(primaryCell, 'primary');
  const secondary = buildButton(secondaryCell, 'secondary');
  if (primary) actions.append(primary);
  if (secondary) actions.append(secondary);
  if (actions.children.length) content.append(actions);

  block.replaceChildren(content);
  if (stats.children.length) block.append(stats);
}
