import './style.css';
import { professions } from './data/index.js';
import {
  MAX_QUANTITY,
  MIN_QUANTITY,
  filterRecipes,
  formatShoppingList,
  groupRecipes,
  isConfirmed,
  itemsPerCraft,
  parseQuantity,
  safeSourceUrl,
  scaleMaterials,
} from './calculator.js';

const $ = (id) => document.getElementById(id);
const numberFormat = new Intl.NumberFormat('en-US');
const fmt = (n) => numberFormat.format(n);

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

const state = {
  profession: professions[0],
  recipe: professions[0].recipes[0],
  quantity: 1,
  lastValid: 1,
  query: '',
};

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

function paintIcon(node, recipe) {
  const shape = ICONS[state.profession.icons?.[recipe.category]] ?? ICONS.gem;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  for (const [d, filled] of shape) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', filled ? 'currentColor' : 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.6');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
  }
  node.style.setProperty('--tint', recipe.color ?? '#e3b866');
  node.replaceChildren(svg);
}

function renderProfessions() {
  $('profession').replaceChildren(
    ...professions.map((p) => el('option', { value: p.id, textContent: p.name })),
  );
  $('profession').value = state.profession.id;
}

function renderItemSelect() {
  $('item-select').replaceChildren(
    ...groupRecipes(state.profession.recipes).map((group) =>
      el(
        'optgroup',
        { label: group.category },
        group.recipes.map((r) =>
          el('option', { value: r.id, textContent: isConfirmed(r) ? r.name : `${r.name} (example data)` }),
        ),
      ),
    ),
  );
  $('item-select').value = state.recipe.id;
}

function renderItemList() {
  const groups = groupRecipes(filterRecipes(state.profession.recipes, state.query));
  if (groups.length === 0) {
    $('item-list').replaceChildren(
      el('p', { className: 'empty', textContent: `No items match “${state.query.trim()}”.` }),
    );
    return;
  }
  $('item-list').replaceChildren(
    ...groups.map((group) =>
      el('div', { className: 'group' }, [
        el('p', { className: 'group-title', textContent: group.category }),
        el(
          'ul',
          {},
          group.recipes.map((recipe) => {
            const icon = el('span', { className: 'icon' });
            icon.setAttribute('aria-hidden', 'true');
            paintIcon(icon, recipe);
            const button = el('button', { type: 'button', className: 'item' }, [
              icon,
              el('span', { className: 'item-name', textContent: recipe.name }),
            ]);
            if (!isConfirmed(recipe)) {
              button.append(el('span', { className: 'badge badge-example', textContent: 'Example' }));
            }
            button.dataset.id = recipe.id;
            button.addEventListener('click', () => selectRecipe(recipe.id));
            return el('li', {}, [button]);
          }),
        ),
      ]),
    ),
  );
  markSelected();
}

function markSelected() {
  for (const button of $('item-list').querySelectorAll('.item')) {
    button.setAttribute('aria-pressed', String(button.dataset.id === state.recipe.id));
  }
}

function renderRecipe() {
  const { recipe, profession } = state;
  const confirmed = isConfirmed(recipe);
  paintIcon($('recipe-icon'), recipe);
  $('recipe-name').textContent = recipe.name;
  $('recipe-meta').textContent = [
    recipe.skill ? `${profession.name} ${recipe.skill}` : profession.name,
    recipe.category,
    recipe.requires ? `Requires ${recipe.requires}` : null,
  ]
    .filter(Boolean)
    .map((part) => part.replaceAll(' ', '\u00a0'))
    .join(' · ');

  $('status').textContent = confirmed ? 'Confirmed recipe' : 'Example data';
  $('status').className = `badge ${confirmed ? 'badge-confirmed' : 'badge-example'}`;
  $('example-warning').hidden = confirmed;

  $('recipe-desc').textContent = recipe.description ?? '';
  $('recipe-desc').hidden = !recipe.description;

  const source = $('source');
  source.replaceChildren();
  source.hidden = !recipe.source?.label;
  if (recipe.source?.label) {
    const url = safeSourceUrl(recipe.source.url);
    source.append(
      'Source: ',
      url
        ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', textContent: recipe.source.label })
        : recipe.source.label,
    );
  }
}

