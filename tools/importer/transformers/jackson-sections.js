/* eslint-disable */
/* global WebImporter */

/**
 * Jackson.com sections transformer.
 *
 * beforeTransform: inserts <hr> section breaks before every non-first section
 * (while the original section elements still exist). Styled sections get a
 * temporary data-excat-section-id marker on their <hr>; a styled first section
 * gets a temporary marked <hr> that is removed again in afterTransform.
 *
 * afterTransform: appends a Section Metadata block (style) at the end of every
 * styled section, then strips the temporary markers.
 *
 * Section content (e.g. disclosure text with <b>, <sup>, .index spans and
 * links) is never modified here.
 */

const MARKER = 'data-excat-section-id';
const FIRST_MARKER = 'data-excat-first-section';

function findSectionElement(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (const sel of selectors) {
    if (!sel) continue;
    try {
      const el = root.querySelector(sel);
      if (el) return el;
    } catch (e) {
      // invalid selector in this DOM implementation; try the next one
    }
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = template && Array.isArray(template.sections) ? template.sections : [];
  if (sections.length < 2) return;

  const document = (payload && payload.document) || element.ownerDocument;

  if (hookName === 'beforeTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = findSectionElement(element, section);
      if (!el || !el.parentNode) continue;

      if (i > 0) {
        const hr = document.createElement('hr');
        if (section.style) hr.setAttribute(MARKER, section.id);
        el.parentNode.insertBefore(hr, el);
      } else if (section.style) {
        const hr = document.createElement('hr');
        hr.setAttribute(MARKER, section.id);
        hr.setAttribute(FIRST_MARKER, 'true');
        el.parentNode.insertBefore(hr, el);
      }
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (!section.style) continue;

      const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
      let anchor = null;

      if (marker) {
        // Section end = last sibling before the next <hr> section break.
        anchor = marker;
        let next = anchor.nextElementSibling;
        while (next && next.tagName !== 'HR') {
          anchor = next;
          next = anchor.nextElementSibling;
        }
      } else {
        anchor = findSectionElement(element, section);
      }
      if (!anchor || !anchor.parentNode) continue;

      const metadata = WebImporter.Blocks.createBlock(document, {
        name: 'Section Metadata',
        cells: { style: section.style },
      });
      anchor.parentNode.insertBefore(metadata, anchor.nextSibling);
    }

    element.querySelectorAll(`hr[${MARKER}]`).forEach((hr) => {
      if (hr.hasAttribute(FIRST_MARKER)) {
        hr.remove();
      } else {
        hr.removeAttribute(MARKER);
      }
    });
  }
}
