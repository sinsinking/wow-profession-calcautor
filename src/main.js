import './style.css';
import { professions } from './data/index.js';
import {
  MAX_QUANTITY,
  MIN_QUANTITY,
  combineMaterials,
  filterRecipes,
  formatShoppingList,
  groupRecipes,
  iconUrl,
  isConfirmed,
  itemsPerCraft,
  materialIcon,
  parseQuantity,
  routeSteps,
  safeSourceUrl,
} from './calculator.js';
import { createLocalizer, loadLanguage, saveLanguage } from './i18n.js';

const $ = (id) => document.getElementById(id);
const storage = () => window.localStorage;
const PRESETS = [1, 5, 10, 20];

const ICONS = {
  flask: [
    ['M10 3h4M10.5 3v6L5 18.5A1.7 1.7 0 0 0 6.5 21h11a1.7 1.7 0 0 0 1.5-2.5L13.5 9V3', false],
    ['M7.6 14h8.8l2.6 4.5a1.7 1.7 0 0 1-1.5 2.5h-11A1.7 1.7 0 0 1 5 18.5z', true],
  ],
  potion: [
    ['M9.5 3h5M10.5 3v5.2a6.5 6.5 0 1 0 3 0V3', false],
    ['M5.6 14h12.8a6.5 6.5 0 0 1-12.8 0z', true],
  ],
  gem: [
    ['M7 4h10l4 5-9 11L3 9z', false],
    ['M3 9h18l-9 11z', true],
  ],
};

const createEntry = (profession, recipe) => ({
  key: `${profession.id}/${recipe.id}`,
  profession,
  recipe,
  quantity: 1,
  lastValid: 1,
  input: '1',
});

const state = {
  language: loadLanguage(storage),
  profession: professions[0],
  // Selected items stay selected when another profession is browsed.
  entries: [createEntry(professions[0], professions[0].recipes[0])],
  query: '',
  pickerOpen: false,
  routeOpen: false,
};

let l;
let t;
let fmt;

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

