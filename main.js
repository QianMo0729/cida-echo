(() => {
  'use strict';

  const IDS = ['top', 'experience', 'fragments', 'context', 'challenges', 'decision', 'device'];
  const CHAPTERS = [0, 0, 0, 1, 2, 3, 4];
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = reduceMQ.matches;

  const deck = document.getElementById('deck');
  const screens = IDS.map((id) => document.getElementById(id));
  const live = document.getElementById('live');
  const ring = document.querySelector('.chapter-ring');
  const ringFill = ring.querySelector('.ring-fill');
  const ringNum = ring.querySelector('.ring-num');
  const ringTotal = ring.querySelector('.ring-total');
  const menu = document.getElementById('site-menu');
  const menuToggle = document.querySelector('.menu-toggle');
  const menuClose = document.querySelector('.menu-close');
  const menuLinks = [...menu.querySelectorAll('[data-spy]')];

  let index = 0;
  let animating = false;
  let timer = 0;
  let drag = 0;

  /* ---------------- viewport ---------------- */

  function viewport() {
    const vv = window.visualViewport;
    const vw = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
    const vh = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
    document.documentElement.style.setProperty('--vh', vh + 'px');
    return { vw, vh };
  }

  function layout() {
    viewport();
  }

  /* ---------------- state ---------------- */

  function applyState() {
    setDrag(0);
    deck.style.setProperty('--i', index);
    deck.style.setProperty('--cur', index);
    screens.forEach((s, i) => {
      const active = i === index;
      s.style.setProperty('--i', i);
      s.style.setProperty('--cur', index);
      s.classList.toggle('neighbor', Math.abs(i - index) === 1);
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
      if (active) s.removeAttribute('inert');
      else s.setAttribute('inert', '');
    });

    const id = IDS[index];
    document.body.classList.toggle('on-dark', CHAPTERS[index] > 0);
    document.body.classList.toggle('at-home', index === 0);
    document.body.classList.toggle('at-experience', index === 1);
    document.body.classList.toggle('at-fragments', index === 2);

    const ch = CHAPTERS[index];
    const on = ch >= 1;
    ring.classList.toggle('is-on', on);
    if (on) {
      ringFill.style.setProperty('--p', ch / 4);
      ringNum.textContent = '0' + ch;
      ringTotal.textContent = '/04';
      ring.setAttribute('aria-label', `项目介绍 ${'0' + ch} / 04`);
      ring.setAttribute('href', '#' + id);
    }

    menuLinks.forEach((a) => {
      if (a.dataset.spy === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });

    const label = screens[index].getAttribute('aria-label');
    live.textContent = `${index + 1} / ${IDS.length} · ${label}`;

    if (index === 6) sweepRing();
  }

  function go(next, opts = {}) {
    next = Math.max(0, Math.min(IDS.length - 1, next));
    if (opts.force) {
      clearTimeout(timer);
      animating = false;
    }
    if (touch.on) {
      touch.on = false;
      touch.fired = true;
    }
    cancelDragLoop();
    if (next === index) {
      if (!opts.force) pulse();
      return;
    }
    index = next;
    applyState();
    try {
      history.replaceState(null, '', '#' + IDS[index]);
    } catch (e) { /* file:// in some browsers */ }
    animating = true;
    clearTimeout(timer);
    const wait = reduce ? 60 : 940;
    timer = setTimeout(() => { animating = false; }, wait);
  }

  function step(dir) {
    const next = index + dir;
    go(next > IDS.length - 1 || next < 0 ? index : next);
  }

  function pulse() {
    if (!ring.classList.contains('is-on')) return;
    ringFill.style.transition = 'none';
    ringFill.style.setProperty('--p', Math.max(0, CHAPTERS[index] / 4 - 0.09));
    void ringFill.getBoundingClientRect();
    ringFill.style.transition = '';
    requestAnimationFrame(() => ringFill.style.setProperty('--p', CHAPTERS[index] / 4));
  }

  function sweepRing() {
    ringFill.style.transition = 'none';
    ringFill.style.setProperty('--p', 0.85);
    void ringFill.getBoundingClientRect();
    ringFill.style.transition = '';
    requestAnimationFrame(() => ringFill.style.setProperty('--p', 1));
  }

  /* ---------------- wheel: at most one screen per flick ---------------- */

  // One physical trackpad gesture emits a long inertial deltaY train whose tail
  // can be ~1px per event. Splits are timed by silence between events; a train
  // keeps its direction lock until inertia stops, then after the silence a new
  // gesture (or a reversal) starts a fresh accumulation.
  const GESTURE_GAP = 200;   // ms of silence that ends a gesture
  const WHEEL_STEP = 40;     // px of same-direction travel that turns one page
  const wheel = { dir: 0, accum: 0, last: 0, consumed: false };

  window.addEventListener('wheel', (e) => {
    if (isMenuOpen()) return;
    if (e.ctrlKey) return;
    if (e.target.closest && e.target.closest('.site-menu')) return;

    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 16;
    else if (e.deltaMode === 2) dy *= window.innerHeight;
    if (!dy) return;

    e.preventDefault();

    const now = performance.now();
    const gap = now - wheel.last;
    wheel.last = now;
    const d = dy > 0 ? 1 : -1;

    if (gap > GESTURE_GAP || d !== wheel.dir) {
      wheel.dir = d;
      wheel.accum = 0;
      wheel.consumed = false;
    }

    if (wheel.consumed) return;
    wheel.accum += Math.abs(dy);
    if (wheel.accum < WHEEL_STEP) return;

    wheel.consumed = true;
    const next = index + d;
    if (next < 0 || next > IDS.length - 1) return;
    go(next, { force: true });
  }, { passive: false });

  /* ---------------- touch: tap vs. drag ---------------- */

  const touch = { on: false, x: 0, y: 0, t: 0, decided: false, dragMode: false, dy: 0, id: -1, fired: false, swiped: false };

  window.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1 || isMenuOpen()) { touch.on = false; touch.fired = true; return; }
    const t = e.touches[0];
    touch.on = true;
    touch.fired = false;
    touch.id = t.identifier;
    touch.x = t.clientX; touch.y = t.clientY;
    touch.t = performance.now();
    touch.dy = 0;
    touch.decided = false;
    touch.dragMode = false;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!touch.on || e.touches.length > 1) return;
    const t = [...e.touches].find((x) => x.identifier === touch.id) || e.touches[0];
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    if (!touch.decided && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      touch.decided = Math.abs(dy) > Math.abs(dx);
      touch.dragMode = touch.decided;
    }
    if (!touch.dragMode) return;
    touch.dy = dy;
    if (e.cancelable) e.preventDefault();
    if (touch.fired) { setDrag(0); return; }
    const vh = window.innerHeight;
    const blocked = animating || (index === 0 && dy > 0) || (index === IDS.length - 1 && dy < 0);
    const soft = blocked
      ? Math.sign(dy) * (1 - 1 / (Math.abs(dy) / (vh * 0.22) + 1)) * vh * 0.08
      : Math.sign(dy) * Math.min(Math.abs(dy) * 0.42, vh * 0.22);
    setDrag(soft);
  }, { passive: false });

  function endTouch() {
    if (!touch.on) return;
    touch.on = false;
    if (touch.fired) return;
    touch.fired = true;
    // a tap (or a gesture that never actually moved) keeps the native link intact
    if (!touch.dragMode || touch.dy === 0) { setDrag(0); return; }
    const dt = performance.now() - touch.t;
    const dy = touch.dy;
    const vh = window.innerHeight;
    const travel = Math.abs(dy);
    const dir = dy < 0 ? 1 : -1;
    const next = index + dir;
    const inRange = next >= 0 && next <= IDS.length - 1;
    // distance wins regardless of duration once it is clearly a page swipe;
    // a short, quick flick also turns one page; a slow tiny drag settles back
    const distHit = travel >= Math.min(105, vh * 0.14);
    const flickHit = travel >= 30 && dt <= 300;

    if (!inRange) { pulse(); settleBack(); return; }
    if (distHit || flickHit) {
      touch.swiped = true;
      animateTo(next);
    } else {
      settleBack();
    }
  }
  window.addEventListener('touchend', (e) => {
    if (e.touches && e.touches.length) return;
    endTouch();
  }, { passive: true });
  window.addEventListener('touchcancel', () => { touch.on = false; touch.fired = true; settleBack(); }, { passive: true });

  let dragRaf = 0;

  function setDrag(px) {
    drag = px;
    for (const s of screens) s.style.setProperty('--drag', px.toFixed(2) + 'px');
  }
  function cancelDragLoop() {
    if (dragRaf) cancelAnimationFrame(dragRaf);
    dragRaf = 0;
    drag = 0;
    setDrag(0);
  }
  function settleBack() {
    if (dragRaf) cancelAnimationFrame(dragRaf);
    const from = drag;
    const start = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - start) / 320);
      const e = 1 - Math.pow(1 - k, 3);
      setDrag(from * (1 - e));
      if (k < 1) { dragRaf = requestAnimationFrame(tick); return; }
      dragRaf = 0;
      setDrag(0);
    };
    dragRaf = requestAnimationFrame(tick);
  }
  function animateTo(next) {
    if (dragRaf) cancelAnimationFrame(dragRaf);
    const from = drag;
    const start = performance.now();
    const dur = reduce ? 1 : 360;
    const tick = (now) => {
      const k = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      setDrag(from * (1 - e));
      if (k < 1) { dragRaf = requestAnimationFrame(tick); return; }
      dragRaf = 0;
      go(next, { force: true });
    };
    dragRaf = requestAnimationFrame(tick);
  }

  /* ---------------- keyboard ---------------- */

  window.addEventListener('keydown', (e) => {
    if (isMenuOpen()) {
      if (e.key === 'Escape') closeMenu();
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    let handled = true;
    switch (e.key) {
      case 'ArrowDown':
      case 'PageDown':
      case ' ':
        step(1); break;
      case 'ArrowUp':
      case 'PageUp':
        step(-1); break;
      case 'Home':
        go(0); break;
      case 'End':
        go(IDS.length - 1); break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  });

  /* ---------------- menu ---------------- */

  function isMenuOpen() { return document.body.classList.contains('menu-open'); }
  let lastFocus = null;

  function openMenu() {
    if (isMenuOpen()) return;
    lastFocus = document.activeElement;
    menu.hidden = false;
    requestAnimationFrame(() => {
      menu.classList.add('is-open');
      menuToggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('menu-open');
      menuLinks[0]?.focus({ preventScroll: true });
    });
  }
  function closeMenu() {
    if (!isMenuOpen()) return;
    menu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    setTimeout(() => { menu.hidden = true; }, reduce ? 0 : 380);
    (lastFocus || menuToggle).focus?.({ preventScroll: true });
  }
  menuToggle.addEventListener('click', () => (isMenuOpen() ? closeMenu() : openMenu()));
  menuClose.addEventListener('click', closeMenu);
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusable = [...menu.querySelectorAll('a, button')].filter((el) => el.offsetParent !== null);
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  menu.addEventListener('click', (e) => {
    if (e.target === menu) closeMenu();
  });

  /* ---------------- hash navigation ---------------- */

  function fromHash() {
    const id = location.hash.replace('#', '');
    const i = IDS.indexOf(id);
    return i < 0 ? 0 : i;
  }

  function syncHash() {
    const i = fromHash();
    if (i === index && screens[i].classList.contains('is-active')) return;
    if (isMenuOpen()) closeMenu();
    go(i, { force: true });
  }

  window.addEventListener('hashchange', syncHash);

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const i = IDS.indexOf(a.getAttribute('href').slice(1));
    if (i < 0) return;
    e.preventDefault();
    if (isMenuOpen()) closeMenu();
    go(i, { force: true });
  });

  /* ---------------- boot ---------------- */

  viewport();
  index = fromHash();
  applyState();

  // ensure a cold deep-link paints at the right offset with no animation
  if (index !== 0) {
    screens.forEach((s) => s.classList.add('instant'));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => screens.forEach((s) => s.classList.remove('instant')));
    });
  }

  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 220));
  window.visualViewport?.addEventListener('resize', layout);

  reduceMQ.addEventListener?.('change', (e) => { reduce = e.matches; });

})();