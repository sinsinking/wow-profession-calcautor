# WoW Forever Profession Calculator

Pick a profession, an item and a quantity (number of crafts) to see the materials needed.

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
  "color": "#b58cff",
  "requires": "Alchemy Lab",
  "yield": 1,
  "source": { "label": "Where the numbers came from", "url": "https://example.com" },
  "materials": [{ "name": "Black Lotus", "quantity": 1 }]
}
```

`id`, `name`, `status` and `materials` are required. Material quantities are per craft. `yield` is the number of items one craft makes and defaults to 1.

Set `status` to `"confirmed"` only for verified WoW Forever recipes. Use `"example"` otherwise; the app labels those recipes as example data.

A profession can also map categories to icons with `"icons": { "Flasks": "flask" }`. Available icons are `flask`, `potion` and `gem` (the default).

## Data sources

The Alchemy recipes were checked on 30 December 2026 against two databases built from the WoW Forever client, and both agreed on every material and amount:

- [The Forever Era](https://theforeverera.com/en/recipes/alchemy/) (client build 1.60.1.71542)
- [ForeverDB](https://foreverdb.net/profession/alchemy) (client build 1.60.1.71619)

## Deployment

The site is hosted on GitHub Pages at <https://sinsinking.github.io/wow-profession-calcautor/>. Every push to `main` runs the tests, builds the app and deploys it through `.github/workflows/deploy.yml`.

The first deployment needs **Settings → Pages → Source** set to **GitHub Actions**. After that, run the **Deploy to GitHub Pages** workflow from the Actions tab.

`vite.config.js` sets the base path to `/wow-profession-calcautor/`. Update it if the repository is renamed.
