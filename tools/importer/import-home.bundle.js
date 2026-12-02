/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-home.js
  var import_home_exports = {};
  __export(import_home_exports, {
    default: () => import_home_default
  });

  // tools/importer/parsers/tabs-content.js
  function hint(frag, name, document) {
    frag.appendChild(document.createComment(` field:${name} `));
  }
  function cleanText(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse(element, { document }) {
    const cells = [];
    const imageFrag = document.createDocumentFragment();
    const bgImg = element.querySelector(".background img");
    if (bgImg) {
      hint(imageFrag, "image", document);
      bgImg.setAttribute("alt", cleanText(bgImg.getAttribute("alt")));
      imageFrag.appendChild(bgImg);
    }
    cells.push([imageFrag]);
    let tabs = Array.from(element.querySelectorAll('li[role="tab"]'));
    if (!tabs.length) tabs = Array.from(element.querySelectorAll(".tab-container li"));
    const panels = Array.from(element.querySelectorAll(".tab-content"));
    const findPanel = (tab, index) => {
      const key = tab.getAttribute("aria-controls") || tab.getAttribute("id");
      if (key) {
        const match = panels.find((p) => p.getAttribute("id") === key);
        if (match) return match;
      }
      return panels[index] || null;
    };
    const count = Math.max(tabs.length, panels.length);
    for (let i = 0; i < count; i += 1) {
      const tab = tabs[i] || null;
      const panel = tab ? findPanel(tab, i) : panels[i];
      const wide = panel ? panel.querySelector(".wide") || panel : null;
      const labelFrag = document.createDocumentFragment();
      if (tab && cleanText(tab.textContent)) {
        hint(labelFrag, "label", document);
        const p = document.createElement("p");
        p.innerHTML = tab.innerHTML.trim();
        labelFrag.appendChild(p);
      }
      const titleFrag = document.createDocumentFragment();
      const headline = wide ? wide.querySelector("h1.headline, .headline") : null;
      const titleText = headline ? cleanText(headline.textContent) : "";
      if (titleText) {
        hint(titleFrag, "title", document);
        titleFrag.appendChild(document.createTextNode(titleText));
      }
      const descFrag = document.createDocumentFragment();
      const desc = wide ? wide.querySelector(".description") : null;
      if (desc && cleanText(desc.textContent)) {
        hint(descFrag, "description", document);
        const blocks = Array.from(desc.children).filter((c) => cleanText(c.textContent));
        if (blocks.length) {
          blocks.forEach((c) => descFrag.appendChild(c));
        } else {
          const p = document.createElement("p");
          p.innerHTML = desc.innerHTML.trim();
          descFrag.appendChild(p);
        }
      }
      const linkFrag = document.createDocumentFragment();
      const cta = wide ? wide.querySelector("a.cta-arrow-button, a[href]") : null;
      if (cta && cta.getAttribute("href")) {
        hint(linkFrag, "link", document);
        const a = document.createElement("a");
        a.setAttribute("href", cta.getAttribute("href"));
        a.textContent = cleanText(cta.textContent);
        linkFrag.appendChild(a);
      }
      cells.push([labelFrag, titleFrag, descFrag, linkFrag]);
    }
    const block = WebImporter.Blocks.createBlock(document, { name: "tabs-content", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/hero-banner.js
  function hint2(frag, name, document) {
    frag.appendChild(document.createComment(` field:${name} `));
  }
  function cleanText2(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function bgUrl(el, document) {
    const fromStyle = (value) => {
      const m = /url\((['"]?)(.*?)\1\)/.exec(value || "");
      return m && m[2] ? m[2] : null;
    };
    let url = fromStyle(el.style && el.style.backgroundImage);
    if (!url) {
      try {
        const view = document.defaultView || (typeof window !== "undefined" ? window : null);
        if (view && view.getComputedStyle) url = fromStyle(view.getComputedStyle(el).backgroundImage);
      } catch (e) {
      }
    }
    return url;
  }
  function findBackgroundImage(element, document) {
    let ancestor = element.closest(".contents");
    if (!ancestor) {
      ancestor = element.parentElement;
      while (ancestor && !Array.from(ancestor.classList).some((c) => c.startsWith("bg-image-"))) {
        ancestor = ancestor.parentElement;
      }
    }
    if (!ancestor) return null;
    const img = Array.from(ancestor.children).find((c) => c.tagName === "IMG");
    if (img) return img;
    const url = bgUrl(ancestor, document);
    if (!url) return null;
    ancestor.style.backgroundImage = "none";
    const created = document.createElement("img");
    created.setAttribute("src", url);
    created.setAttribute("alt", "");
    return created;
  }
  function parse2(element, { document }) {
    const cells = [];
    const imageFrag = document.createDocumentFragment();
    const img = findBackgroundImage(element, document);
    if (img) {
      hint2(imageFrag, "image", document);
      img.setAttribute("alt", cleanText2(img.getAttribute("alt")));
      imageFrag.appendChild(img);
    }
    cells.push([imageFrag]);
    const textFrag = document.createDocumentFragment();
    const header = element.querySelector(".header") || element;
    const heading = header.querySelector("h1, h2, h3, h4, h5, h6");
    const paragraphs = Array.from(header.querySelectorAll("p")).filter((p) => cleanText2(p.textContent));
    if (heading && cleanText2(heading.textContent) || paragraphs.length) {
      hint2(textFrag, "text", document);
      if (heading && cleanText2(heading.textContent)) {
        const h = document.createElement(heading.tagName.toLowerCase());
        h.textContent = cleanText2(heading.textContent);
        textFrag.appendChild(h);
      }
      paragraphs.forEach((p) => textFrag.appendChild(p));
    }
    cells.push([textFrag]);
    const linkFrag = document.createDocumentFragment();
    const cta = element.querySelector(".action a[href]") || element.querySelector("a.primary-cta-button[href]");
    if (cta) {
      hint2(linkFrag, "link", document);
      const a = document.createElement("a");
      a.setAttribute("href", cta.getAttribute("href"));
      a.textContent = cleanText2(cta.textContent);
      linkFrag.appendChild(a);
    }
    cells.push([linkFrag]);
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-banner", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/column-icon.js
  function hint3(frag, name, document) {
    frag.appendChild(document.createComment(` field:${name} `));
  }
  function cleanText3(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse3(element, { document }) {
    const cells = [];
    const main = element.querySelector(".main-content") || element;
    const textFrag = document.createDocumentFragment();
    const heading = main.querySelector(".title h1, .title h2, .title h3, h2");
    const desc = main.querySelector(".description");
    const descNodes = desc ? Array.from(desc.children).filter((c) => cleanText3(c.textContent)) : [];
    if (heading && cleanText3(heading.textContent) || descNodes.length) {
      hint3(textFrag, "text", document);
      if (heading && cleanText3(heading.textContent)) {
        const h = document.createElement(heading.tagName.toLowerCase());
        h.textContent = cleanText3(heading.textContent);
        textFrag.appendChild(h);
      }
      descNodes.forEach((n) => textFrag.appendChild(n));
    }
    cells.push([textFrag]);
    const linkFrag = document.createDocumentFragment();
    const cta = main.querySelector("a.cta-arrow-button[href]") || main.querySelector(".small-links a[href]");
    if (cta) {
      hint3(linkFrag, "link", document);
      const a = document.createElement("a");
      a.setAttribute("href", cta.getAttribute("href"));
      a.textContent = cleanText3(cta.textContent);
      linkFrag.appendChild(a);
    }
    cells.push([linkFrag]);
    const imageFrag = document.createDocumentFragment();
    const img = element.querySelector(".secondary-content img");
    if (img) {
      hint3(imageFrag, "image", document);
      img.setAttribute("alt", cleanText3(img.getAttribute("alt")));
      imageFrag.appendChild(img);
    }
    cells.push([imageFrag]);
    const block = WebImporter.Blocks.createBlock(document, { name: "column-icon", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-product.js
  function hint4(frag, name, document) {
    frag.appendChild(document.createComment(` field:${name} `));
  }
  function cleanText4(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse4(element, { document }) {
    const isPromo = element.classList.contains("promo-card-wrapper") || !!element.querySelector(".promo-card");
    const option = isPromo ? "promo" : "icon";
    const cardSelector = isPromo ? ".promo-card" : ".cta-icon-card";
    const cells = [];
    const cards = Array.from(element.querySelectorAll(cardSelector));
    cards.forEach((card) => {
      const imageFrag = document.createDocumentFragment();
      const img = card.querySelector(".icon-image img, .promo-image img") || card.querySelector("img");
      if (img) {
        hint4(imageFrag, "image", document);
        img.setAttribute("alt", cleanText4(img.getAttribute("alt")));
        imageFrag.appendChild(img);
      }
      const titleFrag = document.createDocumentFragment();
      const titleEl = card.querySelector(".card-content .title") || card.querySelector(".title");
      const titleText = titleEl ? cleanText4(titleEl.textContent) : "";
      if (titleText) {
        hint4(titleFrag, "title", document);
        titleFrag.appendChild(document.createTextNode(titleText));
      }
      const descFrag = document.createDocumentFragment();
      const desc = card.querySelector(".card-content .description") || card.querySelector(".description");
      if (desc && cleanText4(desc.textContent)) {
        hint4(descFrag, "description", document);
        const blocks = Array.from(desc.children).filter((c) => cleanText4(c.textContent));
        if (blocks.length) {
          blocks.forEach((c) => descFrag.appendChild(c));
        } else {
          const p = document.createElement("p");
          p.innerHTML = desc.innerHTML.trim();
          descFrag.appendChild(p);
        }
      }
      const linkFrag = document.createDocumentFragment();
      const cta = card.querySelector("a.cta-arrow-button[href], a.primary-cta-button[href]") || card.querySelector("a[href]");
      if (cta) {
        hint4(linkFrag, "link", document);
        const a = document.createElement("a");
        a.setAttribute("href", cta.getAttribute("href"));
        a.textContent = cleanText4(cta.textContent);
        linkFrag.appendChild(a);
      }
      cells.push([imageFrag, titleFrag, descFrag, linkFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: `cards-product (${option})`, cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/stat-spotlight.js
  function hint5(frag, name, document) {
    frag.appendChild(document.createComment(` field:${name} `));
  }
  function cleanText5(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function unwrapSpans(root) {
    Array.from(root.querySelectorAll("span")).reverse().forEach((span) => {
      span.replaceWith(...Array.from(span.childNodes));
    });
    Array.from(root.querySelectorAll("sup")).forEach((sup) => {
      if (!cleanText5(sup.textContent)) sup.remove();
    });
    return root;
  }
  function richParagraph(p, document) {
    const out = document.createElement("p");
    out.innerHTML = unwrapSpans(p.cloneNode(true)).innerHTML.replace(/\s+/g, " ").trim();
    return out;
  }
  function linkCell(anchor, name, document) {
    const frag = document.createDocumentFragment();
    if (anchor && anchor.getAttribute("href")) {
      hint5(frag, name, document);
      const a = document.createElement("a");
      a.setAttribute("href", anchor.getAttribute("href"));
      a.textContent = cleanText5(anchor.textContent);
      frag.appendChild(a);
    }
    return frag;
  }
  function parse5(element, { document }) {
    const cells = [];
    const content = element.querySelector(".stat-spotlight-content") || element;
    const textFrag = document.createDocumentFragment();
    const heading = content.querySelector("h1, h2, h3");
    const paragraphs = Array.from(content.querySelectorAll(".description p")).filter((p) => cleanText5(p.textContent));
    if (heading && cleanText5(heading.textContent) || paragraphs.length) {
      hint5(textFrag, "text", document);
      if (heading && cleanText5(heading.textContent)) {
        const h = document.createElement(heading.tagName.toLowerCase());
        h.textContent = cleanText5(heading.textContent);
        textFrag.appendChild(h);
      }
      paragraphs.forEach((p) => textFrag.appendChild(richParagraph(p, document)));
    }
    cells.push([textFrag]);
    const actions = content.querySelector(".action") || content;
    const primary = actions.querySelector("a.primary-cta-button[href]");
    const secondary = actions.querySelector("a.secondary-cta-button[href]");
    const others = Array.from(actions.querySelectorAll("a[href]")).filter((a) => a !== primary && a !== secondary);
    const primaryLink = primary || others.shift() || null;
    const secondaryLink = secondary || others.shift() || null;
    cells.push([linkCell(primaryLink, "primaryLink", document)]);
    cells.push([linkCell(secondaryLink, "secondaryLink", document)]);
    const statsRoot = element.querySelector(".stats-container") || element;
    const headers = Array.from(statsRoot.querySelectorAll(".stat-header"));
    const descriptions = Array.from(statsRoot.querySelectorAll(".stat-description"));
    const count = Math.max(headers.length, descriptions.length);
    for (let i = 0; i < count; i += 1) {
      const valueFrag = document.createDocumentFragment();
      const header = headers[i];
      const valueText = header ? cleanText5((header.querySelector("h1, h2, h3, h4, h5, h6") || header).textContent) : "";
      if (valueText) {
        hint5(valueFrag, "value", document);
        valueFrag.appendChild(document.createTextNode(valueText));
      }
      const labelFrag = document.createDocumentFragment();
      const description = descriptions[i];
      if (description && cleanText5(description.textContent)) {
        hint5(labelFrag, "label", document);
        const ps = Array.from(description.querySelectorAll("p")).filter((p) => cleanText5(p.textContent));
        if (ps.length) {
          ps.forEach((p) => labelFrag.appendChild(richParagraph(p, document)));
        } else {
          const p = document.createElement("p");
          p.innerHTML = description.innerHTML;
          labelFrag.appendChild(richParagraph(p, document));
        }
      }
      cells.push([valueFrag, labelFrag]);
    }
    const block = WebImporter.Blocks.createBlock(document, { name: "stat-spotlight", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/jackson-cleanup.js
  function removeAll(root, selectors) {
    selectors.forEach((sel) => {
      root.querySelectorAll(sel).forEach((el) => el.remove());
    });
  }
  function isEmpty(el) {
    return !el.textContent.trim() && !el.querySelector("img, picture, video, iframe, a");
  }
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      const doc = element.ownerDocument || element;
      element.querySelectorAll(".experiencefragment").forEach((xf) => {
        if (xf.querySelector(".masthead, .masthead__primary, .site-selector-bar")) xf.remove();
      });
      removeAll(element, [
        ".masthead",
        ".masthead__primary",
        ".masthead__site-selector-bar"
      ]);
      element.querySelectorAll(".experiencefragment").forEach((xf) => {
        if (xf.querySelector("footer.global-footer-wrapper, .global-footer")) xf.remove();
      });
      removeAll(element, [
        "footer.global-footer-wrapper",
        ".global-footer"
      ]);
      element.querySelectorAll(".experiencefragment").forEach((xf) => {
        if (isEmpty(xf)) xf.remove();
      });
      removeAll(element, [
        ".toggle-container",
        "form.toggle-container__form"
      ]);
      removeAll(element, [
        "#onetrust-consent-sdk",
        ".QSIFeedbackButton",
        "#QSIFeedbackButton-target-container",
        "#ZN_bgspWl9PRdHwCGN",
        ".session-timeout-panel",
        "#background-mask"
      ]);
      removeAll(element, [
        "iframe",
        '[id^="batBeacon"]',
        'img[src*="bat.bing.com"]',
        'img[src*="demdex.net"]',
        'img[src*="facebook.com/tr"]',
        'img[width="1"][height="1"]'
      ]);
      element.querySelectorAll(".promo-area").forEach((el) => {
        if (isEmpty(el)) el.remove();
      });
      removeAll(element, ["script", "style", "noscript", "link"]);
      const walker = doc.createTreeWalker(
        element,
        128
        /* NodeFilter.SHOW_COMMENT */
      );
      const comments = [];
      while (walker.nextNode()) comments.push(walker.currentNode);
      comments.forEach((c) => c.remove());
    }
    if (hookName === "afterTransform") {
      removeAll(element, ["script", "style", "noscript", "link", "iframe"]);
      element.querySelectorAll("[onclick], [onload]").forEach((el) => {
        el.removeAttribute("onclick");
        el.removeAttribute("onload");
      });
    }
  }

  // tools/importer/transformers/jackson-sections.js
  var MARKER = "data-excat-section-id";
  var FIRST_MARKER = "data-excat-first-section";
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
      }
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && Array.isArray(template.sections) ? template.sections : [];
    if (sections.length < 2) return;
    const document = payload && payload.document || element.ownerDocument;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionElement(element, section);
        if (!el || !el.parentNode) continue;
        if (i > 0) {
          const hr = document.createElement("hr");
          if (section.style) hr.setAttribute(MARKER, section.id);
          el.parentNode.insertBefore(hr, el);
        } else if (section.style) {
          const hr = document.createElement("hr");
          hr.setAttribute(MARKER, section.id);
          hr.setAttribute(FIRST_MARKER, "true");
          el.parentNode.insertBefore(hr, el);
        }
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (!section.style) continue;
        const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
        let anchor = null;
        if (marker) {
          anchor = marker;
          let next = anchor.nextElementSibling;
          while (next && next.tagName !== "HR") {
            anchor = next;
            next = anchor.nextElementSibling;
          }
        } else {
          anchor = findSectionElement(element, section);
        }
        if (!anchor || !anchor.parentNode) continue;
        const metadata = WebImporter.Blocks.createBlock(document, {
          name: "Section Metadata",
          cells: { style: section.style }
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

  // tools/importer/import-home.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "tabs-content": parse,
    "hero-banner": parse2,
    "column-icon": parse3,
    "cards-product": parse4,
    "stat-spotlight": parse5
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_home_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      WebImporter.rules.createMetadata(main, document);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_home_exports);
})();
