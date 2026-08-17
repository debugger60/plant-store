/* ==========================================================================
   BOTANICA — scroll-effects.js
   Scroll-triggered animations built on IntersectionObserver:
   reveal (fade/slide/zoom), heading underline draw, animated counters,
   timeline alternation, and lightweight parallax.
   ========================================================================== */
(function () {
  'use strict';

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1. Reveal-on-scroll (direction-aware + blur variant) ─── */
  function initReveal() {
    // Section headings get a dreamy blur-and-rise reveal by default.
    document.querySelectorAll('.section-head.reveal').forEach((el) => {
      if (!el.dataset.reveal) el.dataset.reveal = 'blur';
    });

    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;

    els.forEach((el) => {
      const dir = el.dataset.reveal;
      if (dir === 'blur') el.classList.add('reveal-blur');
      else if (dir === 'left') el.classList.add('from-left');
      else if (dir === 'right') el.classList.add('from-right');
      else if (dir === 'zoom') el.classList.add('zoom-in');
      else if (dir === 'up') el.classList.add('from-bottom');
    });

    if (REDUCED) { els.forEach((el) => el.classList.add('visible')); return; }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ── 2. Stagger helper for [data-stagger] containers ──────── */
  function initStagger() {
    document.querySelectorAll('[data-stagger]').forEach((group) => {
      const children = group.children;
      for (let i = 0; i < children.length; i++) {
        children[i].style.transitionDelay = (i * 90) + 'ms';
      }
    });
  }

  /* ── 3. Heading underline draw ────────────────────────────── */
  function initTitleWords() {
    // Split each underlined heading into word spans so they cascade in
    // one word at a time when the heading scrolls into view.
    if (REDUCED) return;
    document.querySelectorAll('.section-title .draw-underline').forEach((el) => {
      if (el.dataset.split === '1') return;
      el.dataset.split = '1';
      const words = el.textContent.split(/\s+/).filter(Boolean);
      if (!words.length) return;
      el.textContent = '';
      words.forEach((word, i) => {
        const w = document.createElement('span');
        w.className = 'w';
        w.textContent = word;
        w.style.transitionDelay = (i * 60) + 'ms';
        el.appendChild(w);
        if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
  }

  function initUnderlines() {
    const titles = document.querySelectorAll('.section-title');
    if (!titles.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    titles.forEach((t) => io.observe(t));
  }

  /* ── 4. Animated counters (0 → final value) ───────────────── */
  function animateCounter(el) {
    const target = parseFloat(el.dataset.count || '0');
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const duration = 1600;
    const start = performance.now();

    const fmt = (v) => {
      const fixed = v.toFixed(decimals);
      const [int, dec] = fixed.split('.');
      const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return prefix + withSep + (dec ? '.' + dec : '') + suffix;
    };

    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      el.textContent = fmt(target * eased);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = fmt(target);
        el.style.animation = 'countUp 0.5s ease';
      }
    };
    requestAnimationFrame(step);
  }

  function initCounters() {
    const counters = document.querySelectorAll('.counter[data-count]');
    if (!counters.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  }

  /* ── 5. Timeline items slide in alternately left / right ──── */
  function initTimeline() {
    document.querySelectorAll('.timeline-item').forEach((item, i) => {
      item.classList.add('reveal');
      item.classList.add(i % 2 === 0 ? 'from-left' : 'from-right');
    });
  }

  /* ── 6. Parallax on [data-parallax] elements ──────────────── */
  function initParallax() {
    const items = document.querySelectorAll('[data-parallax]');
    if (!items.length || REDUCED) return;
    const onScroll = () => {
      items.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax || '0.2');
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height / 2 - window.innerHeight / 2;
        el.style.transform = `translateY(${center * -speed}px)`;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Boot ─────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[scroll-effects] initialising');
    initStagger();
    initTimeline();
    initReveal();   // after timeline classes are set
    initTitleWords();
    initUnderlines();
    initCounters();
    initParallax();
  });
})();
