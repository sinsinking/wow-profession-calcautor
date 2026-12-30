import test from 'node:test';
import assert from 'node:assert/strict';
import { professions } from '../src/data/index.js';
import { combineMaterials, filterRecipes, formatShoppingList, groupRecipes, itemsPerCraft, routeSteps, scaleMaterials } from '../src/calculator.js';
import { createLocalizer } from '../src/i18n.js';

const alchemy = professions.find((p) => p.id === 'alchemy');
const enchanting = professions.find((p) => p.id === 'enchanting');
const find = (id) => enchanting.recipes.find((r) => r.id === id);
const totals = (id) => scaleMaterials(find(id), 1).map((m) => [m.name, m.total]);
const combined = (entries) => combineMaterials(entries).map((m) => [m.name, m.total]);
const zh = createLocalizer('zh-Hant');
const en = createLocalizer('en');
const HAN = /\p{Script=Han}/u;

// The zhTW client has no translated name for these, so they stay in English.
const UNTRANSLATED = new Set(['enchant-2h-weapon-mighty-healing-power', 'enchant-2h-weapon-mighty-spell-power']);

test('Enchanting is listed after Alchemy', () => {
  assert.deepEqual(professions.map((p) => p.id), ['alchemy', 'enchanting']);
});

test('Enchanting covers end-game enchants, oils, rods, reagents and wands', () => {
  const groups = groupRecipes(enchanting.recipes);
  assert.deepEqual(groups.map((g) => g.category), [
    'Weapon Enchants',
    'Two-Handed Weapon Enchants',
    'Chest Enchants',
    'Cloak Enchants',
    'Bracer Enchants',
    'Glove Enchants',
    'Boots Enchants',
    'Shield Enchants',
    'Off-Hand Enchants',
    'Amulet Enchants',
    'Wizard Oils',
    'Runed Enchanting Rods',
    'Reagents',
    'Wands',
  ]);
  for (const { category, recipes } of groups) {
    if (!category.endsWith('Enchants') || category === 'Amulet Enchants') continue;
    assert.ok(recipes.some((r) => r.skill >= 290), `${category} has no end-game enchant`);
  }
  for (const recipe of enchanting.recipes) {
    assert.equal(recipe.status, 'confirmed', recipe.id);
    assert.ok(recipe.source.url.includes(`/recipes/enchanting/${recipe.id}/`), recipe.id);
    if (recipe.skill !== undefined) assert.ok(recipe.skill >= 1 && recipe.skill <= 300, recipe.id);
    if (recipe.requires?.startsWith('Runed')) {
      assert.ok(enchanting.recipes.some((r) => r.name === recipe.requires), `${recipe.id} rod can be crafted`);
    }
  }
});

test('Enchanting recipes use the WoW Forever amounts', () => {
  assert.deepEqual(totals('enchant-weapon-crusader'), [['Large Brilliant Shard', 4], ['Righteous Orb', 2]]);
  assert.deepEqual(totals('enchant-chest-greater-stats'), [
    ['Large Brilliant Shard', 4],
    ['Illusion Dust', 15],
    ['Greater Eternal Essence', 10],
  ]);
  // Changed from Classic.
  assert.deepEqual(totals('runed-copper-rod'), [['Copper Rod', 1], ['Mote of Magic', 1]]);
  assert.deepEqual(totals('enchant-bracer-inferior-stamina'), [['Mote of Magic', 1]]);
  assert.deepEqual(totals('enchant-bracer-lesser-stamina'), [['Soul Dust', 1]]);
  assert.deepEqual(totals('enchant-weapon-fiery-weapon'), [['Small Radiant Shard', 2], ['Essence of Fire', 1]]);
  assert.deepEqual(totals('greater-magic-wand'), [['Simple Wood', 1], ['Lesser Magic Essence', 2]]);
  assert.equal(itemsPerCraft(find('dust-to-motes')), 3);
  assert.equal(find('enchant-weapon-crusader').requires, 'Runed Arcanite Rod');
});

