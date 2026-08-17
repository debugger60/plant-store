/* ==========================================================================
   BOTANICA — filter.js  (shop page)
   Client-side catalog filtering: search, care level, light, watering,
   category, price range, feature toggles, sorting, view mode, dismissible
   filter tags, pagination and the "no results" state.
   The same filter parameters are also supported by the backend at
   GET /api/plants?care_level=…&light_requirement=…&min_price=…&sort=…
   ========================================================================== */
(function () {
  'use strict';

  const state = {
    search: '',
    care: [],
    light: [],
    water: [],
    category: [],
    minPrice: 0,
    maxPrice: 200,
    petFriendly: false,
    airPurifying: false,
    onSale: false,
    sort: 'featured',
    view: 'grid',
    page: 1,
    perPage: 12,
  };

  const LABELS = {
    care: 'Care',
    light: 'Light',
    water: 'Water',
    category: 'Category',
  };

  const page = () => document.body.dataset.page;
  if (page() !== 'shop') return; // only runs on the shop page

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.from(document.querySelectorAll(sel)); }

  /* ── Read URL params (?q=, ?care_level=, ?light_requirement=) ─ */
  function parseUrlParams() {
    const p = new URLSearchParams(location.search);
    if (p.get('q')) state.search = p.get('q');
    if (p.get('care_level')) state.care = [p.get('care_level')];
    if (p.get('light_requirement')) state.light = [p.get('light_requirement')];
    if (p.get('category')) state.category = [p.get('category')];
  }

  /* ── Fill the sidebar with filter groups + live counts ───── */
  function buildSidebar() {
    const plants = window.Botanica.plants;
    const countFor = (fn) => plants.filter(fn).length;

    const groups = [
      { key: 'care', title: '📊 Care Level', options: [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['expert', 'Expert']], match: (p, v) => p.care_level === v },
      { key: 'light', title: '☀️ Light Requirement', options: [['low-light', 'Low Light'], ['indirect-light', 'Indirect Light'], ['bright-indirect', 'Bright Indirect'], ['full-sun', 'Full Sun']], match: (p, v) => p.light_requirement === v },
      { key: 'water', title: '💧 Watering Frequency', options: [['daily', 'Daily'], ['weekly', 'Weekly'], ['bi-weekly', 'Bi-weekly'], ['monthly', 'Monthly']], match: (p, v) => p.watering_frequency === v },
      { key: 'category', title: '🏷️ Category', options: [['tropical', 'Tropical'], ['succulent', 'Succulent'], ['flowering', 'Flowering'], ['air-purifying', 'Air Purifying'], ['herb', 'Herbs'], ['cactus', 'Cactus']], match: (p, v) => p.category.includes(v) },
    ];

    const host = $('#filterGroups');
    if (!host) return;
    host.innerHTML = groups.map((g) => `
      <div class="filter-group">
        <h4 class="filter-title">${g.title}</h4>
        ${g.options.map(([val, label]) => `
          <label>
            <input type="checkbox" data-group="${g.key}" value="${val}">
            <span>${label}</span>
            <span class="count">(${countFor((p) => g.match(p, val))})</span>
          </label>`).join('')}
      </div>`).join('') +
      `<div class="filter-group">
        <h4 class="filter-title">✅ Features</h4>
        <label><input type="checkbox" data-feature="petFriendly"> <span>🐾 Pet Friendly</span></label>
        <label><input type="checkbox" data-feature="airPurifying"> <span>💨 Air Purifying</span></label>
        <label><input type="checkbox" data-feature="onSale"> <span>🏷️ On Sale</span></label>
      </div>`;
  }

  /* ── Apply current state to the catalog ──────────────────── */
  function filteredPlants() {
    let list = window.Botanica.plants.slice();
    const q = state.search.trim().toLowerCase();
    const eff = (p) => (p.sale_price !== null && p.sale_price !== undefined ? p.sale_price : p.price);

    if (q) {
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        (p.scientific_name || '').toLowerCase().includes(q) ||
        p.category.some((c) => c.includes(q)) ||
        p.care_level.includes(q) ||
        p.light_requirement.includes(q) ||
        (p.tags || []).some((t) => t.includes(q))
      );
    }
    if (state.care.length) list = list.filter((p) => state.care.includes(p.care_level));
    if (state.light.length) list = list.filter((p) => state.light.includes(p.light_requirement));
    if (state.water.length) list = list.filter((p) => state.water.includes(p.watering_frequency));
    if (state.category.length) list = list.filter((p) => p.category.some((c) => state.category.includes(c)));
    if (state.petFriendly) list = list.filter((p) => p.pet_friendly);
    if (state.airPurifying) list = list.filter((p) => p.air_purifying);
    if (state.onSale) list = list.filter((p) => p.sale_price !== null && p.sale_price !== undefined);
    list = list.filter((p) => eff(p) >= state.minPrice && eff(p) <= state.maxPrice);

    switch (state.sort) {
      case 'price_asc': list.sort((a, b) => eff(a) - eff(b)); break;
      case 'price_desc': list.sort((a, b) => eff(b) - eff(a)); break;
      case 'rating': list.sort((a, b) => b.rating - a.rating); break;
      case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'newest': list.reverse(); break;
      default: list.sort((a, b) => (b.featured - a.featured) || (b.bestseller - a.bestseller) || (b.rating - a.rating));
    }
    return list;
  }

  /* ── Render products + pagination + tags + count ─────────── */
  function render() {
    const grid = $('#productsGrid');
    if (!grid) return;
    const list = filteredPlants();
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / state.perPage));
    if (state.page > pages) state.page = pages;
    const start = (state.page - 1) * state.perPage;
    const slice = list.slice(start, start + state.perPage);

    $('#resultsCount').textContent = `Showing ${total ? start + 1 : 0}–${Math.min(start + state.perPage, total)} of ${total} plants`;
    $('#productsGrid').classList.toggle('list-view', state.view === 'list');
    grid.innerHTML = slice.map((p) => window.Botanica.renderCard(p)).join('');

    // Reveal the fresh cards
    if (window.__revealAfterRender) window.__revealAfterRender();

    // No results state
    $('#noResults').classList.toggle('show', total === 0);

    renderTags();
    renderPagination(pages);
  }

  function renderTags() {
    const host = $('#filterTags');
    if (!host) return;
    const tags = [];
    const push = (group, val, label) => tags.push(`<span class="filter-tag">${label}<button data-tag-group="${group}" data-tag-val="${val}">✕</button></span>`);
    state.care.forEach((v) => push('care', v, v));
    state.light.forEach((v) => push('light', v, v.replace(/-/g, ' ')));
    state.water.forEach((v) => push('water', v, v));
    state.category.forEach((v) => push('category', v, v.replace(/-/g, ' ')));
    if (state.petFriendly) tags.push(`<span class="filter-tag">Pet Friendly<button data-tag-feature="petFriendly">✕</button></span>`);
    if (state.airPurifying) tags.push(`<span class="filter-tag">Air Purifying<button data-tag-feature="airPurifying">✕</button></span>`);
    if (state.onSale) tags.push(`<span class="filter-tag">On Sale<button data-tag-feature="onSale">✕</button></span>`);
    if (state.minPrice > 0 || state.maxPrice < 200) tags.push(`<span class="filter-tag">$${state.minPrice} – $${state.maxPrice}<button data-tag-price="1">✕</button></span>`);
    if (state.search) tags.push(`<span class="filter-tag">"${state.search}"<button data-tag-search="1">✕</button></span>`);
    host.innerHTML = tags.join('');
  }

  function renderPagination(pages) {
    const host = $('#pagination');
    if (!host) return;
    if (pages <= 1) { host.innerHTML = ''; return; }
    let html = `<button class="page-btn" data-page="${Math.max(1, state.page - 1)}" ${state.page === 1 ? 'disabled' : ''}>‹</button>`;
    for (let i = 1; i <= pages; i++) {
      html += `<button class="page-btn ${i === state.page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    html += `<button class="page-btn" data-page="${Math.min(pages, state.page + 1)}" ${state.page === pages ? 'disabled' : ''}>›</button>`;
    host.innerHTML = html;
  }

  /* ── Sync sidebar controls to state ──────────────────────── */
  function syncControls() {
    $$('#filterGroups input[type=checkbox]').forEach((cb) => {
      if (cb.dataset.feature) {
        cb.checked = state[cb.dataset.feature];
      } else {
        cb.checked = state[cb.dataset.group].includes(cb.value);
      }
    });
    $('#searchFilter').value = state.search;
    $('#priceMin').value = state.minPrice;
    $('#priceMax').value = state.maxPrice;
    $('#priceMinVal').textContent = '$' + state.minPrice;
    $('#priceMaxVal').textContent = '$' + state.maxPrice;
  }

  /* ── Bind all controls ───────────────────────────────────── */
  function bindControls() {
    // Search
    let debounce;
    $('#searchFilter').addEventListener('input', (e) => {
      clearTimeout(debounce);
      debounce = setTimeout(() => { state.search = e.target.value; state.page = 1; render(); }, 220);
    });

    // Checkboxes
    $('#filterGroups').addEventListener('change', (e) => {
      const cb = e.target;
      if (cb.dataset.feature) {
        state[cb.dataset.feature] = cb.checked;
      } else if (cb.dataset.group) {
        const arr = state[cb.dataset.group];
        if (cb.checked && !arr.includes(cb.value)) arr.push(cb.value);
        else if (!cb.checked) { const i = arr.indexOf(cb.value); if (i > -1) arr.splice(i, 1); }
      }
      state.page = 1;
      render();
    });

    // Price sliders
    const clamp = () => {
      if (state.minPrice > state.maxPrice) state.minPrice = state.maxPrice;
    };
    $('#priceMin').addEventListener('input', (e) => { state.minPrice = parseInt(e.target.value, 10); clamp(); syncControls(); state.page = 1; render(); });
    $('#priceMax').addEventListener('input', (e) => { state.maxPrice = parseInt(e.target.value, 10); clamp(); syncControls(); state.page = 1; render(); });

    // Sort
    $('#sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; state.page = 1; render(); });

    // View toggle
    $('#gridViewBtn').addEventListener('click', () => { state.view = 'grid'; syncView(); render(); });
    $('#listViewBtn').addEventListener('click', () => { state.view = 'list'; syncView(); render(); });
    const syncView = () => {
      $('#gridViewBtn').classList.toggle('active', state.view === 'grid');
      $('#listViewBtn').classList.toggle('active', state.view === 'list');
    };

    // Filter tag dismissal
    $('#filterTags').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tag-group], button[data-tag-feature], button[data-tag-price], button[data-tag-search]');
      if (!btn) return;
      if (btn.dataset.tagGroup) {
        const arr = state[btn.dataset.tagGroup];
        const i = arr.indexOf(btn.dataset.tagVal);
        if (i > -1) arr.splice(i, 1);
      } else if (btn.dataset.tagFeature) state[btn.dataset.tagFeature] = false;
      else if (btn.dataset.tagPrice !== undefined) { state.minPrice = 0; state.maxPrice = 200; }
      else if (btn.dataset.tagSearch !== undefined) state.search = '';
      syncControls();
      state.page = 1;
      render();
    });

    // Pagination
    $('#pagination').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-page]');
      if (btn && !btn.disabled) { state.page = parseInt(btn.dataset.page, 10); render(); window.scrollTo({ top: $('#productsGrid').getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' }); }
    });

    // Clear all
    $('#clearFilters').addEventListener('click', () => {
      Object.assign(state, { search: '', care: [], light: [], water: [], category: [], minPrice: 0, maxPrice: 200, petFriendly: false, airPurifying: false, onSale: false, page: 1 });
      syncControls();
      render();
    });
    $('#clearNoResults').addEventListener('click', () => { $('#clearFilters').click(); });

    // Mobile filter sheet
    $('#mobileFilterBtn').addEventListener('click', () => { $('#filters').classList.add('open'); $('#filterOverlay').classList.add('open'); });
    $('#filtersClose').addEventListener('click', () => { $('#filters').classList.remove('open'); $('#filterOverlay').classList.remove('open'); });
    $('#filterOverlay').addEventListener('click', () => { $('#filters').classList.remove('open'); $('#filterOverlay').classList.remove('open'); });
  }

  /* ── Boot (wait for catalog) ──────────────────────────────── */
  function boot() {
    buildSidebar();
    parseUrlParams();
    syncControls();
    bindControls();
    render();
    console.log('[filter] shop ready —', window.Botanica.plants.length, 'plants loaded');
  }

  if (window.Botanica && window.Botanica.ready) boot();
  else window.addEventListener('botanica:ready', boot);
})();
