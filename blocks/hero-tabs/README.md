# hero-tabs

Custom **tabs** block. One shared background image with a white content panel per tab and a tab bar under the image. Implements the WAI-ARIA tabs pattern (tablist/tab/tabpanel, roving tabindex, Arrow Left/Right, Home, End).

## Authoring

Model: `hero-tabs` (container block) with one `hero-tabs-item` per tab

| Hero Tabs |  |  |  |
| --- | --- | --- | --- |
| background image |  |  |  |
| label | title | description | link |

- The title renders as the panel `h1`.
- The label keeps inline formatting such as superscript marks.
- With a single item the tab bar is hidden.

## Supported variations

No variations.

## Universal Editor fields

- Block: **Background Image**, **Image Alt Text**
- Hero Tabs Item: **Tab Label** (richtext), **Title**, **Description** (richtext), **Link**, **Link Text**
