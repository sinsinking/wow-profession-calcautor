import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { professions } from '../src/data/index.js';
import { filterRecipes, formatShoppingList } from '../src/calculator.js';
import { LANGUAGES, STORAGE_KEY, STRINGS, createLocalizer, loadLanguage, saveLanguage } from '../src/i18n.js';

const alchemy = professions.find((p) => p.id === 'alchemy');
const flask = alchemy.recipes.find((r) => r.id === 'flask-of-supreme-power');
const potion = alchemy.recipes.find((r) => r.id === 'major-mana-potion');
const zh = createLocalizer('zh-Hant');
const en = createLocalizer('en');

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

test('Traditional Chinese is the default and the choice is remembered', () => {
  const store = memoryStorage();
  assert.equal(loadLanguage(() => store), 'zh-Hant');
  assert.equal(saveLanguage(() => store, 'en'), true);
  assert.equal(loadLanguage(() => store), 'en');
  assert.equal(loadLanguage(() => memoryStorage({ [STORAGE_KEY]: 'klingon' })), 'zh-Hant');
});

test('blocked storage falls back to the default', () => {
  const blocked = () => {
    throw new Error('SecurityError');
  };
  assert.equal(loadLanguage(blocked), 'zh-Hant');
  assert.equal(saveLanguage(blocked, 'en'), false);
  assert.equal(loadLanguage(() => undefined), 'zh-Hant');
});

test('every UI string exists in both languages', () => {
  assert.deepEqual(Object.keys(STRINGS['zh-Hant']).sort(), Object.keys(STRINGS.en).sort());
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, key] of html.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)) {
    for (const language of LANGUAGES) assert.equal(typeof STRINGS[language][key], 'string', key);
  }
});

test('names come from the data in the chosen language', () => {
  assert.equal(zh.recipe(flask), '超級能量精煉藥水');
  assert.equal(zh.material(alchemy, 'Black Lotus'), '黑蓮花');
  assert.equal(en.recipe(flask), 'Flask of Supreme Power');
  assert.equal(en.material(alchemy, 'Black Lotus'), 'Black Lotus');
  assert.equal(en.source(alchemy, flask).url, flask.source.url);
});

test('untranslated text stays in English', () => {
  const recipe = { name: 'New Potion', description: 'Heals.', source: { label: 'Somewhere', url: 'https://example.com' } };
  assert.equal(zh.recipe(recipe), 'New Potion');
  assert.equal(zh.description(recipe), 'Heals.');
  assert.equal(zh.material(alchemy, 'New Herb'), 'New Herb');
  assert.equal(zh.material(alchemy, 'constructor'), 'constructor');
  assert.equal(zh.category(alchemy, 'New Category'), 'New Category');
  assert.equal(zh.profession({ name: 'Cooking' }), 'Cooking');
  assert.deepEqual(zh.source(alchemy, recipe), recipe.source);
});

test('search matches translated names', () => {
  const found = filterRecipes(alchemy.recipes, '格羅姆之血', (r) => r.materials.map((m) => zh.material(alchemy, m.name)));
  assert.deepEqual(found.map((r) => r.id), ['flask-of-the-titans']);
});

test('the copied list follows the language', () => {
  const text = formatShoppingList(
    [
      { profession: alchemy, recipe: flask, quantity: 2 },
      { profession: alchemy, recipe: potion, quantity: 3 },
    ],
    'zh-Hant',
  );
  assert.match(text, /^超級能量精煉藥水 \[製造 2 次\]\n極效法力藥水 \[製造 3 次\]/);
  assert.match(text, /- 46 x 夢葉草/);
  assert.match(text, /- 5 x 水晶瓶/);
});

test('translations only refer to text used by the recipes', () => {
  for (const profession of professions) {
    const used = {
      categories: new Set([...profession.recipes.map((r) => r.category), profession.levelingRoute?.name]),
      requires: new Set(profession.recipes.map((r) => r.requires)),
      sources: new Set(profession.recipes.map((r) => r.source?.label)),
      materials: new Set(profession.recipes.flatMap((r) => r.materials.map((m) => m.name))),
    };
    for (const [language, tr] of Object.entries(profession.i18n ?? {})) {
      assert.ok(LANGUAGES.includes(language), language);
      for (const [group, names] of Object.entries(used)) {
        for (const [key, value] of Object.entries(tr[group] ?? {})) {
          assert.ok(names.has(key), `${group}: ${key}`);
          assert.ok(typeof value === 'string' && value.trim(), key);
        }
      }
    }
    for (const recipe of profession.recipes) {
      for (const language of Object.keys(recipe.i18n ?? {})) assert.ok(LANGUAGES.includes(language), language);
    }
  }
});
