# cards-product

Custom **cards** block. Responsive grid (1/2/3 columns) of feature cards with icon/image, title, description and optional link.

## Authoring

Model: `cards-product-item` (container block, one item per card)

| Cards Product |  |  |  |
| --- | --- | --- | --- |
| icon/image | title | description | link |

## Supported variations

| Class | Label |
| --- | --- |
| `centered` | Centered |
| `icon` | Icon: centered icon cards separated by thin vertical dividers, arrow link CTA |
| `promo` | Promo: photo on top, dark plum body, filled button pinned to the bottom |

Icon and Promo lay out 1 column below 900px, 2 + 1 (third centered) from 900px and 3 across from 1200px.

## Universal Editor fields

- Block: **Style** (multiselect: Centered, Icon, Promo)
- Cards Product Item: **Icon / Image**, **Image Alt Text**, **Title**, **Description** (richtext), **Link**, **Link Text**
