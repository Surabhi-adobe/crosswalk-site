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

No variations.

## Universal Editor fields

- Product Line Card Item: **Title**, **Description** (richtext), **Link**, **Link Text**, **Link Title** (used as the link's accessible name, e.g. "go to variable annuities webpage")