function renderMaterials() {
  const { recipe, quantity } = state;
  const valid = quantity !== null;
  $('quantity').setAttribute('aria-invalid', String(!valid));
  $('quantity-error').hidden = valid;
  $('quantity-error').textContent = valid
    ? ''
    : `Enter a whole number from ${MIN_QUANTITY} to ${fmt(MAX_QUANTITY)}.`;
  $('materials-section').hidden = !valid;
  $('decrease').disabled = valid && quantity <= MIN_QUANTITY;
  $('increase').disabled = valid && quantity >= MAX_QUANTITY;
  for (const button of document.querySelectorAll('[data-qty]')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.qty) === quantity));
  }
  clearCopyStatus();
  if (!valid) {
    $('materials').replaceChildren();
    return;
  }

  const crafts = `${fmt(quantity)} ${quantity === 1 ? 'craft' : 'crafts'}`;
  const perCraft = itemsPerCraft(recipe);
  $('summary').textContent = perCraft === 1 ? `For ${crafts}` : `For ${crafts} (${fmt(perCraft * quantity)} items)`;

  $('materials').replaceChildren(
    ...scaleMaterials(recipe, quantity).map((m) =>
      el('tr', {}, [
        el('th', { scope: 'row', textContent: m.name }),
        el('td', { className: 'num calc-col', textContent: `${fmt(m.perCraft)} × ${fmt(quantity)}` }),
        el('td', { className: 'num total', textContent: fmt(m.total) }),
      ]),
    ),
  );
}

function selectRecipe(id) {
  state.recipe = state.profession.recipes.find((r) => r.id === id) ?? state.recipe;
  $('item-select').value = state.recipe.id;
  markSelected();
  renderRecipe();
  renderMaterials();
}

function selectProfession(id) {
  state.profession = professions.find((p) => p.id === id) ?? state.profession;
  state.recipe = state.profession.recipes[0];
  state.query = '';
  $('search').value = '';
  renderItemSelect();
  renderItemList();
  renderRecipe();
  renderMaterials();
}

function setQuantity(value) {
  state.quantity = Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, value));
  state.lastValid = state.quantity;
  $('quantity').value = String(state.quantity);
  renderMaterials();
}

let copyTimer;
function clearCopyStatus() {
  clearTimeout(copyTimer);
  $('copy-status').textContent = '';
}

async function copyList() {
  const text = formatShoppingList(state.recipe, state.quantity);
  let message = 'Copied';
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    message = 'Copying is blocked in this browser.';
  }
  clearCopyStatus();
  $('copy-status').textContent = message;
  copyTimer = setTimeout(clearCopyStatus, 2500);
}

$('profession').addEventListener('change', (e) => selectProfession(e.target.value));
$('item-select').addEventListener('change', (e) => selectRecipe(e.target.value));
$('search').addEventListener('input', (e) => {
  state.query = e.target.value;
  renderItemList();
});
$('quantity').addEventListener('input', (e) => {
  state.quantity = parseQuantity(e.target.value);
  if (state.quantity !== null) state.lastValid = state.quantity;
  renderMaterials();
});
$('quantity').addEventListener('focus', (e) => e.target.select());
$('quantity').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    setQuantity((state.quantity ?? state.lastValid) + (e.key === 'ArrowUp' ? 1 : -1));
  }
});
$('decrease').addEventListener('click', () => setQuantity((state.quantity ?? state.lastValid) - 1));
$('increase').addEventListener('click', () => setQuantity((state.quantity ?? state.lastValid) + 1));
for (const button of document.querySelectorAll('[data-qty]')) {
  button.addEventListener('click', () => setQuantity(Number(button.dataset.qty)));
}
$('copy').addEventListener('click', copyList);

renderProfessions();
selectProfession(state.profession.id);
