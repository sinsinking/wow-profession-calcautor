import { createLocalizer } from './i18n.js';

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 9999;

/** Returns a whole number of crafts, or null when the input is not valid. */
export function parseQuantity(value) {
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) return null;
  const quantity = Number(text);
  return quantity >= MIN_QUANTITY && quantity <= MAX_QUANTITY ? quantity : null;
}

/** Scales every material of a recipe by the number of crafts. */
export function scaleMaterials(recipe, quantity) {
  if (!Number.isInteger(quantity) || quantity < MIN_QUANTITY) {
    throw new RangeError(`Invalid quantity: ${quantity}`);
  }
  return recipe.materials.map((material) => ({
    name: material.name,
    perCraft: material.quantity,
    total: material.quantity * quantity,
  }));
}

/** Anything that is not explicitly confirmed is shown as example data. */
export function isConfirmed(recipe) {
  return recipe.status === 'confirmed';
}

export function itemsPerCraft(recipe) {
  return recipe.yield ?? 1;
}

export function safeSourceUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

/**
 * Adds up the materials of several entries ({ recipe, quantity }).
 * Materials are matched on their English name and keep first-seen order.
 */
export function combineMaterials(entries) {
  const combined = new Map();
  for (const { recipe, profession, quantity } of entries) {
    for (const { name, perCraft, total } of scaleMaterials(recipe, quantity)) {
      if (!combined.has(name)) combined.set(name, { name, total: 0, confirmed: true, parts: [] });
      const row = combined.get(name);
      row.total += total;
      row.confirmed &&= isConfirmed(recipe);
      row.parts.push({ recipe, profession, perCraft, quantity, total });
    }
  }
  return [...combined.values()];
}

/** Matches English text, plus any extra text `extraTerms` returns for a recipe. */
export function filterRecipes(recipes, query, extraTerms = () => []) {
  const needle = query.trim().toLowerCase();
  if (!needle) return recipes;
  return recipes.filter((recipe) =>
    [recipe.name, recipe.category ?? '', ...recipe.materials.map((m) => m.name), ...extraTerms(recipe)].some(
      (text) => text.toLowerCase().includes(needle),
    ),
  );
}

/** Groups recipes by category, keeping the order used in the data. */
export function groupRecipes(recipes) {
  const groups = new Map();
  for (const recipe of recipes) {
    const category = recipe.category ?? 'Other';
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(recipe);
  }
  return [...groups].map(([category, items]) => ({ category, recipes: items }));
}

/** Steps of a profession's leveling route, each paired with its recipe. */
export function routeSteps(profession, recipe) {
  const byId = new Map(profession.recipes.map((r) => [r.id, r]));
  return (profession.levelingRoute?.steps ?? [])
    .filter((step) => byId.has(step.recipe) && (!recipe || step.recipe === recipe.id))
    .map((step) => ({ ...step, recipe: byId.get(step.recipe) }));
}

export function formatShoppingList(entries, language = 'en') {
  const l = createLocalizer(language);
  const headers = entries.map(
    ({ recipe, quantity }) => l.t.copyHeader(l.recipe(recipe), quantity) + (isConfirmed(recipe) ? '' : l.t.copyTag),
  );
  const lines = combineMaterials(entries).map((m) => {
    const name = l.combinedMaterial(m);
    const tag = entries.length > 1 && !m.confirmed ? l.t.copyTag : '';
    return `- ${m.total} x ${name}${tag}`;
  });
  return (entries.length > 1 ? [...headers, '', l.t.copyCombined, ...lines] : [...headers, ...lines]).join('\n');
}

/** URL of an icon stored in public/icons/, or null when the name is missing or unsafe. */
export function iconUrl(file, base = '/') {
  if (typeof file !== 'string' || !/^[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(file)) return null;
  return `${base.endsWith('/') ? base : `${base}/`}icons/${file}`;
}

/** Icon file of a combined material, from the first contributing profession that has one. */
export function materialIcon(row) {
  for (const { profession } of row.parts) {
    const icons = profession?.materialIcons;
    if (icons && Object.hasOwn(icons, row.name) && iconUrl(icons[row.name])) return icons[row.name];
  }
  return null;
}
