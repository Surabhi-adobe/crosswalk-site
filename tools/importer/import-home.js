/* eslint-disable */
/* global WebImporter */

import tabsContentParser from './parsers/tabs-content.js';
import heroBannerParser from './parsers/hero-banner.js';
import columnIconParser from './parsers/column-icon.js';
import cardsProductParser from './parsers/cards-product.js';
import statSpotlightParser from './parsers/stat-spotlight.js';
import cleanupTransformer from './transformers/jackson-cleanup.js';
import sectionsTransformer from './transformers/jackson-sections.js';

const PAGE_TEMPLATE = {
  "name": "home",
  "urls": [
    "https://www.jackson.com/"
  ],
  "representativeUrl": "https://www.jackson.com/",
  "description": "Jackson.com homepage: tabbed hero, spotlight, media highlight, icon cards, stat spotlight, promo cards and legal disclosures",
  "urlPattern": "/",
  "blocks": [
    {
      "name": "tabs-content",
      "instances": [
        ".hero-space.v3",
        ".hero-space"
      ]
    },
    {
      "name": "hero-banner",
      "instances": [
        ".spotlight"
      ]
    },
    {
      "name": "column-icon",
      "instances": [
        ".comparison-highlight-layout"
      ]
    },
    {
      "name": "cards-product",
      "instances": [
        ".cta-icon-card-wrapper",
        ".promo-card-wrapper"
      ]
    },
    {
      "name": "stat-spotlight",
      "instances": [
        ".stat-spotlight"
      ]
    }
  ],
  "sections": [
    {
      "id": "section-1",
      "name": "Hero tabs",
      "selector": [
        ".content-wrapper > .hero-space.v3",
        ".hero-space"
      ],
      "style": null,
      "blocks": [
        "tabs-content"
      ],
      "defaultContent": []
    },
    {
      "id": "section-2",
      "name": "Spotlight",
      "selector": [
        ".content-wrapper > .background-container:has(.spotlight)"
      ],
      "style": null,
      "blocks": [
        "hero-banner"
      ],
      "defaultContent": []
    },
    {
      "id": "section-3",
      "name": "Annuity media highlight",
      "selector": [
        ".content-wrapper > .background-container:has(.comparison-highlight-layout)"
      ],
      "style": null,
      "blocks": [
        "column-icon"
      ],
      "defaultContent": []
    },
    {
      "id": "section-4",
      "name": "Disclosure (annuities)",
      "selector": [
        ".content-wrapper > .background-container + .disclosure"
      ],
      "style": "disclosure",
      "blocks": [],
      "defaultContent": [
        ".disclosure .content-area > p"
      ]
    },
    {
      "id": "section-5",
      "name": "Retirement planning resources",
      "selector": [
        ".content-wrapper > .layout-container:has(.cta-icon-card)"
      ],
      "style": null,
      "blocks": [
        "cards-product"
      ],
      "defaultContent": [
        ".layout-container > .content-area > h3"
      ]
    },
    {
      "id": "section-6",
      "name": "The Jackson difference",
      "selector": [
        ".content-wrapper > .background-container:has(.stat-spotlight)"
      ],
      "style": null,
      "blocks": [
        "stat-spotlight"
      ],
      "defaultContent": []
    },
    {
      "id": "section-7",
      "name": "Additional resources",
      "selector": [
        ".content-wrapper > .layout-container:has(.promo-card)"
      ],
      "style": null,
      "blocks": [
        "cards-product"
      ],
      "defaultContent": [
        ".layout-container > .content-area > h3"
      ]
    },
    {
      "id": "section-8",
      "name": "Disclosure (footnotes)",
      "selector": [
        ".content-wrapper > .layout-container + .disclosure"
      ],
      "style": "disclosure",
      "blocks": [],
      "defaultContent": [
        ".disclosure .content-area > p"
      ]
    },
    {
      "id": "section-9",
      "name": "Disclosure (legal)",
      "selector": [
        ".content-wrapper > .disclosure + .disclosure"
      ],
      "style": "disclosure",
      "blocks": [],
      "defaultContent": [
        ".disclosure .content-area > p"
      ]
    }
  ]
};

const parsers = {
  'tabs-content': tabsContentParser,
  'hero-banner': heroBannerParser,
  'column-icon': columnIconParser,
  'cards-product': cardsProductParser,
  'stat-spotlight': statSpotlightParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (jackson-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