function aria(node, attrs) {
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

function button(className, text, label, onClick) {
  const node = el('button', { type: 'button', className, textContent: text });
  if (label) node.setAttribute('aria-label', label);
  node.addEventListener('click', onClick);
  return node;
}

function drawnIcon(shapeName) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = aria(document.createElementNS(ns, 'svg'), { viewBox: '0 0 24 24' });
  for (const [d, filled] of ICONS[shapeName] ?? ICONS.gem) {
    svg.append(
      aria(document.createElementNS(ns, 'path'), {
        d,
        fill: filled ? 'currentColor' : 'none',
        stroke: 'currentColor',
        'stroke-width': '1.6',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );
  }
  return svg;
}

/** Shows a game icon, or a drawn one when there is no image or it fails to load. */
function makeIcon(file, className, shapeName, tint) {
  const node = aria(el('span', { className }), { 'aria-hidden': 'true' });
  if (tint) node.style.setProperty('--tint', tint);
  const src = iconUrl(file, import.meta.env.BASE_URL);
  if (!src) {
    node.append(drawnIcon(shapeName));
    return node;
  }
  const img = el('img', { src, alt: '', width: 56, height: 56 });
  img.addEventListener('error', () => {
    node.classList.remove('has-image');
    node.replaceChildren(drawnIcon(shapeName));
  });
  node.classList.add('has-image');
  node.append(img);
  return node;
}

const recipeIcon = (profession, recipe, className = 'icon') =>
  makeIcon(recipe.icon, className, profession.icons?.[recipe.category], recipe.color);

const exampleBadge = (text) => el('span', { className: 'badge badge-example', textContent: text });

const warning = (text) =>
  el('p', { className: 'warning' }, [el('strong', { textContent: t.exampleWarningTitle }), ' ', text]);

const findEntry = (profession, recipe) =>
  state.entries.find((e) => e.profession === profession && e.recipe === recipe);

const groupLabel = (group) => l.category(state.profession, group.recipes[0].category);

function applyLanguage() {
  l = createLocalizer(state.language);
  t = l.t;
  const numberFormat = new Intl.NumberFormat(t.locale);
  fmt = (n) => numberFormat.format(n);

  document.documentElement.lang = state.language;
  document.title = t.title;
  document.querySelector('meta[name="description"]').content = t.metaDescription;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t[node.dataset.i18n];
  for (const node of document.querySelectorAll('[data-i18n-label]')) {
    node.setAttribute('aria-label', t[node.dataset.i18nLabel]);
  }
  $('search').placeholder = t.search;
  for (const node of document.querySelectorAll('[data-lang]')) {
    node.setAttribute('aria-pressed', String(node.dataset.lang === state.language));
  }

  renderProfessions();
  renderItemList();
  renderSelection();
  renderMaterials();
}

function renderProfessions() {
  $('profession').replaceChildren(
    ...professions.map((p) => el('option', { value: p.id, textContent: l.profession(p) })),
  );
  $('profession').value = state.profession.id;
}

// Only affects narrow screens; the list is always open on desktop.
function renderPickerToggle() {
  $('picker-toggle').textContent = state.pickerOpen ? t.closePicker : t.openPicker;
  $('picker-toggle').setAttribute('aria-expanded', String(state.pickerOpen));
  $('picker-body').classList.toggle('is-open', state.pickerOpen);
}

function searchTerms(recipe) {
  const p = state.profession;
  return [l.recipe(recipe), l.category(p, recipe.category), ...recipe.materials.map((m) => l.material(p, m.name))];
}

const stepText = (step) => t.routeStep(step.from, step.to, fmt(step.crafts));

function buildItem(recipe, detail) {
  const item = button('item', '', null, () => toggleRecipe(recipe));
  const name = el('span', { className: 'item-name', textContent: l.recipe(recipe) });
  if (detail) name.append(el('span', { className: 'item-detail', textContent: detail }));
  item.append(aria(el('span', { className: 'check' }), { 'aria-hidden': 'true' }), recipeIcon(state.profession, recipe), name);
  if (!isConfirmed(recipe)) item.append(exampleBadge(t.exampleShort));
  item.dataset.id = recipe.id;
  return el('li', {}, [item]);
}

/** Collapsible group listing a profession's leveling route in order. */
function buildRoute(steps, searching) {
  const group = el('details', { className: 'group route', open: searching || state.routeOpen }, [
    el('summary', { className: 'group-title', textContent: l.category(state.profession, state.profession.levelingRoute.name) }),
    el('ul', {}, steps.map((step) => buildItem(step.recipe, stepText(step)))),
  ]);
  if (!searching) group.addEventListener('toggle', () => (state.routeOpen = group.open));
  return group;
}

function renderItemList() {
  const needle = state.query.trim().toLowerCase();
  const route = state.profession.levelingRoute;
  // A search for the route's name shows the route; other searches list each recipe once.
  const routeMatch = Boolean(needle && route && [route.name, l.category(state.profession, route.name)].some((n) => n.toLowerCase().includes(needle)));
  const steps = !needle || routeMatch ? routeSteps(state.profession) : [];
  const groups = groupRecipes(filterRecipes(state.profession.recipes, state.query, searchTerms));
  if (groups.length === 0 && steps.length === 0) {
    $('item-list').replaceChildren(el('p', { className: 'empty', textContent: t.noMatch(state.query.trim()) }));
    return;
  }
  $('item-list').replaceChildren(
    ...(steps.length ? [buildRoute(steps, routeMatch)] : []),
    ...groups.map((group) =>
      el('div', { className: 'group' }, [
        el('p', { className: 'group-title', textContent: groupLabel(group) }),
        el('ul', {}, group.recipes.map((recipe) => buildItem(recipe))),
      ]),
    ),
  );
  markSelected();
}

function markSelected() {
  const ids = new Set(state.entries.filter((e) => e.profession === state.profession).map((e) => e.recipe.id));
  for (const item of $('item-list').querySelectorAll('.item')) {
    item.setAttribute('aria-pressed', String(ids.has(item.dataset.id)));
  }
}

function buildCard(entry, index) {
  const { recipe, profession } = entry;
  const name = l.recipe(recipe);
  const confirmed = isConfirmed(recipe);
  const professionName = l.profession(profession);

  const meta = el('p', { className: 'meta' });
  [
    recipe.skill ? `${professionName} ${recipe.skill}` : professionName,
    recipe.category ? l.category(profession, recipe.category) : null,
    recipe.requires ? t.requires(l.requires(profession, recipe.requires)) : null,
  ]
    .filter(Boolean)
    .forEach((part, i) => meta.append(i ? ' · ' : '', el('span', { textContent: part })));

  const remove = button('remove', '×', t.remove(name), () => {
    removeEntry(entry);
    const remaining = $('selected-list').querySelectorAll('.remove');
    const next = remaining[Math.min(index, remaining.length - 1)];
    (next ?? visiblePicker()).focus();
  });
  remove.title = t.remove(name);

  const body = el('div', { className: 'recipe-body' }, [
    el('div', { className: 'recipe-title' }, [
      el('h3', { textContent: name }),
      confirmed ? el('span', { className: 'badge badge-confirmed', textContent: t.confirmed }) : exampleBadge(t.example),
    ]),
    meta,
  ]);
  const description = l.description(recipe);
  if (description) body.append(el('p', { className: 'desc', textContent: description }));
  const steps = routeSteps(profession, recipe);
  if (steps.length) body.append(el('p', { className: 'route-note', textContent: t.routeOnCard(steps.map((s) => [s.from, s.to, fmt(s.crafts)])) }));

  const errorId = `quantity-error-${index}`;
  const error = aria(el('p', { id: errorId, className: 'error', hidden: true }), { role: 'alert' });
  const input = aria(el('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off', value: entry.input }), {
    'aria-label': t.quantityFor(name),
    'aria-describedby': errorId,
  });
  const step = (delta) => setQuantity((entry.quantity ?? entry.lastValid) + delta);
  const decrease = button('', '−', t.decrease(name), () => step(-1));
  const increase = button('', '+', t.increase(name), () => step(1));
  const presets = PRESETS.map((n) => button('', String(n), null, () => setQuantity(n)));
  const presetGroup = aria(el('div', { className: 'presets' }, presets), {
    role: 'group',
    'aria-label': t.presets(name),
  });
  const makes = el('p', { className: 'hint', hidden: itemsPerCraft(recipe) === 1 });

  function sync() {
    const valid = entry.quantity !== null;
    input.setAttribute('aria-invalid', String(!valid));
    error.hidden = valid;
    error.textContent = valid ? '' : t.quantityError(MIN_QUANTITY, fmt(MAX_QUANTITY));
    decrease.disabled = valid && entry.quantity <= MIN_QUANTITY;
    increase.disabled = valid && entry.quantity >= MAX_QUANTITY;
    presets.forEach((node, i) => node.setAttribute('aria-pressed', String(PRESETS[i] === entry.quantity)));
    makes.textContent = valid ? t.makes(fmt(itemsPerCraft(recipe) * entry.quantity)) : '';
  }

  function setQuantity(value) {
    entry.quantity = Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, value));
    entry.lastValid = entry.quantity;
    entry.input = input.value = String(entry.quantity);
    sync();
    renderMaterials();
  }

  input.addEventListener('input', () => {
    entry.input = input.value;
    entry.quantity = parseQuantity(input.value);
    if (entry.quantity !== null) entry.lastValid = entry.quantity;
    sync();
    renderMaterials();
  });
  input.addEventListener('focus', () => input.select());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      step(e.key === 'ArrowUp' ? 1 : -1);
    }
  });
  sync();

  const card = el('li', { className: 'recipe' }, [
    el('div', { className: 'recipe-head' }, [recipeIcon(profession, recipe, 'icon icon-lg'), body, remove]),
  ]);
  card.dataset.id = recipe.id;
  if (!confirmed) card.append(warning(t.exampleWarning));
  card.append(
    el('div', { className: 'quantity-row' }, [el('div', { className: 'stepper' }, [decrease, input, increase]), presetGroup]),
    makes,
    error,
  );

  return card;
}

