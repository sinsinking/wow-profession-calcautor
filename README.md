# WoW Forever Profession Calculator

Pick a profession, select one or more items and set a quantity (number of crafts) for each to see the combined materials needed. Materials shared by several items are added together.

The app opens in Traditional Chinese and can be switched to English. The browser remembers the choice.

## Run

```sh
npm install
npm run dev     # local dev server
npm test        # calculation and data checks
npm run build   # production build in dist/
```

## Adding recipes and professions

Recipes live in `src/data/professions/`, one JSON file per profession.

- To add an item, append an entry to that file's `recipes` array.
- To add a profession, create a new file in the same shape and register it in `src/data/index.js`.

```json
{
  "id": "flask-of-supreme-power",
  "name": "Flask of Supreme Power",
  "category": "Flasks",
  "status": "confirmed",
  "skill": 300,
  "description": "Up to +150 spell damage for 2 hours.",
  "i18n": { "zh-Hant": { "name": "超級能量精煉藥水", "description": "法術傷害最多提高150點，持續2小時。" } },
  "color": "#b58cff",
  "requires": "Alchemy Lab",
  "yield": 1,
  "source": { "label": "Where the numbers came from", "url": "https://example.com" },
  "materials": [{ "name": "Black Lotus", "quantity": 1 }]
}
```

`id`, `name`, `status` and `materials` are required. Material quantities are per craft. `yield` is the number of items one craft makes and defaults to 1. Materials with the same `name` are combined, including across professions, so spell each one the same way everywhere.

Set `status` to `"confirmed"` only for verified WoW Forever recipes. Use `"example"` otherwise; the app labels those recipes as example data.

A profession can also map categories to icons with `"icons": { "Flasks": "flask" }`. Available icons are `flask`, `potion` and `gem` (the default).

## Translations

Keep `name` and the other base fields in English. Add Traditional Chinese under an optional `"i18n": { "zh-Hant": { ... } }` object:

- On a recipe: `name`, `description` and `sourceUrl`.
- On a profession: `name`, plus maps from the English text for `categories`, `requires`, `sources` (keyed by `source.label`) and `materials`.

Anything without a translation is shown in English. Only add item and material names confirmed from a reliable source. Interface text lives in `src/i18n.js`.

## Data sources

The Alchemy recipes were checked on 30 December 2026 against two databases built from the WoW Forever client, and both agreed on every material and amount:

- [The Forever Era](https://theforeverera.com/en/recipes/alchemy/) (client build 1.60.1.71542)
- [ForeverDB](https://foreverdb.net/profession/alchemy) (client build 1.60.1.71619)

The Traditional Chinese names come from [The Forever Era's zh-tw pages](https://theforeverera.com/zh-tw/recipes/alchemy/), which use the client's official names, and match [Endgame Tools](https://endgametools.com/zh-TW/wow-forever/professions/alchemy).

## Deployment

The site is hosted on GitHub Pages at <https://sinsinking.github.io/wow-profession-calcautor/>. Every push to `main` runs the tests, builds the app and deploys it through `.github/workflows/deploy.yml`.

The first deployment needs **Settings → Pages → Source** set to **GitHub Actions**. After that, run the **Deploy to GitHub Pages** workflow from the Actions tab.

`vite.config.js` sets the base path to `/wow-profession-calcautor/`. Update it if the repository is renamed.
