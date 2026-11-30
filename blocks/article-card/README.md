# article-card

Custom **cards** block replicating the jackson.com "Article library" cards
(https://www.jackson.com/your-financial-future/educational-resources.html).

## Authoring

Model: `article-card-item` (container block, one item per article)

| Article Card |  |  |  |
| --- | --- | --- | --- |
| image | category + date | title | excerpt + card link |

- **Category** (e.g. "Article") renders as a plum badge on the image's top-left corner.
- **Date** renders right-aligned above the title.
- **Card Link** makes the whole card a single link; it is not shown as text.

## Supported variations

No variations.

## Universal Editor fields

- Article Card Item: **Image**, **Image Alt Text**, **Category**, **Date**, **Title**, **Excerpt** (richtext), **Card Link**
