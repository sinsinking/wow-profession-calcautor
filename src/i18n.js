export const DEFAULT_LANGUAGE = 'zh-Hant';
export const LANGUAGES = ['zh-Hant', 'en'];
// GitHub Pages sites of one account share an origin, so the key is namespaced.
export const STORAGE_KEY = 'wow-profession-calcautor:language';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const en = {
  locale: 'en-US',
  title: 'WoW Forever Profession Calculator',
  metaDescription: 'Calculate the materials needed to craft items in WoW Forever.',
  eyebrow: 'WoW Forever',
  heading: 'Profession Calculator',
  language: 'Language',
  picker: 'Choose items',
  profession: 'Profession',
  items: 'Items',
  itemsHint: '(select one or more)',
  openPicker: 'Choose items',
  closePicker: 'Hide item list',
  search: 'Search items or materials',
  noMatch: (q) => `No items match “${q}”.`,
  other: 'Other',
  routeStep: (from, to, crafts) => `Skill ${from}–${to} · about ${crafts} crafts`,
  routeOnCard: (steps) => `Leveling route: ${steps.map(([from, to, n]) => `skill ${from}–${to} (about ${n} crafts)`).join(', ')}`,
  selected: 'Selected items',
  quantityHint: 'Quantity is the number of crafts.',
  clearAll: 'Clear all',
  emptyTitle: 'No items selected',
  emptyBody: 'Select one or more items to see the materials you need.',
  requires: (x) => `Requires ${x}`,
  confirmed: 'Confirmed recipe',
  example: 'Example data',
  exampleShort: 'Example',
  exampleTag: '(example data)',
  exampleWarningTitle: 'Example data.',
  exampleWarning: 'These materials and amounts are placeholders and have not been confirmed for WoW Forever.',
  totalsWarning: (names) => `These totals include unconfirmed materials and amounts from: ${names}.`,
  listSeparator: ', ',
  quantityFor: (name) => `Quantity of ${name}`,
  decrease: (name) => `Decrease quantity of ${name}`,
  increase: (name) => `Increase quantity of ${name}`,
  presets: (name) => `Quick quantities for ${name}`,
  remove: (name) => `Remove ${name}`,
  makes: (n) => `Makes ${n} items`,
  quantityError: (min, max) => `Enter a whole number from ${min} to ${max}.`,
  fixQuantities: 'Fix the highlighted quantity to see the materials needed.',
  materialsNeeded: 'Materials needed',
  combinedMaterials: 'Combined materials needed',
  material: 'Material',
  each: 'Each × qty',
  breakdown: 'Breakdown',
  total: 'Total',
  forCrafts: (n, f) => `For ${f(n)} ${n === 1 ? 'craft' : 'crafts'}`,
  forItems: (items, n, f) => `${f(items)} ${items === 1 ? 'item' : 'items'} · ${f(n)} ${n === 1 ? 'craft' : 'crafts'}`,
  madeItems: (n) => ` (${n} items)`,
  copy: 'Copy list',
  copied: 'Copied',
  copyBlocked: 'Copying is blocked in this browser.',
  source: 'Source: ',
  footer: 'Fan-made calculator. Not affiliated with Blizzard Entertainment.',
  copyHeader: (name, n) => `${name} [${plural(n, 'craft', 'crafts')}]`,
  copyTag: ' (example data)',
  copyCombined: 'Combined materials:',
};

