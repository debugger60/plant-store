/* ==========================================================================
   BOTANICA — main.js
   Central module: catalog loading (API → fallback), shared plant-card
   renderer, and page initialisers for home, product detail, about,
   contact, plus the global quick-view modal, smart search, plant quiz,
   care calculator, light meter, testimonials and newsletter.
   ========================================================================== */
(function () {
  'use strict';

  /* ── Fallback catalog (used when the API is unreachable) ──── */
  const IMG = (s) => 'images/plants/' + s + '.jpg';
  const FALLBACK_PLANTS = [
    { id: 'monstera-deliciosa', name: 'Monstera Deliciosa', scientific_name: 'Monstera deliciosa', price: 59.99, sale_price: 49.99, category: ['tropical', 'air-purifying'], care_level: 'intermediate', light_requirement: 'bright-indirect', watering_frequency: 'weekly', humidity: 'high', temperature_range: '65-85°F', pet_friendly: false, air_purifying: true, description: 'The iconic Swiss Cheese Plant with dramatic split leaves that turn any room into a tropical statement.', care_tips: ['Rotate the pot every two weeks.', 'Wipe leaves monthly.', 'Provide a moss pole once it climbs.'], benefits: ['Filters indoor air', 'Visual drama', 'Easy to propagate'], height: '2-4 ft', pot_size: '10 inch', stock: 24, images: [IMG('monstera')], rating: 4.9, reviews_count: 342, tags: ['tropical', 'statement'], featured: true, bestseller: true },
    { id: 'snake-plant', name: 'Snake Plant', scientific_name: 'Dracaena trifasciata', price: 34.99, sale_price: null, category: ['air-purifying'], care_level: 'beginner', light_requirement: 'low-light', watering_frequency: 'bi-weekly', humidity: 'low', temperature_range: '60-85°F', pet_friendly: false, air_purifying: true, description: 'The ultimate un-killable plant — sculptural upright leaves for beginners and busy people.', care_tips: ['Let soil dry fully between waterings.', 'Avoid water in the leaf rosette.', 'Thrives in almost any light.'], benefits: ['Oxygen at night', 'Nearly indestructible', 'Great for bedrooms'], height: '1-3 ft', pot_size: '8 inch', stock: 40, images: [IMG('snake-plant')], rating: 4.8, reviews_count: 518, tags: ['beginner', 'low-light'], featured: true, bestseller: true },
    { id: 'golden-pothos', name: 'Golden Pothos', scientific_name: 'Epipremnum aureum', price: 24.99, sale_price: 19.99, category: ['tropical', 'air-purifying'], care_level: 'beginner', light_requirement: 'low-light', watering_frequency: 'weekly', humidity: 'medium', temperature_range: '60-80°F', pet_friendly: false, air_purifying: true, description: 'A lush trailing vine with golden heart-shaped leaves — fast, forgiving and beautiful.', care_tips: ['Trim long vines to stay bushy.', 'Water when top 2" of soil is dry.', 'Yellow leaves = over-watering.'], benefits: ['Removes toxins', 'Trails to 10 ft', 'Easy to propagate'], height: '6-10 ft (trailing)', pot_size: '6 inch', stock: 35, images: [IMG('pothos')], rating: 4.7, reviews_count: 289, tags: ['trailing', 'beginner'], featured: true, bestseller: false },
    { id: 'peace-lily', name: 'Peace Lily', scientific_name: 'Spathiphyllum wallisii', price: 29.99, sale_price: null, category: ['flowering', 'air-purifying'], care_level: 'beginner', light_requirement: 'indirect-light', watering_frequency: 'weekly', humidity: 'high', temperature_range: '65-80°F', pet_friendly: false, air_purifying: true, description: 'Elegant dark foliage crowned with white blooms that tells you when it is thirsty.', care_tips: ['Water when leaves droop slightly.', 'Mist regularly.', 'Wipe dust from leaves.'], benefits: ['Blooms often', 'NASA air purifier', 'Low effort'], height: '1-3 ft', pot_size: '8 inch', stock: 30, images: [IMG('peace-lily')], rating: 4.6, reviews_count: 214, tags: ['flowering', 'beginner'], featured: true, bestseller: false },
    { id: 'fiddle-leaf-fig', name: 'Fiddle Leaf Fig', scientific_name: 'Ficus lyrata', price: 79.99, sale_price: 69.99, category: ['tropical'], care_level: 'expert', light_requirement: 'bright-indirect', watering_frequency: 'weekly', humidity: 'medium', temperature_range: '65-75°F', pet_friendly: false, air_purifying: false, description: 'Huge violin-shaped leaves on a sculptural trunk — the designer favourite.', care_tips: ['Bright indirect light, no drafts.', 'Water when top inch is dry.', 'Do not move it often.'], benefits: ['Focal point', 'Grows into a tree', 'Prestige plant'], height: '3-6 ft', pot_size: '12 inch', stock: 12, images: [IMG('fiddle-leaf-fig')], rating: 4.5, reviews_count: 167, tags: ['statement', 'expert'], featured: true, bestseller: false },
    { id: 'zz-plant', name: 'ZZ Plant', scientific_name: 'Zamioculcas zamiifolia', price: 39.99, sale_price: null, category: ['air-purifying'], care_level: 'beginner', light_requirement: 'low-light', watering_frequency: 'bi-weekly', humidity: 'low', temperature_range: '60-75°F', pet_friendly: false, air_purifying: true, description: 'Glossy waxy leaves that thrive on neglect — perfect for offices and dim corners.', care_tips: ['Water every 2-3 weeks.', 'Tolerates fluorescent light.', 'Do not over-prune.'], benefits: ['Nearly indestructible', 'Office perfect', 'Very low light'], height: '1-3 ft', pot_size: '8 inch', stock: 28, images: [IMG('zz-plant')], rating: 4.7, reviews_count: 198, tags: ['beginner', 'office'], featured: true, bestseller: false },
    { id: 'spider-plant', name: 'Spider Plant', scientific_name: 'Chlorophytum comosum', price: 19.99, sale_price: 15.99, category: ['air-purifying'], care_level: 'beginner', light_requirement: 'indirect-light', watering_frequency: 'weekly', humidity: 'medium', temperature_range: '60-75°F', pet_friendly: true, air_purifying: true, description: 'Arching striped leaves with cute baby plantlets — non-toxic and wonderfully easy.', care_tips: ['Keep soil lightly moist in summer.', 'Pot the babies for free plants.', 'Brown tips = dry air.'], benefits: ['Safe for pets', 'Free baby plants', 'Cleans air'], height: '1-2 ft', pot_size: '6 inch', stock: 45, images: [IMG('spider-plant')], rating: 4.6, reviews_count: 233, tags: ['pet-friendly', 'hanging'], featured: true, bestseller: true },
    { id: 'aloe-vera', name: 'Aloe Vera', scientific_name: 'Aloe barbadensis miller', price: 18.99, sale_price: null, category: ['succulent'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'monthly', humidity: 'low', temperature_range: '55-80°F', pet_friendly: false, air_purifying: true, description: 'The medicinal succulent with soothing gel — perfect for a sunny kitchen sill.', care_tips: ['Water deeply once a month.', 'Give as much sun as possible.', 'Harvest outer leaves.'], benefits: ['Soothing gel', 'Low maintenance', 'Sun loving'], height: '1-2 ft', pot_size: '6 inch', stock: 50, images: [IMG('aloe-vera')], rating: 4.7, reviews_count: 301, tags: ['succulent', 'medicinal'], featured: true, bestseller: false },
    { id: 'boston-fern', name: 'Boston Fern', scientific_name: 'Nephrolepis exaltata', price: 32.99, sale_price: null, category: ['tropical', 'air-purifying'], care_level: 'intermediate', light_requirement: 'indirect-light', watering_frequency: 'daily', humidity: 'high', temperature_range: '60-75°F', pet_friendly: true, air_purifying: true, description: 'A cloud of feathery fronds that loves humidity — ideal for bathrooms and kitchens.', care_tips: ['Keep soil consistently moist.', 'Mist daily or use a pebble tray.', 'Trim yellow fronds.'], benefits: ['Natural humidifier', 'Pet friendly', 'Lush and full'], height: '1-3 ft', pot_size: '8 inch', stock: 18, images: [IMG('boston-fern')], rating: 4.5, reviews_count: 142, tags: ['fern', 'pet-friendly'], featured: false, bestseller: false },
    { id: 'rubber-plant', name: 'Rubber Plant', scientific_name: 'Ficus elastica', price: 44.99, sale_price: 39.99, category: ['tropical'], care_level: 'intermediate', light_requirement: 'bright-indirect', watering_frequency: 'weekly', humidity: 'medium', temperature_range: '60-78°F', pet_friendly: false, air_purifying: true, description: 'Large polished burgundy-green leaves that grow tall and architectural.', care_tips: ['Let top inch of soil dry first.', 'Bright indirect light for colour.', 'Wipe leaves monthly.'], benefits: ['Architectural form', 'Air purifying', 'Grows to 8 ft'], height: '2-6 ft', pot_size: '10 inch', stock: 20, images: [IMG('rubber-plant')], rating: 4.6, reviews_count: 176, tags: ['tropical', 'statement'], featured: false, bestseller: true },
    { id: 'phalaenopsis-orchid', name: 'Phalaenopsis Orchid', scientific_name: 'Phalaenopsis amabilis', price: 49.99, sale_price: null, category: ['flowering'], care_level: 'expert', light_requirement: 'bright-indirect', watering_frequency: 'weekly', humidity: 'high', temperature_range: '65-80°F', pet_friendly: true, air_purifying: false, description: 'Moth orchids bloom for months with delicate sprays of long-lasting flowers.', care_tips: ['Soak the bark, never the crown.', 'Bright indirect light.', 'Cut stem above a node to rebloom.'], benefits: ['Blooms 2-4 months', 'Pet friendly', 'Elegant gift'], height: '1-2 ft', pot_size: '5 inch', stock: 15, images: [IMG('orchid')], rating: 4.8, reviews_count: 128, tags: ['flowering', 'gift'], featured: false, bestseller: true },
    { id: 'echeveria-rosette', name: 'Echeveria Rosette', scientific_name: 'Echeveria elegans', price: 12.99, sale_price: 9.99, category: ['succulent'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'monthly', humidity: 'low', temperature_range: '60-80°F', pet_friendly: true, air_purifying: false, description: 'A perfect geometric rosette of pastel leaves — a living sculpture for sunny spots.', care_tips: ['Water only when bone dry.', '4-6 hours of sun for colour.', 'Avoid water on the rosette.'], benefits: ['Drought proof', 'Desk sized', 'Pet friendly'], height: '4-8 in', pot_size: '4 inch', stock: 60, images: [IMG('echeveria')], rating: 4.7, reviews_count: 265, tags: ['succulent', 'small'], featured: false, bestseller: true },
    { id: 'zebra-haworthia', name: 'Zebra Haworthia', scientific_name: 'Haworthiopsis fasciata', price: 14.99, sale_price: null, category: ['succulent'], care_level: 'beginner', light_requirement: 'bright-indirect', watering_frequency: 'bi-weekly', humidity: 'low', temperature_range: '60-80°F', pet_friendly: true, air_purifying: false, description: 'Pointed leaves banded with bright white stripes — a tiny zebra for any shelf.', care_tips: ['Bright but indirect light.', 'Water every 2 weeks.', 'Repot only when crowded.'], benefits: ['Pet friendly', 'Thrives on neglect', 'Desk friendly'], height: '4-8 in', pot_size: '4 inch', stock: 42, images: [IMG('haworthia')], rating: 4.6, reviews_count: 158, tags: ['succulent', 'small'], featured: false, bestseller: false },
    { id: 'jade-plant', name: 'Jade Plant', scientific_name: 'Crassula ovata', price: 21.99, sale_price: null, category: ['succulent'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'bi-weekly', humidity: 'low', temperature_range: '60-75°F', pet_friendly: false, air_purifying: false, description: 'Thick glossy coin-shaped leaves on a woody trunk — a symbol of good luck.', care_tips: ['Bright sun, dry soil.', 'Pinch tips to keep bushy.', 'Winter rest helps branching.'], benefits: ['Considered lucky', 'Lives decades', 'Low maintenance'], height: '1-3 ft', pot_size: '6 inch', stock: 26, images: [IMG('jade-plant')], rating: 4.6, reviews_count: 187, tags: ['succulent', 'lucky'], featured: false, bestseller: false },
    { id: 'string-of-pearls', name: 'String of Pearls', scientific_name: 'Curio rowleyanus', price: 26.99, sale_price: 22.99, category: ['succulent'], care_level: 'intermediate', light_requirement: 'bright-indirect', watering_frequency: 'bi-weekly', humidity: 'low', temperature_range: '60-80°F', pet_friendly: false, air_purifying: false, description: 'Delicate bead-like strands that spill over the pot like a living necklace.', care_tips: ['Water when pearls look wrinkled.', 'Bright light, no harsh sun.', 'Keep pot top in light too.'], benefits: ['Unique trailing look', 'Compact roots', 'Low water needs'], height: '1-3 ft (trailing)', pot_size: '5 inch', stock: 22, images: [IMG('string-of-pearls')], rating: 4.5, reviews_count: 134, tags: ['succulent', 'trailing'], featured: false, bestseller: false },
    { id: 'burros-tail', name: "Burro's Tail", scientific_name: 'Sedum morganianum', price: 23.99, sale_price: null, category: ['succulent'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'bi-weekly', humidity: 'low', temperature_range: '60-80°F', pet_friendly: true, air_purifying: false, description: 'Plump overlapping leaves drape in thick braids — a wonderful hanging succulent.', care_tips: ['Water when soil is dry.', 'Hang where it will not be bumped.', 'Root fallen leaves into new plants.'], benefits: ['Pet friendly', 'Easy to propagate', 'Drought tolerant'], height: '1-3 ft (trailing)', pot_size: '5 inch', stock: 24, images: [IMG('burros-tail')], rating: 4.6, reviews_count: 149, tags: ['succulent', 'trailing'], featured: false, bestseller: false },
    { id: 'basil', name: 'Basil', scientific_name: 'Ocimum basilicum', price: 8.99, sale_price: null, category: ['herb'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'daily', humidity: 'medium', temperature_range: '65-85°F', pet_friendly: true, air_purifying: false, description: 'Fragrant and fast-growing — fresh pesto and caprese all season from your windowsill.', care_tips: ['Water daily in warm weather.', 'Pinch off flower buds.', 'Harvest from the top.'], benefits: ['Fresh cooking herb', 'Sweet fragrance', 'Fast growing'], height: '1-2 ft', pot_size: '6 inch', stock: 55, images: [IMG('basil')], rating: 4.7, reviews_count: 208, tags: ['herb', 'edible'], featured: false, bestseller: true },
    { id: 'mint', name: 'Mint', scientific_name: 'Mentha spicata', price: 7.99, sale_price: 6.49, category: ['herb'], care_level: 'beginner', light_requirement: 'indirect-light', watering_frequency: 'daily', humidity: 'medium', temperature_range: '55-80°F', pet_friendly: true, air_purifying: false, description: 'Cool, invigorating and practically unstoppable — fresh mojitos and teas anytime.', care_tips: ['Keep soil moist.', 'Grow in its own pot.', 'Cut back regularly.'], benefits: ['Edible year-round', 'Refreshing scent', 'Very easy'], height: '1-2 ft', pot_size: '6 inch', stock: 48, images: [IMG('mint')], rating: 4.6, reviews_count: 173, tags: ['herb', 'edible'], featured: false, bestseller: false },
    { id: 'rosemary', name: 'Rosemary', scientific_name: 'Salvia rosmarinus', price: 9.99, sale_price: null, category: ['herb'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'weekly', humidity: 'low', temperature_range: '55-80°F', pet_friendly: true, air_purifying: false, description: 'A woody aromatic herb with pine fragrance — loves sun and seasons roasts beautifully.', care_tips: ['Let soil dry between waterings.', '6 hours of sun daily.', 'Trim sprigs regularly.'], benefits: ['Aromatic and edible', 'Drought tolerant', 'Repels pests'], height: '1-3 ft', pot_size: '6 inch', stock: 38, images: [IMG('rosemary')], rating: 4.7, reviews_count: 161, tags: ['herb', 'edible'], featured: false, bestseller: false },
    { id: 'golden-barrel-cactus', name: 'Golden Barrel Cactus', scientific_name: 'Echinocactus grusonii', price: 17.99, sale_price: null, category: ['cactus', 'succulent'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'monthly', humidity: 'low', temperature_range: '60-85°F', pet_friendly: false, air_purifying: false, description: 'A perfectly round globe of golden spines — nearly maintenance-free desert charm.', care_tips: ['Water once a month.', 'Full sun keeps it golden.', 'Use cactus soil.'], benefits: ['Very low maintenance', 'Long lived', 'Striking form'], height: '6-12 in', pot_size: '6 inch', stock: 32, images: [IMG('golden-barrel-cactus')], rating: 4.6, reviews_count: 121, tags: ['cactus', 'desert'], featured: false, bestseller: false },
    { id: 'saguaro-cactus', name: 'Saguaro Cactus', scientific_name: 'Carnegiea gigantea', price: 29.99, sale_price: null, category: ['cactus', 'succulent'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'monthly', humidity: 'low', temperature_range: '60-90°F', pet_friendly: false, air_purifying: false, description: 'The iconic desert cactus in miniature — a sculptural, low-water statement.', care_tips: ['Sunniest spot you have.', 'Water monthly in summer.', 'Handle with thick gloves!'], benefits: ['Iconic silhouette', 'Decades of life', 'Minimal water'], height: '1-2 ft', pot_size: '6 inch', stock: 16, images: [IMG('saguaro-cactus')], rating: 4.5, reviews_count: 97, tags: ['cactus', 'desert'], featured: false, bestseller: false },
    { id: 'prickly-pear', name: 'Prickly Pear Cactus', scientific_name: 'Opuntia ficus-indica', price: 19.99, sale_price: 16.99, category: ['cactus', 'succulent'], care_level: 'beginner', light_requirement: 'full-sun', watering_frequency: 'monthly', humidity: 'low', temperature_range: '60-85°F', pet_friendly: false, air_purifying: false, description: 'Flat paddle-shaped pads that grow new segments each summer and can even fruit.', care_tips: ['Full sun and dry soil.', 'Water monthly in season.', 'Stand a pad in soil to propagate.'], benefits: ['Edible fruit potential', 'Rapid growth', 'Desert aesthetic'], height: '1-2 ft', pot_size: '6 inch', stock: 20, images: [IMG('prickly-pear')], rating: 4.5, reviews_count: 104, tags: ['cactus', 'edible'], featured: false, bestseller: false },
    { id: 'chinese-money-plant', name: 'Chinese Money Plant', scientific_name: 'Pilea peperomioides', price: 16.99, sale_price: null, category: ['tropical'], care_level: 'beginner', light_requirement: 'bright-indirect', watering_frequency: 'weekly', humidity: 'medium', temperature_range: '60-80°F', pet_friendly: true, air_purifying: false, description: 'Round coin-like leaves on delicate stems — the beloved, pet-friendly pancake plant.', care_tips: ['Rotate weekly for even growth.', 'Water when top inch is dry.', 'Repot the pups to multiply.'], benefits: ['Pet friendly', 'Shares free pups', 'Charming leaves'], height: '8-12 in', pot_size: '5 inch', stock: 34, images: [IMG('pilea')], rating: 4.7, reviews_count: 219, tags: ['pet-friendly', 'cute'], featured: false, bestseller: true },
    { id: 'calathea-orbifolia', name: 'Calathea Orbifolia', scientific_name: 'Goeppertia orbifolia', price: 36.99, sale_price: null, category: ['tropical'], care_level: 'expert', light_requirement: 'indirect-light', watering_frequency: 'weekly', humidity: 'high', temperature_range: '65-80°F', pet_friendly: true, air_purifying: false, description: 'Broad rounded leaves painted with silver stripes — a living work of art.', care_tips: ['Use filtered or rain water.', 'Keep humidity high.', 'Avoid direct sun.'], benefits: ['Pet friendly', 'Stunning foliage', 'Day/night movement'], height: '1-2 ft', pot_size: '8 inch', stock: 14, images: [IMG('calathea')], rating: 4.4, reviews_count: 88, tags: ['tropical', 'patterned'], featured: false, bestseller: false },
  ];

  const NEW_IDS = ['calathea-orbifolia', 'string-of-pearls', 'saguaro-cactus', 'prickly-pear', 'zebra-haworthia'];

  /* ── Botanica global ──────────────────────────────────────── */
  const Botanica = {
    plants: [],
    ready: false,
    apiOk: false,

    async loadPlants() {
      try {
        const res = await fetch('/api/plants?limit=100');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        this.plants = (data.plants || data).map((p) => ({ ...p }));
        this.apiOk = true;
        console.log('[main] loaded', this.plants.length, 'plants from API');
      } catch (err) {
        console.warn('[main] API unreachable — using fallback catalog.', err);
        this.plants = FALLBACK_PLANTS.slice();
        this.apiOk = false;
      }
    },

    getPlant(id) { return this.plants.find((p) => p.id === id); },
    priceOf(p) { return p.sale_price !== null && p.sale_price !== undefined ? p.sale_price : p.price; },
    money(n) { return '$' + Number(n).toFixed(2); },

    stars(r, size) {
      const full = Math.round(r);
      let s = '';
      for (let i = 1; i <= 5; i++) s += i <= full ? '★' : '☆';
      return `<span class="stars" style="${size ? 'font-size:' + size : ''}" aria-label="${r} out of 5 stars">${s}</span>`;
    },

    lightIcon(l) { return { 'low-light': '🌑', 'indirect-light': '🌤️', 'bright-indirect': '☀️', 'full-sun': '🔆' }[l] || '☀️'; },
    lightLabel(l) { return { 'low-light': 'Low Light', 'indirect-light': 'Indirect Light', 'bright-indirect': 'Bright Indirect', 'full-sun': 'Full Sun' }[l] || l; },
    waterLabel(f) { return { 'daily': 'Daily', 'weekly': 'Weekly', 'bi-weekly': 'Bi-weekly', 'monthly': 'Monthly' }[f] || f; },

    renderCard(p) {
      const saved = p.sale_price != null && p.price > 0 ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
      const wl = window.Store && Store.isWishlisted(p.id);
      const badges = [];
      if (saved > 0) badges.push(`<span class="card-badge badge-sale">-${saved}%</span>`);
      if (p.bestseller) badges.push(`<span class="card-badge badge-best">★ Bestseller</span>`);
      else if (NEW_IDS.includes(p.id)) badges.push(`<span class="card-badge badge-new">New</span>`);

      return `
      <article class="plant-card" data-id="${p.id}">
        <div class="card-media">
          <a href="plant-detail.html?id=${p.id}" aria-label="View ${p.name}"><img class="card-img" src="${p.images[0]}" alt="${p.name}" loading="lazy"></a>
          ${badges.length ? `<div class="card-badges">${badges.join('')}</div>` : ''}
          <button class="wishlist-btn-card ${wl ? 'active' : ''}" data-wishlist="${p.id}" aria-label="Toggle wishlist"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M12 21s-7.5-4.9-10-9.5C.3 8 2.4 4.5 6 4.5c2.2 0 3.7 1.2 4.5 2.4L12 8l1.5-1.1C14.3 5.7 15.8 4.5 18 4.5c3.6 0 5.7 3.5 4 7-2.5 4.6-10 9.5-10 9.5z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
          <button class="quick-view" data-quickview="${p.id}" aria-label="Quick view">👁</button>
          <button class="add-to-cart" data-add-to-cart="${p.id}">🛒 Add to Cart</button>
        </div>
        <div class="card-body">
          <div class="card-care">
            <span class="care-badge ${p.care_level}">${p.care_level}</span>
            <span class="chip" title="${this.lightLabel(p.light_requirement)}">${this.lightIcon(p.light_requirement)}</span>
            <span class="chip drop-chip" title="${this.waterLabel(p.watering_frequency)}">💧 ${this.waterLabel(p.watering_frequency)}</span>
            <span class="care-meter"><i></i><i></i><i></i></span>
          </div>
          <h3 class="card-name"><a href="plant-detail.html?id=${p.id}">${p.name}</a></h3>
          <p class="card-sci">${p.scientific_name}</p>
          <div class="card-rating">${this.stars(p.rating)} <span>(${p.reviews_count})</span></div>
          <div class="card-price">
            ${p.sale_price != null ? `<span class="price-current">$${p.sale_price.toFixed(2)}</span><span class="price-sale">$${p.price.toFixed(2)}</span>` : `<span class="price">$${p.price.toFixed(2)}</span>`}
          </div>
        </div>
      </article>`;
    },

    /* ── Page router ────────────────────────────────────────── */
    async init() {
      await this.loadPlants();
      this.ready = true;
      window.dispatchEvent(new CustomEvent('botanica:ready'));
      const page = document.body.dataset.page;
      console.log('[main] page =', page);
      if (page === 'home') this.home();
      if (page === 'product') this.product();
      if (page === 'contact') this.contact();
      if (page === 'about') this.about();
      this.globals();
    },
  };

  window.Botanica = Botanica;

  /* Expose a tiny helper so the filter module can refresh reveals. */
  window.__revealAfterRender = function () {
    document.querySelectorAll('.reveal:not(.visible)').forEach((el) => el.classList.add('visible'));
  };

  /* ════════════════════════════════════════════════════════════
     GLOBAL behaviours (every page)
     ════════════════════════════════════════════════════════════ */
  Botanica.globals = function () {
    // Footer year
    const y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();

    // Generic tab groups
    document.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const group = btn.dataset.tabGroup;
        document.querySelectorAll(`.tab-btn[data-tab-group="${group}"]`).forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll(`.tab-panel[data-tab-group="${group}"]`).forEach((p) => p.classList.toggle('active', p.dataset.tab === btn.dataset.tab));
      });
    });

    // Accordions
    document.addEventListener('click', (e) => {
      const head = e.target.closest('.accordion-head');
      if (!head) return;
      const item = head.closest('.accordion-item');
      const body = item.querySelector('.accordion-body');
      const isOpen = item.classList.contains('open');
      item.classList.toggle('open', !isOpen);
      body.style.maxHeight = isOpen ? '0px' : body.scrollHeight + 'px';
    });

    // Quick view (delegated)
    document.addEventListener('click', (e) => {
      const qv = e.target.closest('[data-quickview]');
      if (qv) { Botanica.openQuickView(qv.dataset.quickview); return; }
      if (e.target.closest('#quickViewClose') || e.target === document.getElementById('quickViewOverlay')) {
        Botanica.closeQuickView();
      }
    });

    // Smart search
    Botanica.initSearch();

    // Recently viewed
    Botanica.renderRecent();
  };

  /* ── Quick view modal ─────────────────────────────────────── */
  Botanica.openQuickView = function (id) {
    const p = Botanica.getPlant(id);
    if (!p) return;
    const saved = p.sale_price != null ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
    document.getElementById('qvImg').src = p.images[0];
    document.getElementById('qvImg').alt = p.name;
    document.getElementById('qvName').textContent = p.name;
    document.getElementById('qvSci').textContent = p.scientific_name;
    document.getElementById('qvRating').innerHTML = Botanica.stars(p.rating) + ` <span>(${p.reviews_count} reviews)</span>`;
    document.getElementById('qvPrice').innerHTML =
      p.sale_price != null
        ? `<span class="price-current" style="font-size:1.4rem">$${p.sale_price.toFixed(2)}</span> <span class="price-sale">$${p.price.toFixed(2)}</span> <span class="save-badge">-${saved}%</span>`
        : `<span class="price" style="font-size:1.4rem">$${p.price.toFixed(2)}</span>`;
    document.getElementById('qvDesc').textContent = p.description;
    document.getElementById('qvCare').innerHTML =
      `<span class="care-badge ${p.care_level}">${p.care_level}</span> ${Botanica.lightIcon(p.light_requirement)} ${Botanica.lightLabel(p.light_requirement)} · 💧 ${Botanica.waterLabel(p.watering_frequency)}`;
    document.getElementById('qvAdd').dataset.addToCart = p.id;
    document.getElementById('qvLink').href = 'plant-detail.html?id=' + p.id;
    document.getElementById('quickViewOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  Botanica.closeQuickView = function () {
    document.getElementById('quickViewOverlay').classList.remove('open');
    document.body.style.overflow = '';
  };

  /* ── Smart search ─────────────────────────────────────────── */
  Botanica.initSearch = function () {
    const toggle = document.getElementById('searchToggle');
    const panel = document.getElementById('searchPanel');
    const input = document.getElementById('searchInput');
    const box = document.getElementById('searchSuggestions');
    if (!toggle || !panel || !input) return;

    toggle.addEventListener('click', () => {
      panel.classList.toggle('open');
      if (panel.classList.contains('open')) setTimeout(() => input.focus(), 120);
    });

    const lev = (a, b) => {
      const m = a.length, n = b.length;
      if (!m) return n; if (!n) return m;
      const d = [];
      for (let i = 0; i <= m; i++) { d[i] = [i]; }
      for (let j = 0; j <= n; j++) { d[0][j] = j; }
      for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      return d[m][n];
    };

    const recentSearches = () => { try { return JSON.parse(localStorage.getItem('botanica_searches')) || []; } catch (e) { return []; } };
    const saveSearch = (q) => {
      const list = recentSearches().filter((x) => x !== q);
      list.unshift(q);
      try { localStorage.setItem('botanica_searches', JSON.stringify(list.slice(0, 5))); } catch (err) { /* storage blocked — ignore */ }
    };

    let debounce;
    input.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        const q = input.value.trim().toLowerCase();
        if (!q) {
          const rec = recentSearches();
          box.innerHTML = rec.length
            ? `<div class="sg-empty">Recent: ${rec.map((r) => `<a href="shop.html?q=${encodeURIComponent(r)}" class="sg-link">${r}</a>`).join(' · ')}</div>`
            : '';
          return;
        }
        const matches = Botanica.plants
          .filter((p) => p.name.toLowerCase().includes(q) || p.category.some((c) => c.includes(q)) || p.care_level.includes(q) || (p.tags || []).some((t) => t.includes(q)))
          .slice(0, 6);
        if (matches.length) {
          box.innerHTML = matches.map((p) => `
            <a class="suggestion" href="plant-detail.html?id=${p.id}">
              <img src="${p.images[0]}" alt="">
              <div><div class="sg-name">${p.name}</div><div class="sg-meta">${p.care_level} · ${p.category[0]}</div></div>
              <span class="sg-price">${Botanica.money(Botanica.priceOf(p))}</span>
            </a>`).join('');
        } else {
          // "Did you mean?" via Levenshtein
          let best = null, bestD = 3;
          Botanica.plants.forEach((p) => { const d = lev(q, p.name.toLowerCase()); if (d < bestD) { bestD = d; best = p; } });
          box.innerHTML = best
            ? `<div class="sg-empty">Did you mean <a href="plant-detail.html?id=${best.id}">${best.name}</a>?</div>`
            : '<div class="sg-empty">No plants found for "' + q + '".</div>';
        }
      }, 180);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && input.value.trim()) {
        saveSearch(input.value.trim());
        window.location.href = 'shop.html?q=' + encodeURIComponent(input.value.trim());
      }
    });
  };

  /* ── Recently viewed strip ────────────────────────────────── */
  Botanica.renderRecent = function () {
    const host = document.getElementById('recentlyViewed');
    if (!host || !window.Store) return;
    const ids = Store.getRecent().filter((id) => Botanica.getPlant(id));
    if (!ids.length) { host.closest('.recent-strip')?.classList.add('hidden'); return; }
    host.closest('.recent-strip')?.classList.remove('hidden');
    host.innerHTML = ids.map((id) => Botanica.renderCard(Botanica.getPlant(id))).join('');
  };

  /* ════════════════════════════════════════════════════════════
     HOME PAGE
     ════════════════════════════════════════════════════════════ */
  Botanica.home = function () {
    const plants = Botanica.plants;

    // Featured plants
    const featured = plants.filter((p) => p.featured).slice(0, 8);
    const fg = document.getElementById('featuredGrid');
    if (fg) fg.innerHTML = featured.map((p) => Botanica.renderCard(p)).join('');

    // Care level counts
    document.querySelectorAll('[data-care-count]').forEach((el) => {
      el.textContent = plants.filter((p) => p.care_level === el.dataset.careCount).length;
    });

    // Light guide — show compatible plants per level
    document.querySelectorAll('.light-level[data-light]').forEach((el) => {
      const lvl = el.dataset.light;
      const names = plants.filter((p) => p.light_requirement === lvl).slice(0, 3).map((p) => p.name);
      const out = el.querySelector('.light-plants');
      if (out) out.textContent = names.length ? 'Try: ' + names.join(', ') : 'Any plant';
    });

    // Care tab preview
    document.querySelectorAll('.tab-panel[data-care]').forEach((panel) => {
      const lvl = panel.dataset.care;
      const set = plants.filter((p) => p.care_level === lvl).slice(0, 4);
      const grid = panel.querySelector('.plants-grid');
      if (grid) grid.innerHTML = set.map((p) => Botanica.renderCard(p)).join('');
    });

    // Testimonials carousel
    Botanica.initTestimonials();

    // Instagram gallery
    const ig = document.getElementById('instaGrid');
    if (ig) {
      ig.innerHTML = plants.slice(0, 8).map((p) => `
        <a class="insta-item" href="plant-detail.html?id=${p.id}">
          <img src="${p.images[0]}" alt="${p.name}" loading="lazy">
          <span class="insta-overlay"><span>❤ 12k</span><span>👁 4k</span></span>
        </a>`).join('');
    }

    // Newsletter
    const nl = document.getElementById('newsletterForm');
    if (nl) nl.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('newsletterEmail').value.trim();
      const note = document.getElementById('newsletterNote');
      const btn = nl.querySelector('button');
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        note.textContent = 'Please enter a valid email address.';
        note.style.color = '#ffd7cc';
        const em = document.getElementById('newsletterEmail');
        if (em) { em.style.animation = 'none'; void em.offsetWidth; em.style.animation = 'shakeX 0.45s ease'; }
        return;
      }
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Subscribing…';
      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = '<span class="check-pop">✓</span> Subscribed!';
        note.textContent = 'Welcome to the BOTANICA family 🌿 Check your inbox!';
        note.style.color = '#d5f5c9';
        document.getElementById('newsletterEmail').value = '';
        setTimeout(() => (btn.innerHTML = 'Subscribe'), 3000);
      }, 900);
    });

    // Plant quiz
    Botanica.initQuiz();

    // Tools: care calculator + light meter
    Botanica.initTools();
  };

  /* ── Testimonials carousel ────────────────────────────────── */
  Botanica.initTestimonials = function () {
    const slides = Array.from(document.querySelectorAll('.t-slide'));
    const dots = Array.from(document.querySelectorAll('.t-dot'));
    const prev = document.getElementById('tPrev');
    const next = document.getElementById('tNext');
    const wrap = document.getElementById('tCarousel');
    if (!slides.length) return;

    let idx = 0, timer;
    const go = (i) => {
      idx = (i + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('active', k === idx));
      dots.forEach((d, k) => d.classList.toggle('active', k === idx));
    };
    const play = () => { timer = setInterval(() => go(idx + 1), 5000); };
    const stop = () => clearInterval(timer);

    dots.forEach((d, k) => d.addEventListener('click', () => { stop(); go(k); play(); }));
    if (prev) prev.addEventListener('click', () => { stop(); go(idx - 1); play(); });
    if (next) next.addEventListener('click', () => { stop(); go(idx + 1); play(); });
    if (wrap) { wrap.addEventListener('mouseenter', stop); wrap.addEventListener('mouseleave', play); }

    // Touch swipe
    let startX = 0;
    if (wrap) {
      wrap.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; stop(); }, { passive: true });
      wrap.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
        play();
      }, { passive: true });
    }
    go(0);
    play();
  };

  /* ── Plant quiz ───────────────────────────────────────────── */
  Botanica.initQuiz = function () {
    const modal = document.getElementById('quizModal');
    if (!modal) return;
    const openers = document.querySelectorAll('[data-open-quiz]');
    openers.forEach((o) => o.addEventListener('click', () => modal.classList.add('open')));

    const steps = document.querySelectorAll('.quiz-step');
    // Only the question steps carry data-key; the last step is the results view.
    const questionSteps = modal.querySelectorAll('.quiz-step[data-key]');
    const bar = document.getElementById('quizProgress');
    const answers = {};

    const showStep = (i) => {
      steps.forEach((s, k) => s.classList.toggle('active', k === i));
      if (bar) bar.style.width = ((i) / (steps.length)) * 100 + '%';
    };

    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#quizClose')) {
        modal.classList.remove('open');
        return;
      }
      const opt = e.target.closest('.quiz-option');
      if (opt) {
        const step = opt.closest('.quiz-step');
        const key = step.dataset.key;
        answers[key] = opt.dataset.value;
        const k = Array.from(questionSteps).indexOf(step);
        if (k < questionSteps.length - 1) showStep(k + 1);
        else Botanica.quizResult(answers);
        return;
      }
      if (e.target.closest('#quizRestart')) {
        Object.keys(answers).forEach((k) => delete answers[k]);
        showStep(0);
      }
      if (e.target.closest('#quizBack')) {
        const cur = Array.from(steps).findIndex((s) => s.classList.contains('active'));
        if (cur > 0) showStep(cur - 1);
      }
    });

    showStep(0);
  };

  Botanica.quizResult = function (a) {
    const box = document.getElementById('quizResults');
    if (!box) return;
    const plants = Botanica.plants;
    const scored = plants.map((p) => {
      let score = 0;
      const reasons = [];
      if (a.light && p.light_requirement === a.light) { score += 3; reasons.push('matches your light'); }
      if (a.experience && p.care_level === a.experience) { score += 2; reasons.push('suits your experience'); }
      if (a.pets === 'yes' && p.pet_friendly) { score += 2; reasons.push('pet friendly'); }
      if (a.pets === 'no') { score += 1; }
      if (a.space === 'large' && (p.height || '').includes('ft') && p.height !== '1-2 ft') { score += 1; reasons.push('great for floor space'); }
      if (a.space === 'small' && (p.height || '').includes('in')) { score += 1; reasons.push('compact size'); }
      if (p.bestseller) score += 1;
      return { p, score, reasons };
    }).sort((x, y) => y.score - x.score).slice(0, 4);

    box.innerHTML = scored.map(({ p, score, reasons }) => `
      <div class="quiz-result-item">
        <a href="plant-detail.html?id=${p.id}"><img src="${p.images[0]}" alt="${p.name}"></a>
        <div>
          <div class="qr-name">${p.name}</div>
          <div class="qr-why">${reasons.slice(0, 2).join(' · ') || 'A great all-rounder'} · match ${Math.min(99, Math.round(score / 8 * 100))}%</div>
          <div style="margin-top:6px"><a href="plant-detail.html?id=${p.id}" class="btn btn-sm btn-secondary">View</a></div>
        </div>
      </div>`).join('');

    document.querySelectorAll('.quiz-step').forEach((s) => s.classList.remove('active'));
    document.getElementById('quizResultStep').classList.add('active');
    document.getElementById('quizProgress').style.width = '100%';
  };

  /* ── Care calculator + light meter ────────────────────────── */
  Botanica.initTools = function () {
    // Populate calculator dropdown
    const sel = document.getElementById('calcPlant');
    if (sel) {
      sel.innerHTML = Botanica.plants.slice(0, 8).map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
    }
    const run = document.getElementById('calcRun');
    if (run) run.addEventListener('click', () => {
      const id = sel.value;
      const count = Math.max(1, Math.min(20, parseInt(document.getElementById('calcCount').value, 10) || 1));
      const p = Botanica.getPlant(id) || Botanica.plants[0];
      const out = document.getElementById('calcOutput');
      const days = { daily: 1, weekly: 7, 'bi-weekly': 14, monthly: 30 }[p.watering_frequency] || 7;
      const fertDays = { daily: 10, weekly: 14, 'bi-weekly': 14, monthly: 30 }[p.watering_frequency] || 14;
      const waterDays = Array.from({ length: 14 }, (_, i) => i).filter((d) => d % days === 0);
      const fertIdx = 6; // first weekend
      const week = Array.from({ length: 14 }, (_, i) => {
        const isWater = waterDays.includes(i);
        const isFert = i === fertIdx;
        return `<div class="week-day ${isWater ? 'water' : ''}"><span class="wd">${i + 1}</span>${isWater ? '💧' : ''}${isFert ? '🧪' : ''}</div>`;
      }).join('');
      out.innerHTML = `
        <p><b>${p.name}</b> × ${count} plant(s)</p>
        <p style="font-size:.86rem">💧 Water every <b>${days}</b> day(s) — about <b>${Math.ceil(count * (14 / days))}</b> waterings in 14 days.<br>
        🧪 Fertilise every <b>${fertDays}</b> days with a balanced liquid feed.</p>
        <div class="week-grid">${week}</div>`;
    });

    // Light meter
    const meter = document.getElementById('meterPosition');
    if (meter) {
      const renderMeter = () => {
        const lvl = meter.value;
        const label = Botanica.lightLabel(lvl);
        const matches = Botanica.plants.filter((p) => p.light_requirement === lvl).slice(0, 4);
        const out = document.getElementById('meterOutput');
        out.innerHTML = `<p>☀️ Estimated light: <b>${label}</b> (${meter.options[meter.selectedIndex].text})</p>
          <p style="font-size:.86rem;margin-top:.4rem">Recommended plants: ${matches.map((p) => `<a href="plant-detail.html?id=${p.id}" style="color:var(--primary)">${p.name}</a>`).join(', ') || 'Most plants will cope!'}</p>`;
      };
      meter.addEventListener('change', renderMeter);
      renderMeter();
    }
  };

  /* ════════════════════════════════════════════════════════════
     PRODUCT DETAIL PAGE
     ════════════════════════════════════════════════════════════ */
  Botanica.product = function () {
    const id = new URLSearchParams(location.search).get('id');
    const p = Botanica.getPlant(id) || Botanica.plants[0];
    if (!p) return;
    console.log('[product] rendering', p.id);

    document.title = p.name + ' — BOTANICA';
    if (window.Store) Store.pushRecent(p.id);

    // Breadcrumb + gallery
    const bc = document.getElementById('bcName');
    if (bc) bc.textContent = p.name;
    const mainImg = document.getElementById('galleryMain');
    if (mainImg) mainImg.src = p.images[0];
    const thumbs = document.getElementById('galleryThumbs');
    if (thumbs) {
      const positions = ['center', 'top', 'bottom'];
      thumbs.innerHTML = positions.map((pos, i) => `<img src="${p.images[0]}" alt="view ${i + 1}" class="${i === 0 ? 'active' : ''}" style="object-position:${pos}" data-pos="${i}">`).join('');
      thumbs.addEventListener('click', (e) => {
        const img = e.target.closest('img');
        if (!img) return;
        thumbs.querySelectorAll('img').forEach((t) => t.classList.remove('active'));
        img.classList.add('active');
        mainImg.src = img.src;
        mainImg.style.objectPosition = img.style.objectPosition;
      });
    }

    // Headings
    document.getElementById('pName').textContent = p.name;
    document.getElementById('pSci').textContent = p.scientific_name;
    document.getElementById('pRating').innerHTML = Botanica.stars(p.rating) + ` <span>${p.rating} · ${p.reviews_count} reviews</span>`;

    // Price + save
    const saved = p.sale_price != null ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
    document.getElementById('pPrice').innerHTML =
      p.sale_price != null
        ? `<span class="big">$${p.sale_price.toFixed(2)}</span><span class="old">$${p.price.toFixed(2)}</span><span class="save-badge">Save ${saved}%</span>`
        : `<span class="big">$${p.price.toFixed(2)}</span>`;

    // Stock
    const stockEl = document.getElementById('pStock');
    if (stockEl) {
      const pct = Math.max(4, Math.min(100, (p.stock / 60) * 100));
      if (p.stock <= 12) {
        stockEl.innerHTML = `<span class="stock-low">⚡ Only ${p.stock} left in stock — order soon!</span><div class="stock-bar"><i style="width:${pct}%;background:var(--danger)"></i></div>`;
      } else {
        stockEl.innerHTML = `<span class="stock-ok">✓ In stock (${p.stock} available)</span><div class="stock-bar"><i style="width:${pct}%"></i></div>`;
      }
    }

    // Care dashboard
    const cells = {
      pdLight: ['☀️', 'Light', Botanica.lightLabel(p.light_requirement)],
      pdWater: ['💧', 'Water', Botanica.waterLabel(p.watering_frequency)],
      pdTemp: ['🌡️', 'Temp', p.temperature_range],
      pdHumidity: ['💨', 'Humidity', p.humidity.charAt(0).toUpperCase() + p.humidity.slice(1)],
      pdPet: ['🐾', 'Pet Safe', p.pet_friendly ? 'Yes ✅' : 'No ⚠️'],
      pdSize: ['📏', 'Size', p.height],
    };
    Object.entries(cells).forEach(([elId, [ico, lbl, val]]) => {
      const el = document.getElementById(elId);
      if (el) el.innerHTML = `<span class="ico">${ico}</span><span class="lbl">${lbl}</span><span class="val">${val}</span>`;
    });

    // Care level leaves (1-3)
    const n = p.care_level === 'beginner' ? 1 : p.care_level === 'intermediate' ? 2 : 3;
    const leaves = document.getElementById('careLeaves');
    if (leaves) {
      leaves.innerHTML = `<span class="care-badge ${p.care_level}">${p.care_level}</span>` +
        Array.from({ length: 3 }, (_, i) => `<span class="${i < n ? 'on' : ''}">🍃</span>`).join('');
    }

    // Description + benefits
    document.getElementById('pDesc').textContent = p.description;
    const benefits = document.getElementById('pBenefits');
    if (benefits) benefits.innerHTML = p.benefits.map((b) => `<li>${b}</li>`).join('');

    // Care tips accordion
    const acc = document.getElementById('careTipsAccordion');
    if (acc) {
      acc.innerHTML = p.care_tips.map((tip, i) => `
        <div class="accordion-item ${i === 0 ? 'open' : ''}">
          <button class="accordion-head">Tip ${i + 1} <span class="chev">▾</span></button>
          <div class="accordion-body" style="max-height:${i === 0 ? '200px' : '0'}"><div class="accordion-body-inner">${tip}</div></div>
        </div>`).join('');
    }

    // Reviews (generated)
    const rev = document.getElementById('pReviews');
    if (rev) {
      const people = [
        ['Ananya P.', 'Verified buyer', 'Exactly as pictured — healthy and beautifully packed!'],
        ['Rohan M.', 'Plant parent', 'Arrived in perfect condition. New leaf already unfurling.'],
        ['Sara K.', 'Verified buyer', 'Gorgeous plant and the care card is super helpful.'],
      ];
      rev.innerHTML = people.map(([nm, tag, txt], i) => `
        <div class="review-item">
          <div class="review-head"><span class="review-avatar">${nm[0]}</span>
            <div><div class="review-name">${nm} <span style="font-size:.78rem;color:var(--secondary)">${tag}</span></div>
            <div>${Botanica.stars(Math.max(4, Math.round(p.rating) - (i === 2 ? 1 : 0)))}</div></div>
            <span class="review-date" style="margin-left:auto">${['2 weeks ago', '1 month ago', '3 months ago'][i]}</span>
          </div>
          <p class="review-text">${txt}</p>
        </div>`).join('');
    }

    // Quantity selector
    const qtyInput = document.getElementById('pQty');
    const qtyDec = document.getElementById('pQtyDec');
    const qtyInc = document.getElementById('pQtyInc');
    if (qtyInput) {
      const setQty = (v) => { qtyInput.value = Math.max(1, Math.min(99, v)); };
      if (qtyDec) qtyDec.addEventListener('click', () => setQty(parseInt(qtyInput.value, 10) - 1));
      if (qtyInc) qtyInc.addEventListener('click', () => setQty(parseInt(qtyInput.value, 10) + 1));
    }

    // Add-to-cart buttons (main + sticky) respect chosen quantity
    const addBtn = document.getElementById('pAdd');
    const stickyAdd = document.getElementById('pAddSticky');
    const doAdd = () => {
      const qty = parseInt((qtyInput || {}).value || 1, 10);
      window.Store.addToCart(p.id, qty);
      window.toast(`<b>${p.name}</b> × ${qty} added to cart`, '🛒');
    };
    if (addBtn) addBtn.addEventListener('click', doAdd);
    if (stickyAdd) stickyAdd.addEventListener('click', doAdd);

    // Wishlist button
    const wBtn = document.getElementById('pWish');
    if (wBtn) {
      wBtn.classList.toggle('active', window.Store.isWishlisted(p.id));
      wBtn.addEventListener('click', () => {
        const added = window.Store.toggleWishlist(p.id);
        wBtn.classList.toggle('active', added);
        wBtn.style.animation = 'badgePop .45s ease';
        setTimeout(() => (wBtn.style.animation = ''), 500);
        window.toast(added ? 'Added to wishlist 💚' : 'Removed from wishlist');
      });
    }

    // Sticky ATC price
    const saPrice = document.getElementById('saPrice');
    if (saPrice) saPrice.textContent = Botanica.money(Botanica.priceOf(p));

    // Related plants
    const related = document.getElementById('relatedScroll');
    if (related) {
      const set = Botanica.plants
        .filter((x) => x.id !== p.id)
        .sort((a, b) => (b.bestseller - a.bestseller) || (b.rating - a.rating))
        .slice(0, 8);
      related.innerHTML = set.map((x) => Botanica.renderCard(x)).join('');
    }

    Botanica.renderRecent();
  };

  /* ════════════════════════════════════════════════════════════
     CONTACT PAGE
     ════════════════════════════════════════════════════════════ */
  Botanica.contact = function () {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const setErr = (id, on) => document.getElementById(id).closest('.form-group').classList.toggle('invalid', on);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('cName').value.trim();
      const email = document.getElementById('cEmail').value.trim();
      const subject = document.getElementById('cSubject').value.trim();
      const message = document.getElementById('cMessage').value.trim();

      setErr('cName', name.length < 2);
      setErr('cEmail', !/^\S+@\S+\.\S+$/.test(email));
      setErr('cSubject', subject.length < 2);
      setErr('cMessage', message.length < 10);
      if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || subject.length < 2 || message.length < 10) {
        window.toast('Please fix the highlighted fields.', '⚠️');
        return;
      }

      const btn = document.getElementById('cSubmit');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Sending…';

      let referenceId = null;
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, subject, message }),
        });
        if (!res.ok) {
          // Server responded with a validation / persistence error — surface it.
          let msg = 'Could not send your message. Please try again.';
          try {
            const d = await res.json();
            if (d.error) msg = d.error;
            if (d.details) msg += ' — ' + d.details.join(' ');
          } catch (e) { /* no JSON body */ }
          btn.disabled = false;
          btn.innerHTML = 'Send Message';
          window.toast(msg, '⚠️');
          return;
        }
        const data = await res.json().catch(() => ({}));
        referenceId = data.id || null;
      } catch (err) {
        // Network failure (backend offline / static hosting) → demo fallback.
        console.warn('[contact] backend offline — message handled locally.', err);
      }

      btn.disabled = false;
      btn.innerHTML = '<span class="check-pop">✓</span> Sent!';
      const success = document.getElementById('contactSuccess');
      const ref = success && success.querySelector('.ref-id');
      if (ref) ref.textContent = referenceId || 'LOCAL-' + Date.now();
      document.getElementById('contactFormCard').style.display = 'none';
      success.classList.add('show');
      window.toast('Message sent! We\'ll reply within 24h.', '💌');
    });

    // Live chat widget
    const chatToggle = document.getElementById('chatToggle');
    const chatPanel = document.getElementById('chatPanel');
    const chatSend = document.getElementById('chatSend');
    const chatInput = document.getElementById('chatInput');
    if (chatToggle && chatPanel) {
      chatToggle.addEventListener('click', () => chatPanel.classList.toggle('open'));
      const reply = () => {
        const body = document.getElementById('chatBody');
        const val = chatInput.value.trim();
        if (!val) return;
        const u = document.createElement('div');
        u.className = 'chat-msg user';
        u.textContent = val;
        body.appendChild(u);
        chatInput.value = '';
        setTimeout(() => {
          const b = document.createElement('div');
          b.className = 'chat-msg';
          b.textContent = 'Thanks for reaching out! Our plant experts will reply shortly. 🌿 Meanwhile, try our Plant Quiz!';
          body.appendChild(b);
          body.scrollTop = body.scrollHeight;
        }, 700);
        body.scrollTop = body.scrollHeight;
      };
      if (chatSend) chatSend.addEventListener('click', reply);
      if (chatInput) chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') reply(); });
    }
  };

  /* ════════════════════════════════════════════════════════════
     ABOUT PAGE
     ════════════════════════════════════════════════════════════ */
  Botanica.about = function () {
    // About page is mostly static — reveals/counters/timeline are handled
    // by scroll-effects.js. Populate a small plant collage for colour.
    const collage = document.getElementById('aboutCollage');
    if (collage) {
      collage.innerHTML = Botanica.plants.slice(0, 6).map((p) => `<img src="${p.images[0]}" alt="${p.name}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:14px">`).join('');
    }
  };

  /* ── Boot ─────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => Botanica.init());
})();
