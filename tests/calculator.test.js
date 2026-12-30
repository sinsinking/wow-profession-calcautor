import test from 'node:test';
import assert from 'node:assert/strict';
import { professions } from '../src/data/index.js';
import {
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
  assert.match(formatShoppingList({ ...flask, status: 'example' }, 2), /example data/);
  assert.equal(
    formatShoppingList(flask, 1),
    'Flask of Supreme Power [1 craft]\n- 1 x Black Lotus\n- 6 x Mountain Silversage\n- 20 x Dreamfoil\n- 1 x Crystal Vial',
  );
});

test('search and grouping', () => {
  assert.ok(filterRecipes(alchemy.recipes, 'gromsblood').some((r) => r.id === 'flask-of-the-titans'));
  assert.equal(filterRecipes(alchemy.recipes, 'zzz').length, 0);
  assert.deepEqual(groupRecipes(alchemy.recipes).map((g) => g.category), ['Flasks', 'Potions']);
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
      assert.ok(recipe.materials.length > 0);
      for (const m of recipe.materials) {
        assert.ok(m.name && Number.isInteger(m.quantity) && m.quantity > 0, `${recipe.id}: ${m.name}`);
      }
    }
  }
});
