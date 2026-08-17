/* ==========================================================================
   BOTANICA — animations.js
   Global animation behaviours: loader, page wipe transitions, typewriter,
   falling leaf particles, background leaves, navbar, hamburger, ripple,
   shine sweeps, 3D card tilt and the scrolling marquee.
   ========================================================================== */
(function () {
  'use strict';

  // Respect the user's motion preference.
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.BOTANICA_REDUCED = REDUCED;

  /* ── 1. Full-screen loader with growing plant ─────────────── */
  function initLoader() {
    const loader = document.getElementById('loader');
    if (!loader) return;
    // Give the stem + unfurling leaves time to finish, then fade out.
    const hide = () => loader.classList.add('done');
    setTimeout(hide, 2400);
  }

  /* ── 2. Page wipe transition between pages ────────────────── */
  function initPageWipe() {
    const wipe = document.getElementById('pageWipe');
    if (!wipe) return;
    if (REDUCED) return;

    // Reveal the page on first load (wipe away from bottom to top).
    wipe.style.transition = 'transform 0.6s cubic-bezier(0.77, 0, 0.18, 1)';
    wipe.style.transform = 'scaleY(1)';
    wipe.style.transformOrigin = 'bottom';
    window.addEventListener('load', () => {
      requestAnimationFrame(() => {
        wipe.style.transformOrigin = 'top';
        wipe.style.transform = 'scaleY(0)';
      });
    });

    // Intercept internal navigation links → cover → navigate.
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (
        link.target === '_blank' ||
        link.dataset.transition === 'off' ||
        href.startsWith('#') ||
        href.startsWith('http') ||
        href.startsWith('mailto:') ||
        href.startsWith('tel:') ||
        !/\.html(\?|#|$)/.test(href)
      ) return;
      e.preventDefault();
      wipe.style.transformOrigin = 'bottom';
      wipe.style.transform = 'scaleY(1)';
      setTimeout(() => { window.location.href = href; }, 520);
    });
  }

  /* ── 3. Navbar: shrink + background change on scroll ──────── */
  function initNavbar() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── 4. Hamburger → X morph + mobile menu ─────────────────── */
  function initHamburger() {
    const ham = document.getElementById('hamburger');
    const links = document.getElementById('navLinks');
    if (!ham || !links) return;
    ham.addEventListener('click', () => {
      ham.classList.toggle('open');
      links.classList.toggle('open');
    });
    links.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        ham.classList.remove('open');
        links.classList.remove('open');
      }
    });
  }

  /* ── 5. Ripple effect on buttons ──────────────────────────── */
  function initRipple() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn, .icon-btn, .tab-btn, .quiz-option, .page-btn, .view-btn, .care-card, .footer-social a');
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ink = document.createElement('span');
      ink.className = 'ripple-ink';
      ink.style.width = ink.style.height = size + 'px';
      ink.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ink.style.top = (e.clientY - rect.top - size / 2) + 'px';
      btn.appendChild(ink);
      setTimeout(() => ink.remove(), 700);
    });
  }

  /* ── 6. Shine sweep on primary buttons ────────────────────── */
  function initShine() {
    document.querySelectorAll('.btn-primary').forEach((b) => {
      if (!b.querySelector('.shine')) {
        const s = document.createElement('span');
        s.className = 'shine';
        b.prepend(s);
      }
    });
  }

  /* ── 7. Typewriter effect (hero + reusable) ───────────────── */
  function initTypewriter() {
    const el = document.getElementById('typewriter');
    if (!el) return;
    let phrases = [];
    try { phrases = JSON.parse(el.dataset.phrases || '[]'); } catch (err) { phrases = []; }
    if (!phrases.length) phrases = ['Discover 200+ Indoor Plants', 'Expert Care Guidance Included', 'Free Delivery on Orders Above $50'];
    if (REDUCED) { el.textContent = phrases[0]; return; }

    let pi = 0, ci = 0, deleting = false;
    const tick = () => {
      const current = phrases[pi];
      if (!deleting) {
        ci++;
        el.textContent = current.slice(0, ci);
        if (ci === current.length) { deleting = true; setTimeout(tick, 1900); return; }
        setTimeout(tick, 55);
      } else {
        ci--;
        el.textContent = current.slice(0, ci);
        if (ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; setTimeout(tick, 350); return; }
        setTimeout(tick, 28);
      }
    };
    tick();
  }

  /* ── 8. Falling leaf particles (hero) ─────────────────────── */
  function initParticles() {
    const host = document.querySelector('.hero .particles');
    if (!host || REDUCED) return;
    const glyphs = ['🍃', '🌿', '☘️', '🌱', '🍂'];
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('span');
      s.className = 'particle';
      s.textContent = glyphs[i % glyphs.length];
      s.style.left = Math.random() * 100 + '%';
      s.style.fontSize = (11 + Math.random() * 16) + 'px';
      s.style.animationDuration = (9 + Math.random() * 12) + 's';
      s.style.animationDelay = Math.random() * 9 + 's';
      host.appendChild(s);
    }
  }

  /* ── 9. Floating geometric leaf background ────────────────── */
  function initBgLeaves() {
    const host = document.getElementById('bgLeaves');
    if (!host || REDUCED) return;
    const glyphs = ['🌿', '🍃', '🌱', '☘️'];
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('span');
      s.className = 'bg-leaf';
      s.textContent = glyphs[i % glyphs.length];
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 100 + '%';
      s.style.fontSize = (1.5 + Math.random() * 2.4) + 'rem';
      s.style.animationDuration = (6 + Math.random() * 8) + 's';
      s.style.animationDelay = Math.random() * 5 + 's';
      host.appendChild(s);
    }
  }

  /* ── 10. Grid pattern shifts with the mouse ───────────────── */
  function initGridShift() {
    const grid = document.querySelector('.bg-grid');
    if (!grid || REDUCED) return;
    window.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 14;
      const y = (e.clientY / window.innerHeight - 0.5) * 14;
      grid.style.transform = `translate(${x}px, ${y}px)`;
    });
  }

  /* ── 11. 3D tilt on plant cards ───────────────────────────── */
  function initTilt() {
    if (REDUCED) return;
    document.addEventListener('mousemove', (e) => {
      const card = e.target.closest('.plant-card');
      if (!card || card.classList.contains('no-tilt')) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transition = 'transform 0.12s ease-out, box-shadow 0.35s';
      card.style.transform = `perspective(900px) rotateY(${px * 8}deg) rotateX(${py * -8}deg) translateY(-8px)`;
    });
    document.addEventListener('mouseout', (e) => {
      const card = e.target.closest('.plant-card');
      if (!card) return;
      card.style.transition = '';
      card.style.transform = '';
    });
  }

  /* ── 12. Seamless marquee (duplicate content) ─────────────── */
  function initMarquee() {
    document.querySelectorAll('.marquee').forEach((m) => {
      const track = m.querySelector('.marquee-track');
      if (!track || track.dataset.dup === '1') return;
      track.dataset.dup = '1';
      track.innerHTML += track.innerHTML; // 2 identical halves → -50% loop
    });
  }

  /* ── 13. Injected chrome: aurora, grain, progress, back-to-top ── */
  function injectChrome() {
    if (document.getElementById('botanicaChrome')) return; // guard against double-injection

    // Aurora gradient blobs
    const aurora = document.createElement('div');
    aurora.className = 'aurora';
    aurora.id = 'botanicaChrome';
    aurora.setAttribute('aria-hidden', 'true');
    aurora.innerHTML = '<i class="aurora-blob b1"></i><i class="aurora-blob b2"></i><i class="aurora-blob b3"></i>';
    document.body.appendChild(aurora);

    // Film grain overlay
    const grain = document.createElement('div');
    grain.className = 'grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);

    // Scroll progress bar
    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.id = 'scrollProgress';
    progress.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progress);

    // Back-to-top button
    const back = document.createElement('button');
    back.className = 'back-top';
    back.id = 'backTop';
    back.setAttribute('aria-label', 'Back to top');
    back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(back);
  }

  /* ── 14. Scroll progress bar ──────────────────────────────── */
  function initScrollProgress() {
    const bar = document.getElementById('scrollProgress');
    if (!bar) return;
    const update = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ── 15. Back-to-top button ───────────────────────────────── */
  function initBackTop() {
    const btn = document.getElementById('backTop');
    if (!btn) return;
    const toggle = () => btn.classList.toggle('show', window.scrollY > 600);
    window.addEventListener('scroll', toggle, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));
    toggle();
  }

  /* ── 16. Hero parallax layers ─────────────────────────────── */
  function initHeroParallax() {
    const text = document.querySelector('.hero-text');
    const visual = document.querySelector('.hero-visual');
    if (text) text.setAttribute('data-parallax', '0.10');
    if (visual) visual.setAttribute('data-parallax', '-0.05');
  }

  /* ── 17. Leaf dividers between homepage sections ──────────── */
  function initLeafDividers() {
    if (document.body.dataset.page !== 'home') return;
    const main = document.querySelector('main');
    if (!main) return;
    const sections = main.querySelectorAll('section.section');
    sections.forEach((sec, i) => {
      if (i === 0 || i % 2 === 0) return; // alternate for rhythm
      const div = document.createElement('div');
      div.className = 'leaf-divider';
      div.setAttribute('aria-hidden', 'true');
      div.innerHTML = '<span>🌿</span><span>🍃</span><span>🌱</span><span>🍃</span><span>🌿</span>';
      sec.before(div);
    });
  }

  /* ── Boot ─────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[animations] initialising');
    injectChrome();
    initLoader();
    initPageWipe();
    initNavbar();
    initHamburger();
    initRipple();
    initShine();
    initTypewriter();
    initParticles();
    initBgLeaves();
    initGridShift();
    initTilt();
    initMarquee();
    initScrollProgress();
    initBackTop();
    initHeroParallax();
    initLeafDividers();
  });
})();