function renderSelection() {
  const any = state.entries.length > 0;
  $('empty-state').hidden = any;
  $('selection').hidden = !any;
  $('materials-section').hidden = !any;
  $('selected-list').replaceChildren(...state.entries.map(buildCard));
  if (!any) state.pickerOpen = true;
  renderPickerToggle();
  renderSources();
  markSelected();
}

const link = (url, text) =>
  url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', textContent: text }) : text;

/** Lists each source once, with a link per item when several items share it. */
function renderSources() {
  const groups = new Map();
  for (const { profession, recipe } of state.entries) {
    const source = l.source(profession, recipe);
    if (!source) continue;
    if (!groups.has(source.label)) groups.set(source.label, []);
    groups.get(source.label).push({ name: l.recipe(recipe), url: safeSourceUrl(source.url) });
  }
  $('sources').hidden = groups.size === 0;
  $('sources').replaceChildren(
    ...[...groups].map(([label, items]) => {
      const line = el('p', { className: 'source' }, [t.source]);
      if (items.length === 1) {
        line.append(link(items[0].url, label));
        return line;
      }
      line.append(label, ' (');
      items.forEach((item, i) => line.append(i ? t.listSeparator : '', link(item.url, item.name)));
      line.append(')');
      return line;
    }),
  );
}

