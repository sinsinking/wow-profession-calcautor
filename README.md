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
  "icon": "inv_potion_41.jpg",
  "category": "Flasks",
  "status": "confirmed",
  "skill": 300,
  "description": "Up to +150 spell damage for 2 hours.",
  "i18n": { "zh-Hant": { "name": "超級能量精煉藥水", "description": "法術傷害最多提高150點，持續2小時。" } },
  "requires": "Alchemy Lab",
  "yield": 1,
  "source": { "label": "Where the numbers came from", "url": "https://example.com" },
  "materials": [{ "name": "Black Lotus", "quantity": 1 }]
}
```

`id`, `name`, `status` and `materials` are required. Material quantities are per craft. `yield` is the number of items one craft makes and defaults to 1. Materials with the same `name` are combined, including across professions, so spell each one the same way everywhere.

Set `status` to `"confirmed"` only for verified WoW Forever recipes. Use `"example"` otherwise; the app labels those recipes as example data.

A profession can also have a `"levelingRoute"` with a `name` and `steps` such as `{ "recipe": "enchant-bracer-strength", "from": 200, "to": 220, "crafts": 27 }`. The item list shows it as a collapsible group, and each of those recipes shows its skill range and estimated number of crafts.

## Icons

Put icon images in `public/icons/` and refer to them by file name, so the site never loads images from elsewhere.

- A recipe names its icon with `"icon": "inv_potion_41.jpg"`.
- A profession maps material names to icons with `"materialIcons": { "Black Lotus": "inv_misc_herb_blacklotus.jpg" }`.

When an icon is missing or fails to load, the app draws a simple one. For that fallback, a profession can map categories to shapes with `"icons": { "Flasks": "flask" }` (`flask`, `potion` or `gem`, the default) and a recipe can set `"color": "#b58cff"`.

The logo and favicon are `public/favicon.jpg`.

## Translations

Keep `name` and the other base fields in English. Add Traditional Chinese under an optional `"i18n": { "zh-Hant": { ... } }` object:

- On a recipe: `name`, `description` and `sourceUrl`.
- On a profession: `name`, plus maps from the English text for `categories` (including the `levelingRoute` name), `requires`, `sources` (keyed by `source.label`) and `materials`.

Anything without a translation is shown in English. Only add item and material names confirmed from a reliable source. Interface text lives in `src/i18n.js`.

## Data sources

The Alchemy recipes were checked on 30 December 2026 against two databases built from the WoW Forever client, and both agreed on every material and amount:

- [The Forever Era](https://theforeverera.com/en/recipes/alchemy/) (client build 1.60.1.71542)
- [ForeverDB](https://foreverdb.net/profession/alchemy) (client build 1.60.1.71619)

Elixir of the Mongoose and Flask of Petrification were also checked against Endgame Tools and the client's `SpellReagents` table. Flask of Petrification's Philosopher's Stone requirement comes from ForeverDB, Endgame Tools and the client's `SpellTotems` table.

The Traditional Chinese names come from [The Forever Era's zh-tw pages](https://theforeverera.com/zh-tw/recipes/alchemy/), which use the client's official names, and match [Endgame Tools](https://endgametools.com/zh-TW/wow-forever/professions/alchemy).

The icons are the ones The Forever Era shows on the same recipe pages, downloaded from `wow.zamimg.com`. The logo is `trade_alchemy.jpg`, the icon on its [recipes page](https://theforeverera.com/en/recipes/).

### Enchanting

`enchanting.json` holds 108 recipes: every enchant learned at 290 or above (except one noted below), the highest-tier enchants learned a little earlier, all five necklace enchants, the 23 recipes of [The Forever Era's 1–300 leveling route](https://theforeverera.com/en/guides/professions/enchanting/#route), two alternatives from [ForeverDB's route](https://foreverdb.net/profession/enchanting/leveling), all wizard and mana oils, all five runed rods, three reagents and five wands. WoW Forever has no ring enchants.

They were checked on 30 December 2026 against [The Forever Era](https://theforeverera.com/en/recipes/enchanting/), [ForeverDB](https://foreverdb.net/profession/enchanting), [Endgame Tools](https://endgametools.com/en/wow-forever/professions/enchanting) and the client's `SpellReagents` table. All agreed on every material and amount. 34 of these recipes use different materials or amounts than in Classic.

- Traditional Chinese names and categories match between The Forever Era, Endgame Tools and the zhTW client. The client has no Chinese name for Enchant 2H Weapon - Mighty Healing Power and Mighty Spell Power, so those two keep their English names. Enchant 2H Weapon - Strength is left out: it has no Chinese name and no known source.
- Icons match between The Forever Era, Endgame Tools and the client. Nearly every enchant shares `spell_holy_greaterheal.jpg` in game.
- Required rods come from ForeverDB, Endgame Tools and the client's `SpellTotems` table. Effect text comes from Endgame Tools and matches ForeverDB.
- `skill` is set only where two sources agree. The client omits it for trainer recipes, so 12 recipes have none.
- The leveling route's ranges and craft estimates are The Forever Era's.

## Deployment

The site is hosted on GitHub Pages at <https://sinsinking.github.io/wow-profession-calcautor/>. Every push to `main` runs the tests, builds the app and deploys it through `.github/workflows/deploy.yml`.

The first deployment needs **Settings → Pages → Source** set to **GitHub Actions**. After that, run the **Deploy to GitHub Pages** workflow from the Actions tab.

`vite.config.js` sets the base path to `/wow-profession-calcautor/`. Update it if the repository is renamed.
