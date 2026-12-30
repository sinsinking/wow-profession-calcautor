import test from 'node:test';
import assert from 'node:assert/strict';
import { professions } from '../src/data/index.js';
import {
  combineMaterials,
  filterRecipes,
  formatShoppingList,
  groupRecipes,
  isConfirmed,
  parseQuantity,
  safeSourceUrl,
  scaleMaterials,
} from '../src/calculator.js';

const alchemy = professions.find((p) => p.id === 'alchemy');
const flask = alchemy.recipes.find((r) => r.id === 'flask-of-supreme-power');
const potion = alchemy.recipes.find((r) => r.id === 'major-mana-potion');
const totals = (recipe, quantity) => scaleMaterials(recipe, quantity).map((m) => [m.name, m.total]);

test('Flask of Supreme Power uses the given recipe', () => {
  assert.deepEqual(totals(flask, 1), [
    ['Black Lotus', 1],
    ['Mountain Silversage', 6],
    ['Dreamfoil', 20],
    ['Crystal Vial', 1],
  ]);
});

test('every material scales with quantity', () => {
  assert.deepEqual(totals(flask, 3), [
    ['Black Lotus', 3],
    ['Mountain Silversage', 18],
    ['Dreamfoil', 60],
    ['Crystal Vial', 3],
  ]);
});

test('materials shared by several items are added together', () => {
  const rows = combineMaterials([
    { recipe: flask, quantity: 2 },
    { recipe: potion, quantity: 3 },
  ]);
  assert.deepEqual(rows.map((m) => [m.name, m.total]), [
    ['Black Lotus', 2],
    ['Mountain Silversage', 12],
    ['Dreamfoil', 46],
    ['Crystal Vial', 5],
    ['Icecap', 3],
  ]);
  assert.deepEqual(rows[2].parts.map((p) => [p.perCraft, p.quantity]), [[20, 2], [2, 3]]);
  assert.deepEqual(combineMaterials([]), []);
  assert.throws(() => combineMaterials([{ recipe: flask, quantity: null }]), RangeError);
});

test('the copied list holds the combined totals', () => {
  assert.equal(
    formatShoppingList([
      { recipe: flask, quantity: 2 },
      { recipe: potion, quantity: 3 },
    ]),
    [
      'Flask of Supreme Power [2 crafts]',
      'Major Mana Potion [3 crafts]',
      '',
      'Combined materials:',
      '- 2 x Black Lotus',
      '- 12 x Mountain Silversage',
      '- 46 x Dreamfoil',
      '- 5 x Crystal Vial',
      '- 3 x Icecap',
    ].join('\n'),
  );
});

test('combined totals from example recipes stay marked', () => {
  const entries = [
    { recipe: flask, quantity: 1 },
    { recipe: { ...potion, status: 'example' }, quantity: 1 },
  ];
  const rows = combineMaterials(entries);
  assert.equal(rows.find((m) => m.name === 'Black Lotus').confirmed, true);
  assert.equal(rows.find((m) => m.name === 'Dreamfoil').confirmed, false);
  assert.match(formatShoppingList(entries), /- 22 x Dreamfoil \(example data\)/);
});

test('Elixir of the Mongoose and Flask of Petrification', () => {
  const mongoose = alchemy.recipes.find((r) => r.id === 'elixir-of-the-mongoose');
  const stone = alchemy.recipes.find((r) => r.id === 'flask-of-petrification');
  assert.deepEqual(totals(mongoose, 1), [
    ['Mountain Silversage', 2],
    ['Plaguebloom', 2],
    ['Crystal Vial', 1],
  ]);
  assert.deepEqual(totals(stone, 1), [
    ['Black Lotus', 1],
    ['Mountain Silversage', 10],
    ['Stonescale Oil', 30],
    ['Crystal Vial', 1],
  ]);
  const rows = combineMaterials([
    { recipe: mongoose, quantity: 5 },
    { recipe: stone, quantity: 2 },
  ]);
  assert.deepEqual(rows.map((m) => [m.name, m.total]), [
    ['Mountain Silversage', 30],
    ['Plaguebloom', 10],
    ['Crystal Vial', 7],
    ['Black Lotus', 2],
    ['Stonescale Oil', 60],
  ]);
});

test('quantity must be a whole number in range', () => {
  assert.equal(parseQuantity('12'), 12);
  assert.equal(parseQuantity('9999'), 9999);
  for (const bad of ['', '0', '-2', '1.5', '1e3', 'abc', '10000']) {
    assert.equal(parseQuantity(bad), null, bad);
  }
  assert.throws(() => scaleMaterials(flask, 0), RangeError);
});

test('recipes are example data unless confirmed', () => {
  assert.equal(isConfirmed({ status: 'example' }), false);
  assert.equal(isConfirmed({}), false);
  assert.match(formatShoppingList([{ recipe: { ...flask, status: 'example' }, quantity: 2 }]), /example data/);
  assert.equal(
    formatShoppingList([{ recipe: flask, quantity: 1 }]),
    'Flask of Supreme Power [1 craft]\n- 1 x Black Lotus\n- 6 x Mountain Silversage\n- 20 x Dreamfoil\n- 1 x Crystal Vial',
  );
});

test('search and grouping', () => {
  assert.ok(filterRecipes(alchemy.recipes, 'gromsblood').some((r) => r.id === 'flask-of-the-titans'));
  assert.equal(filterRecipes(alchemy.recipes, 'zzz').length, 0);
  assert.deepEqual(groupRecipes(alchemy.recipes).map((g) => g.category), ['Flasks', 'Potions', 'Elixirs']);
});

test('recipe data is well formed', () => {
  assert.equal(new Set(professions.map((p) => p.id)).size, professions.length);
  for (const profession of professions) {
    assert.ok(profession.id && profession.name && profession.recipes.length > 0);
    assert.equal(new Set(profession.recipes.map((r) => r.id)).size, profession.recipes.length);
    for (const recipe of profession.recipes) {
      assert.ok(recipe.id && recipe.name, recipe.id);
      assert.ok(['confirmed', 'example'].includes(recipe.status), `${recipe.id} status`);
      if (recipe.yield !== undefined) assert.ok(Number.isInteger(recipe.yield) && recipe.yield > 0);
      if (recipe.color !== undefined) assert.match(recipe.color, /^#[0-9a-f]{6}$/i);
      if (recipe.source?.url) assert.ok(safeSourceUrl(recipe.source.url), `${recipe.id} source url`);
      for (const tr of Object.values(recipe.i18n ?? {})) {
        if (tr.sourceUrl) assert.ok(safeSourceUrl(tr.sourceUrl), `${recipe.id} translated source url`);
      }
      assert.ok(recipe.materials.length > 0);
      for (const m of recipe.materials) {
        assert.ok(m.name && Number.isInteger(m.quantity) && m.quantity > 0, `${recipe.id}: ${m.name}`);
      }
    }
  }
});