function breakdown(row) {
  const parts = [];
  row.parts.forEach((part, i) => {
    if (i) parts.push(' + ');
    parts.push(
      el('span', {
        className: 'nowrap',
        textContent: `${fmt(part.perCraft)} × ${fmt(part.quantity)}`,
        title: l.recipe(part.recipe),
      }),
    );
  });
  return parts;
}

function renderMaterials() {
  clearCopyStatus();
  const { entries } = state;
  const combined = entries.length > 1;
  const valid = entries.every((e) => e.quantity !== null);
  $('materials-title').textContent = combined ? t.combinedMaterials : t.materialsNeeded;
  $('calc-head').textContent = combined ? t.breakdown : t.each;
  document.querySelector('.materials').classList.toggle('is-combined', combined);
  $('fix-quantities').hidden = valid;
  $('materials-body').hidden = !valid;
  $('summary').textContent = '';
  $('materials').replaceChildren();
  if (!valid || entries.length === 0) return;

  const crafts = entries.reduce((sum, e) => sum + e.quantity, 0);
  if (combined) {
    $('summary').textContent = t.forItems(entries.length, crafts, fmt);
  } else {
    const perCraft = itemsPerCraft(entries[0].recipe);
    $('summary').textContent = t.forCrafts(crafts, fmt) + (perCraft === 1 ? '' : t.madeItems(fmt(perCraft * crafts)));
  }

  const unconfirmed = entries.filter((e) => !isConfirmed(e.recipe)).map((e) => l.recipe(e.recipe));
  $('totals-warning').hidden = unconfirmed.length === 0;
  $('totals-warning').replaceChildren(
    el('strong', { textContent: t.exampleWarningTitle }),
    ' ',
    t.totalsWarning(unconfirmed.join(t.listSeparator)),
  );

  $('materials').replaceChildren(
    ...combineMaterials(entries).map((row) => {
      const name = el('span', {}, [el('span', { className: 'material-name', textContent: l.combinedMaterial(row) })]);
      if (!row.confirmed) name.append(' ', exampleBadge(t.exampleShort));
      // Shown under the name on narrow screens, where the breakdown column is hidden.
      if (combined) name.append(el('span', { className: 'calc-inline' }, breakdown(row)));
      return el('tr', {}, [
        el('th', { scope: 'row' }, [
          el('span', { className: 'material' }, [makeIcon(materialIcon(row), 'icon icon-sm'), name]),
        ]),
        el('td', { className: 'num calc-col' }, breakdown(row)),
        el('td', { className: 'num total', textContent: fmt(row.total) }),
      ]);
    }),
  );
}

function visiblePicker() {
  return $('picker-toggle').offsetParent ? $('picker-toggle') : $('search');
}

function selectionChanged() {
  renderSelection();
  renderMaterials();
}

function removeEntry(entry) {
  state.entries = state.entries.filter((e) => e !== entry);
  selectionChanged();
}

function toggleRecipe(recipe) {
  const entry = findEntry(state.profession, recipe);
  if (entry) return removeEntry(entry);
  state.entries.push(createEntry(state.profession, recipe));
  selectionChanged();
}

let copyTimer;
function clearCopyStatus() {
  clearTimeout(copyTimer);
  $('copy-status').textContent = '';
}

async function copyList() {
  const text = formatShoppingList(state.entries, state.language);
  let message = t.copied;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    message = t.copyBlocked;
  }
  clearCopyStatus();
  $('copy-status').textContent = message;
  copyTimer = setTimeout(clearCopyStatus, 2500);
}

for (const node of document.querySelectorAll('[data-lang]')) {
  node.addEventListener('click', () => {
    if (node.dataset.lang === state.language) return;
    state.language = node.dataset.lang;
    saveLanguage(storage, state.language);
    applyLanguage();
  });
}
$('profession').addEventListener('change', (e) => {
  state.profession = professions.find((p) => p.id === e.target.value) ?? state.profession;
  state.query = '';
  state.routeOpen = false;
  $('item-list').scrollTop = 0;
  $('search').value = '';
  renderItemList();
});
$('picker-toggle').addEventListener('click', () => {
  state.pickerOpen = !state.pickerOpen;
  renderPickerToggle();
});
$('search').addEventListener('input', (e) => {
  state.query = e.target.value;
  renderItemList();
});
$('clear-all').addEventListener('click', () => {
  state.entries = [];
  selectionChanged();
  visiblePicker().focus();
});
$('copy').addEventListener('click', copyList);

applyLanguage();
