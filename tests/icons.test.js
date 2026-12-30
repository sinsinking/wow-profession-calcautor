import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { professions } from '../src/data/index.js';
import { combineMaterials, iconUrl, materialIcon } from '../src/calculator.js';

const publicFile = (path) => new URL(`../public/${path}`, import.meta.url);
const alchemy = professions.find((p) => p.id === 'alchemy');

test('icon paths include the base path', () => {
  assert.equal(iconUrl('inv_potion_41.jpg', '/wow-profession-calcautor/'), '/wow-profession-calcautor/icons/inv_potion_41.jpg');
  assert.equal(iconUrl('a.png'), '/icons/a.png');
});

test('missing or unsafe icon names fall back', () => {
  for (const bad of [undefined, '', '../favicon.jpg', 'https://example.com/a.jpg', 'a.svg']) {
    assert.equal(iconUrl(bad), null, String(bad));
  }
  const recipe = { materials: [{ name: 'constructor', quantity: 1 }] };
  const [row] = combineMaterials([{ profession: alchemy, recipe, quantity: 1 }]);
  assert.equal(materialIcon(row), null);
});

test('every referenced icon is committed and every committed icon is used', () => {
  const used = new Set();
  for (const profession of professions) {
    const materials = new Set(profession.recipes.flatMap((r) => r.materials.map((m) => m.name)));
    for (const name of Object.keys(profession.materialIcons ?? {})) assert.ok(materials.has(name), name);
    const files = [...profession.recipes.map((r) => r.icon).filter((f) => f !== undefined), ...Object.values(profession.materialIcons ?? {})];
    for (const file of files) {
      assert.ok(iconUrl(file), file);
      assert.ok(existsSync(publicFile(`icons/${file}`)), `${file} is missing from public/icons/`);
      used.add(file);
    }
  }
  assert.deepEqual(readdirSync(publicFile('icons')).sort(), [...used].sort());
});

test('recipe and material icons come from the data', () => {
  const flask = alchemy.recipes.find((r) => r.id === 'flask-of-supreme-power');
  assert.equal(flask.icon, 'inv_potion_41.jpg');
  const rows = combineMaterials([{ profession: alchemy, recipe: flask, quantity: 1 }]);
  assert.equal(materialIcon(rows[0]), 'inv_misc_herb_blacklotus.jpg');
});

test('the logo and favicon use a local file', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<link rel="icon"[^>]*href="\/favicon\.jpg"/);
  assert.match(html, /<img class="logo" src="\/favicon\.jpg"/);
  assert.ok(existsSync(publicFile('favicon.jpg')));
});
