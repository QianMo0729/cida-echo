/* experience-scene.js — screen 02: finite layered collage + measured copy */
(() => {
  'use strict';

  const sec = document.getElementById('experience');
  if (!sec || sec.dataset.scene === '1') return;
  sec.dataset.scene = '1';

  const BASE = 'assets/experience/';

  /* Board tables, in board pixels from the viewport top-left.
     b = board px / 1440; art rects are normalized into 1440 units below. */
  const BOARDS = [
    { b: 1117 / 1440, art: {
      dots: [-66, 547, 652, 200], hourglass: [49, 287, 66, 88],
      hands: [119, 393, 246, 228], moon: [300, 640, 74, 74],
      colA: [164, 259, 9, 177], colB: [184, 309, 9, 177], col3: [225, 399, 7, 37],
      col4: [158, 649, 7, 46], col5: [247, 644, 9, 146],
      angL: [169, 490, 44, 50], angR: [273, 490, 45, 50],
      hrule: [-26, 514, 288, 1], vrule: [228, 308, 1, 64], strip: [74, 471, 117, 13],
      ring: [685, 294, 48, 48], cursor: [704, 313, 10, 10]
    }, copy: { title: [625, 408, 386, 36], actions: [574, 465, 487, 53], cta: [408, 573] } },
    { b: 1, art: {
      dots: [143, 530, 652, 200], hourglass: [258, 268, 66, 88],
      hands: [332, 328, 348, 322], moon: [615, 622, 74, 74],
      colA: [428, 241, 9, 177], colB: [448, 291, 9, 177], col3: [489, 381, 7, 37],
      col4: [422, 630, 7, 46], col5: [511, 625, 9, 146],
      angL: [433, 472, 44, 50], angR: [537, 472, 45, 50],
      hrule: [155, 496, 387, 1], vrule: [492, 291, 1, 64], strip: [283, 453, 117, 13],
      ring: [846, 276, 48, 48], cursor: [865, 295, 10, 10]
    }, copy: { title: [843, 390, 386, 36], actions: [793, 447, 487, 53], cta: [390, 555] } },
    { b: 820 / 1440, art: {
      dots: [-79, 433, 652, 200], hourglass: [36, 171, 66, 88],
      hands: [264, 231, 348, 322], moon: [547, 525, 74, 74],
      colA: [361, 144, 9, 177], colB: [381, 194, 9, 177], col3: [422, 284, 7, 37],
      col4: [354, 533, 7, 46], col5: [443, 528, 9, 146],
      angL: [356, 375, 44, 50], angR: [460, 375, 45, 50],
      hrule: [-143, 399, 664, 1], vrule: [425, 194, 1, 64], strip: [61, 356, 117, 13],
      ring: [551, 166, 48, 48], cursor: [570, 185, 10, 10]
    }, copy: { title: [292, 551, 487, 36], actions: [292, 608, 487, 53], cta: [551, 716] } },
    { b: 390 / 1440, art: {
      dots: [-42, 335, 437, 134], hourglass: [43, 159, 55, 73],
      hands: [87, 202, 232, 215], moon: [274, 392, 46, 46],
      colA: [147, 125, 7, 128], colB: [167, 165, 7, 128], col3: [197, 233, 6, 32],
      col4: [148, 402, 5, 30], col5: [222, 395, 6, 97],
      angL: [145, 287, 30, 50], angR: [215, 287, 30, 50],
      hrule: [-56, 311, 302, 1], vrule: [200, 171, 1, 43], strip: [58, 285, 78, 9],
      ring: [272, 211, 32, 32], cursor: [285, 222, 6, 10]
    }, copy: { title: [20, 497, 350, 28], actions: [20, 545, 350, 120], cta: [497, 721] } }
  ];
  const ART_KEYS = ['dots', 'hourglass', 'hands', 'moon', 'colA', 'colB', 'col3', 'col4', 'col5',
    'angL', 'angR', 'hrule', 'vrule', 'strip', 'ring', 'cursor'];
  const HAIR = { hrule: 1, vrule: 1 };
  const FILES = {
    dots: 'dots.png', hourglass: 'hourglass.png', hands: 'hands.png', moon: 'moon.png',
    cursor: 'cursor.png', colA: 'text-column-1.svg', colB: 'text-column-1.svg',
    col3: 'text-column-3.svg', col4: 'text-column-4.svg', col5: 'text-column-5.svg',
    angL: 'angle-left.svg', angR: 'angle-right.svg'
  };

  /* ---------------- nodes ---------------- */

  const layer = document.createElement('div');
  layer.className = 'x2-layer';
  layer.setAttribute('aria-hidden', 'true');

  const N = {};
  Object.keys(FILES).forEach((key) => {
    const im = document.createElement('img');
    im.className = 'x2-node x2-img';
    if (key === 'cursor') im.classList.add('x2-head');
    im.src = BASE + FILES[key];
    im.alt = '';
    im.draggable = false;
    im.decoding = 'async';
    if (key === 'cursor') im.style.display = 'none';
    N[key] = im;
    layer.appendChild(im);
  });
  /* thin black ring around the cursor PNG head + hairline cross */
  ['ring', 'crossH', 'crossV'].forEach((key) => {
    const b = document.createElement('i');
    b.className = 'x2-node x2-' + key;
    N[key] = b;
    layer.appendChild(b);
  });
  ['hrule', 'vrule', 'strip'].forEach((key) => {
    const b = document.createElement('i');
    b.className = 'x2-node x2-' + key;
    N[key] = b;
    layer.appendChild(b);
  });
  /* narrow "/" stroke between the two brackets, drawn by the CSS clip-path */
  const slash = document.createElement('div');
  slash.className = 'x2-node x2-slash';
  layer.appendChild(slash);
  N.slash = slash;

  const art = sec.querySelector('.art');
  if (art) {
    /* old screenshot pair is retired; the layer takes its place */
    art.querySelectorAll('.art-img').forEach((im) => im.remove());
    art.appendChild(layer);
  } else {
    sec.insertBefore(layer, sec.firstChild);
  }

  /* ---------------- art frame ---------------- */

  /* art rects are normalized per board scale b (board px / 1440) so that
     every board is expressed in the same 1440-unit frame */
  const lerp = (a, b, t) => a + (b - a) * t;
  function blend(a, b, t) {
    const out = { art: {}, copy: {} };
    ART_KEYS.forEach((key) => {
      const p = a.art[key], q = b.art[key];
      out.art[key] = [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t), lerp(p[3], q[3], t)];
    });
    const ta = a.copy.title, tb = b.copy.title;
    out.copy.title = [lerp(ta[0], tb[0], t), lerp(ta[1], tb[1], t), lerp(ta[2], tb[2], t), lerp(ta[3], tb[3], t)];
    const aa = a.copy.actions, ab = b.copy.actions;
    out.copy.actions = [lerp(aa[0], ab[0], t), lerp(aa[1], ab[1], t), lerp(aa[2], ab[2], t), lerp(aa[3], ab[3], t)];
    out.copy.cta = [lerp(a.copy.cta[0], b.copy.cta[0], t), lerp(a.copy.cta[1], b.copy.cta[1], t)];
    return out;
  }
  BOARDS.forEach((B) => {
    ART_KEYS.forEach((key) => {
      const r = B.art[key];
      B.art[key] = [r[0] / B.b, r[1] / B.b, r[2] / B.b, r[3] / B.b];
    });
  });
  function pick(vw) {
    if (vw >= 1117) return blend(BOARDS[0], BOARDS[1], (vw - 1117) / (1440 - 1117));
    if (vw >= 820) return blend(BOARDS[0], BOARDS[1], (vw - 820) / (1117 - 820));
    if (vw >= 390) return blend(BOARDS[3], BOARDS[2], (vw - 390) / (820 - 390));
    return blend(BOARDS[3], BOARDS[3], 0);
  }

  /* ---------------- copy ---------------- */

  /* the old "?" badge and rule duplicate the new layer's marks; drop them so
     this screen keeps only the shared header and the listed set */
  ['.exp-q', '.exp-rule'].forEach((sel) => {
    const old = sec.querySelector(sel);
    if (old) old.remove();
  });

  const copy = sec.querySelector('.exp-copy');
  if (!copy) return;
  const h2 = copy.querySelector('h2');
  const actions = copy.querySelector('.exp-actions');
  const more = copy.querySelector('.more');
  const links = [...copy.querySelectorAll('.exp-actions .btn')];

  /* ---------------- placement ---------------- */

  const px = (v) => v + 'px';
  function put(el, r) {
    el.style.left = px(r[0]);
    el.style.top = px(r[1]);
    el.style.width = px(r[2]);
    el.style.height = px(r[3]);
  }

  function setArt(f, ox, oy, s) {
    ART_KEYS.forEach((key) => {
      if (key === 'cursor') return;
      const r = f.art[key];
      put(N[key], [ox + r[0] * s, oy + r[1] * s, Math.max(1, r[2] * s), Math.max(HAIR[key] ? 1 : 0.5, r[3] * s)]);
    });
    /* slash: fixed box between the bracket midpoints (54×83, 36×55 on phones);
       the narrow stroke itself is the CSS clip-path inside it */
    const SW = 54, SH = 83;
    const L = f.art.angL, R = f.art.angR;
    const ccx = (L[0] + L[2] / 2 + R[0] + R[2] / 2) / 2;
    const ccy = (L[1] + L[3] / 2 + R[1] + R[3] / 2) / 2;
    put(N.slash, [ox + ccx * s - SW / 2, oy + ccy * s - SH / 2, SW, SH]);

    /* cursor: PNG head + thin ring + hairline cross, both centred */
    const ring = f.art.ring;
    const hit = [ox + ring[0] * s, oy + ring[1] * s, ring[2] * s, ring[3] * s];
    put(N.ring, hit);
    const hx = hit[0] + hit[2] / 2;
    const hy = hit[1] + hit[3] / 2;
    put(N.crossH, [hx - hit[2] * 0.4, hy, hit[2] * 0.8, 1]);
    put(N.crossV, [hx, hy - hit[3] * 0.4, 1, hit[3] * 0.8]);
    /* head keeps its measured pt size (about 10pt), centred in the ring */
    const cw = Math.max(4, f.art.cursor[2] * s);
    const chh = cw * 10 / 9;
    N.cursor.style.left = px(hx - cw / 2);
    N.cursor.style.top = px(hy - chh / 2);
    N.cursor.style.width = px(cw);
    N.cursor.style.height = px(chh);
    N.cursor.style.display = 'block';
  }

  function setCopy(x, y, w, titleFs, titleLh, actTop, stack, btnH, btnFs, moreGap, moreFs, btnW) {
    copy.style.transform = 'none';
    copy.style.left = px(x);
    copy.style.top = px(y);
    copy.style.width = px(w);
    copy.style.bottom = 'auto';
    copy.style.right = 'auto';
    copy.style.textAlign = 'center';
    h2.style.fontSize = px(titleFs);
    h2.style.lineHeight = titleLh + 'px';
    h2.style.margin = '0';
    actions.style.display = 'flex';
    actions.style.flexDirection = stack ? 'column' : 'row';
    actions.style.flexWrap = stack ? 'wrap' : 'nowrap';
    actions.style.alignItems = 'center';
    actions.style.justifyContent = 'center';
    actions.style.gap = px(stack ? (btnW ? 9 : 10) : 14);
    actions.style.marginTop = px(Math.max(8, actTop - y - titleLh));
    links.forEach((a) => {
      const byHeight = btnW && Math.floor(36 * btnH / 52);
      a.style.flex = stack ? '0 0 auto' : '1 1 0';
      a.style.width = stack ? px(Math.min(btnW, w)) : '';
      a.style.height = px(btnH);
      a.style.minHeight = px(btnH);
      a.style.fontSize = px(byHeight || btnFs);
      a.style.padding = '0 ' + px(btnW ? 8 : stack ? 16 : 12);
      a.style.whiteSpace = 'nowrap';
      a.style.justifyContent = 'center';
    });
    more.style.marginTop = px(moreGap);
    more.style.minHeight = '44px';
    more.style.fontSize = px(moreFs);
  }

  /* ---------------- apply ---------------- */

  let raf = 0;
  function apply() {
    const vw = Math.max(280, Math.round(window.innerWidth));
    const vh = Math.max(280, Math.round(window.innerHeight));
    sec.style.setProperty('--x2-vw', px(vw));
    sec.style.setProperty('--x2-vh', px(vh));

    if (vw > vh && vh <= 560) return layoutLandscape(vw, vh);
    if (vw <= 480 && vh <= 735) return layoutCompact(vw, vh);
    layoutDefault(vw, vh);
  }

  const artSpan = (f, s) => Math.max(
    f.art.hands[1] + f.art.hands[3], f.art.moon[1] + f.art.moon[3], f.art.dots[1] + f.art.dots[3]
  ) * s - f.art.hourglass[1] * s;

  function layoutDefault(vw, vh) {
    const f = pick(vw);
    const s = vw / 1440;

    if (vw <= 760) {
      /* portrait tablet / phone: art on top, stacked copy underneath */
      const stack = true;
      setSlashSmall(f, s);
      const titleFs = vw >= 600 ? 24 : Math.max(18, Math.round(vw * 0.048));
      const titleLh = Math.round(titleFs * 1.35);
      const size = artSpan(f, s);
      if (vw <= 400) {
        /* 390 board verbatim: art at native scale, copy at y497 */
        setArt(f, 0, 0, s);
        setCopy(20, 497, Math.min(350, vw - 40), 20, 28, 545, stack, 52, 15, 10, 15, 236);
        return;
      }
      const btnH = 52;
      const btnW = Math.min(236, vw - 32);
      const actH = 2 * btnH + 9;
      const moreH = 44 + 10;
      const reserve = actH + 12 + moreH + 12;
      const y = Math.min(Math.round(vh * 0.589), vh - reserve - titleLh - 20);
      const as = Math.max(0.6, Math.min(1, (y - 20 - titleLh) / size));
      const top = Math.max(62, (y - titleLh - 20 - size * as) / 2 + 62);
      setArt(f, 0, top - f.art.hourglass[1] * s * as, s * as);
      const w = Math.min((vw <= 480 || vw >= 600) ? 350 : vw - 32, vw - 32);
      setCopy(Math.round((vw - w) / 2), y, w, titleFs, titleLh, y + titleLh + 20, stack, btnH, vw >= 600 ? 16 : 15, 10, 15, btnW);
      return;
    }
    if (vw <= 900) {
      /* narrow tablets: art on the upper half, copy centred underneath */
      const titleFs = 24;
      const titleLh = 32;
      const cover = titleLh + 20 + 2 * 50 + 10 + 10 + 15 + 14;
      const size = artSpan(f, s);
      const as = Math.max(0.6, Math.min(1, (vh - cover - 76) / size));
      const top = Math.max(62, (vh - cover - size * as) / 2 + 8);
      setArt(f, 0, top - f.art.hourglass[1] * s * as, s * as);
      setSlashSmall(f, s);
      /* copy centred in the 487-wide CTA column; two buttons side by side
         (y465 / y447), only stacked when 487 cannot hold both */
      const W = 487;
      const x = Math.round(Math.min(vw - W - 16, Math.max(16, lerp(574, 793, (vw - 1117) / (1440 - 1117)))));
      const actH0 = 2 * 50 + 10;
      const y = Math.round(Math.min(551 + (vh - 900) / 2, vh - actH0 - 10 - 33 - 66));
      const btnNative = vw <= 820 ? 236 : 238;
      const rowW = 2 * btnNative + 14;
      const stack = rowW > W;
      const actTop = y + titleLh + (stack ? 20 : 16);
      setCopy(x, y, W, titleFs, titleLh, actTop, stack, 50, 16, 10, 15, btnNative);
      return;
    }

    /* desktop / landscape tablet: art from the table; the CTA group is
       interpolated in CSS px, 1117→x574/y408, 1440→x793/y390, then clamped */
    setArt(f, 0, 0, s);
    const t = Math.min(1, Math.max(0, (vw - 1117) / (1440 - 1117)));
    const W = 487;
    const x = Math.round(Math.min(vw - W - 16, Math.max(16, lerp(574, 793, t))));
    const y0 = lerp(408, 390, t) + (vh - 936) / 2;
    const stack = false;
    const moreH = 44 + 12;
    const need = 36 + 21 + 52 + moreH;
    const y = Math.round(Math.max(70, Math.min(y0, vh - need - 10)));
    setCopy(x, y, W, 25, 36, y + 57, stack, 52, 16, 12, 15);
  }

  function setSlashSmall(f, s) {
    /* bracket mids line up on x≈195, y≈286; the 36×55 box spans y257–312 */
    N.slash.style.left = px(195 * s - 18);
    N.slash.style.top = px(286 * s - 27.5);
    N.slash.style.width = '36px';
    N.slash.style.height = '55px';
  }

  function layoutCompact(vw, vh) {
    /* 320×568: one scaled plate at the top, copy follows underneath */
    setSlashSmall(pick(vw), vw / 1440);
    const f = pick(vw);
    const s = vw / 1440;
    const artTop = 56;
    const size = artSpan(f, s);
    const cover = 24 + 20 + 2 * 46 + 10 + 8 + 14 + 10;
    const artH = Math.max(size * 0.55, Math.min(size, vh - artTop - cover - 6));
    const bottom = artTop + artH;
    setArt(f, 0, artTop - f.art.hourglass[1] * s * (artH / size), s * (artH / size));
    const w = vw - 32;
    setCopy(16, bottom + 2, w, 17, 24, bottom + 36, true, 46, 14, 8, 14);
  }

  function layoutLandscape(vw, vh) {
    /* short landscape: art on the left, CTA column on the right */
    const f = pick(Math.max(820, Math.min(vw, 1440)));
    const half = Math.round(vw * 0.56);
    const s = Math.min(half / 1440, 1);
    const size = artSpan(f, s);
    const leftPad = Math.max(0, -f.art.dots[0] * s);
    setArt(f, leftPad, Math.max(8, (vh - size) / 2) - f.art.hourglass[1] * s, s);
    const x = half + 8;
    const w = vw - x - 20;
    const stack = vh < 460 || w < 320;
    const titleLh = 22;
    const h = titleLh + 14 + (stack ? 2 * 44 + 8 : 44) + 8 + 40;
    const top = Math.max(44, Math.round(vh / 2 - h / 2));
    setCopy(x, top, w, 16, titleLh, top + titleLh + 14, stack, 44, stack ? 13 : 12, 8, 13);
  }

  function schedule() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(apply);
  }

  apply();
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', () => setTimeout(apply, 60));
  window.visualViewport?.addEventListener('resize', schedule);
})();