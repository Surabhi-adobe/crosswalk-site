# product-line-card

Custom **cards** block. Grid (1 column on mobile/tablet, 2 columns above 900px) of sand-coloured product-line teasers: serif title with a red underline, description, and an arrow CTA pinned to the card bottom. Modelled on the product-line cards of https://www.jackson.com/annuities.html.

## Authoring

Model: `product-line-card-item` (container block, one item per product line)

| Product Line Card |  |  |
| --- | --- | --- |
| title | description | link |

- **title**: plain text (rendered as an `h3`; an authored heading keeps its level).
- **description**: richtext (paragraphs, superscripts, lists).
- **link**: a single link; its text becomes the uppercase CTA label.

Rows with fewer cells are matched by content: a heading cell is the title and a trailing link-only cell the CTA.

## Supported variations

| Variation | Option class | Authored as |
| --- | --- | --- |
| Compact | `compact` | Product Line Card (compact) |

### Compact

Modelled on the `.product-line-card.v1` cards of the jackson.com financial-professional pages (e.g. https://www.jackson.com/financial-professional/annuity-products.html, the retirement research reports).

- White cards, 318px wide, in a wrapping left-aligned row with 24px gaps: 4 per row at 1440px and wider, 2-3 on tablet, a single centred 318px column at 768px and below.
- Bold sans-serif title (22px, 20px on mobile) and a 16px description (clamped to three lines on mobile); a red circled arrow sits in the top-right corner.
- The **whole card is one link** to the item's Link; no CTA label is shown. Link Title (or Link Text, when set) becomes the link's accessible name (`aria-label`).
- Links to other sites or to PDFs open in a new tab (`target="_blank" rel="noopener"`).
- Hover/focus: an 8px dark-red left border appears and the arrow darkens.
- Items without a link render as a plain (non-linked) card.
- Place the block in a coloured section (e.g. section style **Highlight**) so the white cards stand out, as on the source.

Same fields as the default; only the block's **Style** changes.

## Universal Editor fields

- Product Line Card (block): **Style** (multiselect `classes`): Compact
- Product Line Card Item: **Title**, **Description** (richtext), **Link**, **Link Text**, **Link Title** (used as the link's accessible name, e.g. "go to variable annuities webpage")