const zhHant = {
  locale: 'zh-Hant-TW',
  title: '《魔獸世界：永恆》專業技能計算器',
  metaDescription: '計算在《魔獸世界：永恆》中製造物品所需的材料。',
  eyebrow: '魔獸世界：永恆',
  heading: '專業技能計算器',
  language: '語言',
  picker: '選擇物品',
  profession: '專業技能',
  items: '物品',
  itemsHint: '（可選擇多項）',
  openPicker: '選擇物品',
  closePicker: '收合清單',
  search: '搜尋物品或材料',
  noMatch: (q) => `找不到符合「${q}」的物品。`,
  other: '其他',
  routeStep: (from, to, crafts) => `技能 ${from}–${to} · 約 ${crafts} 次`,
  routeOnCard: (steps) => `升級路線：${steps.map(([from, to, n]) => `技能 ${from}–${to}（約 ${n} 次）`).join('、')}`,
  selected: '已選物品',
  quantityHint: '數量為製造次數。',
  clearAll: '全部清除',
  emptyTitle: '尚未選擇物品',
  emptyBody: '選擇一項或多項物品，即可查看所需材料。',
  requires: (x) => `需要${x}`,
  confirmed: '已確認配方',
  example: '範例資料',
  exampleShort: '範例',
  exampleTag: '（範例資料）',
  exampleWarningTitle: '範例資料。',
  exampleWarning: '這些材料與數量僅供示範，尚未在《魔獸世界：永恆》中確認。',
  totalsWarning: (names) => `以下總數包含尚未確認的材料與數量，來自：${names}。`,
  listSeparator: '、',
  quantityFor: (name) => `${name}的數量`,
  decrease: (name) => `減少${name}的數量`,
  increase: (name) => `增加${name}的數量`,
  presets: (name) => `${name}的快速數量`,
  remove: (name) => `移除${name}`,
  makes: (n) => `可製成 ${n} 個物品`,
  quantityError: (min, max) => `請輸入 ${min} 到 ${max} 之間的整數。`,
  fixQuantities: '請修正標示的數量，以查看所需材料。',
  materialsNeeded: '所需材料',
  combinedMaterials: '所需材料總計',
  material: '材料',
  each: '每次 × 數量',
  breakdown: '明細',
  total: '總數',
  forCrafts: (n, f) => `製造 ${f(n)} 次`,
  forItems: (items, n, f) => `${f(items)} 項物品 · 共製造 ${f(n)} 次`,
  madeItems: (n) => `（${n} 個物品）`,
  copy: '複製清單',
  copied: '已複製',
  copyBlocked: '此瀏覽器封鎖了複製功能。',
  source: '來源：',
  footer: '玩家自製計算器，與 Blizzard Entertainment 無關。',
  copyHeader: (name, n) => `${name} [製造 ${n} 次]`,
  copyTag: '（範例資料）',
  copyCombined: '所需材料總計：',
};

export const STRINGS = { en, 'zh-Hant': zhHant };

export function isLanguage(value) {
  return LANGUAGES.includes(value);
}

export function strings(language) {
  return isLanguage(language) ? STRINGS[language] : STRINGS[DEFAULT_LANGUAGE];
}

// Storage can be missing or throw (private mode, blocked cookies). Callers pass
// a getter because even reading `window.localStorage` may throw.
export function loadLanguage(getStorage) {
  try {
    const saved = getStorage()?.getItem(STORAGE_KEY);
    return isLanguage(saved) ? saved : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function saveLanguage(getStorage, language) {
  if (!isLanguage(language)) return false;
  try {
    getStorage().setItem(STORAGE_KEY, language);
    return true;
  } catch {
    return false;
  }
}

const own = (map, key) => (map && Object.hasOwn(map, key) && map[key] ? map[key] : undefined);

/** Looks up display text in the data, falling back to the English text. */
export function createLocalizer(language) {
  const t = strings(language);
  const forProfession = (profession) => own(profession?.i18n, language) ?? {};
  const forRecipe = (recipe) => own(recipe?.i18n, language) ?? {};
  const material = (profession, name) => own(forProfession(profession).materials, name) ?? name;
  return {
    t,
    profession: (profession) => forProfession(profession).name || profession.name,
    recipe: (recipe) => forRecipe(recipe).name || recipe.name,
    description: (recipe) => forRecipe(recipe).description || recipe.description,
    category: (profession, category) =>
      category === undefined ? t.other : own(forProfession(profession).categories, category) ?? category,
    requires: (profession, name) => own(forProfession(profession).requires, name) ?? name,
    material,
    // Uses the first translation any contributing profession provides.
    combinedMaterial: (row) => row.parts.map((p) => material(p.profession, row.name)).find((n) => n !== row.name) ?? row.name,
    source: (profession, recipe) =>
      recipe.source?.label
        ? {
            label: own(forProfession(profession).sources, recipe.source.label) ?? recipe.source.label,
            url: forRecipe(recipe).sourceUrl || recipe.source.url,
          }
        : null,
  };
}
