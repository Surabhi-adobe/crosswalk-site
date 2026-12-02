# tabs-content

Custom **tabs** block. One shared background image with a white content panel per tab and a tab bar under the image. Implements the WAI-ARIA tabs pattern (tablist/tab/tabpanel, roving tabindex, Arrow Left/Right, Home, End).

## Authoring

Model: `tabs-content` (container block) with one `tabs-content-item` per tab

| Tabs Content |  |  |  |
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
- Tabs Content Item: **Tab Label** (richtext), **Title**, **Description** (richtext), **Link**, **Link Text**
