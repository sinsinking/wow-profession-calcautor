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

export function filterRecipes(recipes, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return recipes;
  return recipes.filter((recipe) =>
    [recipe.name, recipe.category ?? '', ...recipe.materials.map((m) => m.name)].some((text) =>
      text.toLowerCase().includes(needle),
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

export function formatShoppingList(recipe, quantity) {
  const header = `${recipe.name} [${quantity} ${quantity === 1 ? 'craft' : 'crafts'}]${
    isConfirmed(recipe) ? '' : ' (example data)'
  }`;
  const lines = scaleMaterials(recipe, quantity).map((m) => `- ${m.total} x ${m.name}`);
  return [header, ...lines].join('\n');
}