test('the leveling route runs from 1 to 300 without gaps', () => {
  const steps = routeSteps(enchanting);
  assert.equal(steps.length, enchanting.levelingRoute.steps.length);
  let at = 1;
  for (const step of steps) {
    assert.equal(step.from, at, step.recipe.id);
    assert.ok(step.to > step.from && Number.isInteger(step.crafts) && step.crafts > 0, step.recipe.id);
    assert.ok((step.recipe.skill ?? 1) <= step.from, `${step.recipe.id} is learned too late`);
    at = step.to;
  }
  assert.equal(at, 300);
  assert.equal(routeSteps(enchanting, find('enchant-bracer-minor-deflect')).length, 2);
  assert.deepEqual(routeSteps(alchemy), []);

  const rows = Object.fromEntries(combined(steps.map((s) => ({ recipe: s.recipe, quantity: s.crafts }))));
  assert.equal(rows['Lesser Magic Essence'], 109);
  assert.equal(rows['Strange Dust'], 76);
  assert.equal(rows['Vision Dust'], 75);
  assert.equal(rows['Mote of Magic'], 19);
});

test('end-game and leveling enchants combine, also with Alchemy', () => {
  assert.deepEqual(
    combined([
      { recipe: find('enchant-chest-greater-stats'), quantity: 2 },
      { recipe: find('enchant-cloak-superior-defense'), quantity: 5 },
    ]),
    [['Large Brilliant Shard', 8], ['Illusion Dust', 70], ['Greater Eternal Essence', 20]],
  );
  const flask = alchemy.recipes.find((r) => r.id === 'flask-of-supreme-power');
  const rows = Object.fromEntries(
    combined([
      { profession: alchemy, recipe: flask, quantity: 1 },
      { profession: enchanting, recipe: find('enchant-cloak-stealth'), quantity: 3 },
    ]),
  );
  assert.equal(rows['Black Lotus'], 7);
});

test('materials shared across professions have the same icon and translation', () => {
  const seen = new Map();
  for (const profession of professions) {
    for (const [name, icon] of Object.entries(profession.materialIcons ?? {})) {
      const value = [icon, zh.material(profession, name)];
      if (seen.has(name)) assert.deepEqual(value, seen.get(name), name);
      seen.set(name, value);
    }
  }
});

test('every Enchanting recipe and material has an icon', () => {
  assert.equal(find('enchant-weapon-crusader').icon, 'spell_holy_greaterheal.jpg');
  assert.equal(enchanting.materialIcons['Large Brilliant Shard'], 'inv_enchant_shardbrilliantlarge.jpg');
  for (const recipe of enchanting.recipes) {
    assert.ok(recipe.icon, recipe.id);
    for (const m of recipe.materials) assert.ok(enchanting.materialIcons[m.name], m.name);
  }
});

test('Enchanting text is available in both languages', () => {
  assert.equal(en.profession(enchanting), 'Enchanting');
  assert.equal(zh.profession(enchanting), '附魔');
  assert.match(zh.category(enchanting, enchanting.levelingRoute.name), HAN);
  for (const recipe of enchanting.recipes) {
    const tr = recipe.i18n['zh-Hant'];
    assert.match(zh.category(enchanting, recipe.category), HAN, recipe.category);
    assert.ok(recipe.description && !HAN.test(recipe.description), recipe.id);
    assert.match(tr.description, HAN, recipe.id);
    assert.ok(tr.sourceUrl.includes('/zh-tw/'), recipe.id);
    assert.match(zh.source(enchanting, recipe).label, HAN);
    if (UNTRANSLATED.has(recipe.id)) assert.equal(zh.recipe(recipe), recipe.name);
    else assert.match(tr.name, HAN, recipe.id);
    if (recipe.requires) assert.match(zh.requires(enchanting, recipe.requires), HAN, recipe.requires);
    for (const m of recipe.materials) assert.match(zh.material(enchanting, m.name), HAN, m.name);
  }
  const crusader = find('enchant-weapon-crusader');
  assert.equal(zh.recipe(crusader), '附魔武器 - 十字軍');
  assert.deepEqual(filterRecipes(enchanting.recipes, '十字軍', (r) => [zh.recipe(r)]), [crusader]);
  assert.equal(
    formatShoppingList([{ profession: enchanting, recipe: crusader, quantity: 2 }], 'zh-Hant'),
    '附魔武器 - 十字軍 [製造 2 次]\n- 8 x 大塊魔光碎片\n- 4 x 正義寶珠',
  );
});
