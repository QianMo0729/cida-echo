/* #fragments collage: independent picture nodes placed from four documented frames. */
(function () {
  'use strict';

  // Frames: 0 = 1117x936, 1 = 1440x900, 2 = 390x844, 3 = 820x900.
  var SEQ = { 0: [1117, 936], 1: [1440, 900], 2: [390, 844], 3: [820, 900] };
  var TABLE = {
    mountain: [[240, 456, 643, 92], [396, 438, 643, 92], [28, 436, 335, 48], [89, 285, 642, 92]],
    bust: [[407, 345, 237, 317], [508, 327, 305, 408], [86, 345, 230, 308], [240, 174, 305, 408]],
    planet: [[579, 506, 83, 83], [790, 488, 83, 83], [296, 466, 57, 57], [544, 335, 83, 83]],
    moon: [[367, 347, 49, 49], [468, 329, 49, 49], [42, 365, 30, 30], [66, 176, 49, 49]],
    grain: [[275, 596, 87, 11], [486, 578, 87, 11], [30, 529, 87, 11], [322, 445, 87, 11]],
    plus: [[272, 207, 24, 24], [373, 189, 24, 24], null, null],
    persp: [[110, 256, 808, 491], [266, 238, 808, 491], [28, 207, 335, 491], [-29, 96, 868, 491]],
    eye: [[382, 444, 189, 66], [483, 426, 189, 66], [58, 411, 136, 48], [119, 273, 189, 66]]
  };
  // centerX, centerY, size, final angle
  var ARC = {
    inner: [[502, 477, 500, 175], [658, 459, 500, 175], [188, 445, 360, 175], [410, 306, 500, 175]],
    outer: [[502, 477, 1185, 15], [658, 459, 1200, 15], [405, 662, 795, 15], [410, 306, 928, 15]],
    sector: [[558.5, 468, 928, -140], [720, 450, 1280, -140], [195, 368, 612, 0], [410, 450, 928, 0]]
  };
  var GLYPH = {
    sigma: [[432, 397], [533, 379], [88, 420], [108, 288]],
    radic: [[592, 407], [803, 389], [312, 395], [558, 280]],
    omega: [[672, 627], [883, 609], [342, 565], [632, 482]]
  };
  var SIGN = { sigma: '\u2211', radic: '\u221A', omega: '\u03A9' };
  // x, y, w, h, font
  var TITLE = [[56, 416, 137, 120, 60], [160, 397, 228, 120, 100], [20, 593, 137, 68, 60], [41, 576, 228, 120, 100]];
  var BODY = [[811, 396, 250], [928, 391, 352], [20, 679, 312], [41, 700, 738]];

  var DIR = 'assets/fragments/';
  var FILE = {
    mountain: DIR + 'silver-mountain.png',
    bust: DIR + 'hermes-bust.png',
    planet: DIR + 'citron-planet.png',
    moon: DIR + 'outlined-moon.png',
    grain: DIR + 'grain-strip.png',
    sector: DIR + 'radial-paper-sector.png',
    plus: DIR + 'crosshair-plus.png',
    perspD: DIR + 'perspective-lines-desktop.png',
    perspM: DIR + 'perspective-lines-mobile.png'
  };

  var HEADER = 54, PAD = 12, LINE = 26.25, LINES = 7;
  var PHONE = SEQ[2], TABLET = SEQ[3];

  // Each img gets fs-img plus its own class so the per-layer CSS (fan turn, entrances) matches.
  var CLS = {
    mountain: 'fs-mountain', bust: 'fs-bust', planet: 'fs-planet', moon: 'fs-moon',
    grain: 'fs-grain', sector: 'fs-sector', plus: 'fs-plus'
  };

  var root, scene, pics = {}, glyphs = [], arcs, title, copy, last = '';
  var fitRatio = 1, followOff = false;

  function el(tag, cls, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    (parent || scene).appendChild(n);
    return n;
  }
  function img(name, parent) {
    var n = el('img', CLS[name] ? 'fs-img ' + CLS[name] : 'fs-img', parent);
    n.src = FILE[name];
    n.alt = '';
    n.draggable = false;
    return n;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(a, b, t) {
    var out = [];
    for (var i = 0; i < a.length; i++) out.push(lerp(a[i], b[i], t));
    return out;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function build() {
    root = document.getElementById('fragments');
    if (!root || root.querySelector('.frag-scene')) return;
    scene = el('div', 'frag-scene', root.querySelector('.art') || root);
    scene.setAttribute('aria-hidden', 'true');

    pics.sector = img('sector', el('div', 'fs-layer'));
    var arcLayer = el('div', 'fs-layer');
    arcs = {
      inner: el('div', 'fs-arc fs-arc-inner', arcLayer),
      outer: el('div', 'fs-arc fs-arc-outer', arcLayer)
    };
    pics.persp = img('perspD', el('div', 'fs-fill', el('div', 'fs-layer')));
    pics.plus = img('plus', el('div', 'fs-layer'));

    var photo = el('div', 'fs-layer');
    pics.mountain = img('mountain', photo);
    pics.bust = img('bust', photo);
    pics.planet = img('planet', photo);
    pics.moon = img('moon', el('div', 'fs-layer'));
    var marks = el('div', 'fs-layer');
    pics.grain = img('grain', marks);
    pics.eye = el('div', 'fs-eye', marks);

    ['sigma', 'radic', 'omega'].forEach(function (key) {
      var g = el('span', 'fs-glyph');
      g.textContent = SIGN[key];
      g.dataset.key = key;
      glyphs.push(g);
    });

    var wave = root.querySelector('canvas.wave');
    if (wave) {
      root.insertBefore(wave, root.firstChild);
      wave.classList.add('fs-wave');
    }

    var word = root.querySelector('.frag-word');
    if (word) {
      var text = word.textContent.trim();
      word.textContent = '';
      var label = el('span', 'fs-title', word);
      label.textContent = text;
      title = { outer: word, label: label };
    }
    var p = root.querySelector('.frag-copy p');
    if (p) { p.classList.add('fs-body'); copy = { box: p.parentNode, p: p }; }

    var onSize = function () {
      var next = innerWidth + ':' + innerHeight;
      if (next === last) return;
      last = next;
      place();
    };
    if (window.ResizeObserver) new ResizeObserver(onSize).observe(scene);
    window.addEventListener('resize', onSize);
    window.addEventListener('orientationchange', function () { last = ''; setTimeout(onSize, 60); });
    onSize();
    expose();

    // Re-measure copy once webfonts settle (metrics change the last line's baseline).
    var fonts = document.fonts;
    if (fonts && fonts.ready && fonts.ready.then) fonts.ready.then(function () { place(); });
    else setTimeout(function () { place(); }, 0);
  }

  // Track .is-active flips so cold-opening via #fragments still plays the entrance.
  function expose() {
    if (root.classList.contains('is-active')) root.dataset.fs = 'on';
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (root.classList.contains('is-active')) root.dataset.fs = 'on';
      }).observe(root, { attributes: true, attributeFilter: ['class'] });
    }
  }

  // Copy labels "size/line" together on narrow phones so the paragraph can keep its ratio.
  function fitLabels() {
    var labels = copy.box.querySelectorAll('.frag-label, label');
    for (var i = 0; i < labels.length; i++) {
      var fs = labels[i].dataset.fsSize;
      if (!fs) {
        fs = labels[i].dataset.fsSize = getComputedStyle(labels[i]).fontSize;
        labels[i].style.fontSize = fs;
        labels[i].style.lineHeight = getComputedStyle(labels[i]).lineHeight;
      }
      var n = parseFloat(fs) || 12;
      labels[i].style.fontSize = n * fitRatio + 'px';
      labels[i].style.lineHeight = n * 1.4 * fitRatio + 'px';
    }
  }

  function place() {
    if (!scene) return;
    detach();
    var w = innerWidth, h = innerHeight;
    if (w > h * 1.35 && h <= 560) root.dataset.mode = 'landscape';
    else if (w < 650) root.dataset.mode = 'phone';
    else if (w <= 900) root.dataset.mode = 'tablet';
    else root.dataset.mode = 'desktop';
    if (root.dataset.mode === 'landscape') landscape(w, h);
    else if (root.dataset.mode === 'desktop') desktop(w, h);
    else adaptive(w, h);
    follow();
  }

  // Narrow phones: stop re-following once the copy fits inside h - PAD.
  function detach() {
    followOff = false;
    title.outer.style.transition = 'none';
    copy.box.style.transition = 'none';
  }

  // Keep the copy's last line above h - PAD by easing title + copy up by the overflow.
  function follow() {
    if (followOff || !copy || !title) return;
    var w = innerWidth, h = innerHeight;
    if ((root.dataset.mode !== 'phone' && root.dataset.mode !== 'tablet') || h >= 800) return;
    var solid = copy.box.offsetTop + copy.box.offsetHeight;
    var over = solid - (h - PAD);
    if (over <= 0) {
      if (fitRatio !== 1) {
        fitRatio = 1;
        fitLabels();
        copy.p.style.fontSize = '';
        copy.p.style.lineHeight = '';
        place();
      }
      followOff = true;
      return;
    }
    if (w < 360 && fitRatio !== 0.75) {
      fitRatio = 0.75;
      fitLabels();
      copy.p.style.fontSize = '14px';
      copy.p.style.lineHeight = '21px';
      copy.p.style.width = '100%';
      place();
    }
    title.outer.style.top = (parseFloat(title.outer.style.top) - over) + 'px';
    copy.box.style.top = (parseFloat(copy.box.style.top) - over) + 'px';
    title.outer.style.bottom = 'auto';
    copy.box.style.bottom = 'auto';
  }

  function box(n, r) {
    if (!n) return;
    n.style.display = r ? '' : 'none';
    if (!r) return;
    n.style.left = r[0] + 'px';
    n.style.top = r[1] + 'px';
    n.style.width = r[2] + 'px';
    n.style.height = r[3] + 'px';
  }

  function ring(n, spec) {
    var size = spec[2];
    n.style.width = size + 'px';
    n.style.height = size + 'px';
    n.style.left = spec[0] - size / 2 + 'px';
    n.style.top = spec[1] - size / 2 + 'px';
    n.style.setProperty('--turn', spec[3] + 'deg');
  }

  function fan(spec, dy) {
    dy = dy || 0;
    box(pics.sector, [spec[0] - spec[2] / 2, spec[1] - spec[2] / 2 + dy, spec[2], spec[2]]);
    pics.sector.style.setProperty('--turn', spec[3] + 'deg');
  }

  function glyphAt(p, x, y, size) {
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    if (size) p.style.fontSize = size + 'px';
  }

  function desktop(w, h) {
    var t = w <= 1117 ? 0 : w >= 1440 ? 1 : (w - 1117) / 323;
    // Reference heights 936 (1117) -> 900 (1440) keep the page dip aligned; arcs and fan follow the half-height shift.
    var refH = lerp(SEQ[0][1], SEQ[1][1], t);
    var dy = (h - refH) / 2;
    var R = function (k) { return mix(TABLE[k][0], TABLE[k][1], t); };
    var A = function (k, arc) {
      var a = mix(ARC[k][0], ARC[k][1], t);
      return [a[0], a[1] + (arc || 0), a[2], a[3]];
    };
    var M = function (r) { return [r[0], r[1] + dy, r[2], r[3]]; };
    var G = function (k) { var a = GLYPH[k][0], b = GLYPH[k][1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + dy]; };

    fan(A('sector', dy));
    ring(arcs.inner, A('inner', dy));
    ring(arcs.outer, A('outer', dy));
    box(pics.persp.parentNode, M(R('persp')));
    pics.persp.src = FILE.perspD;
    ['mountain', 'bust', 'planet', 'moon', 'grain'].forEach(function (k) { box(pics[k], M(R(k))); });
    box(pics.plus, M(R('plus')));
    box(pics.eye, M(R('eye')));
    glyphs.forEach(function (g) {
      var p = G(g.dataset.key);
      glyphAt(g, p[0], p[1], '');
    });
    var T = mix(TITLE[0], TITLE[1], t);
    titleBox([T[0], T[1] + dy, T[2], T[3], T[4]], 700);
    var B = mix(BODY[0], BODY[1], t);
    // Narrow desktops (e.g. 915/1024 wide) clamp the copy's left edge so it never leaves w - 12.
    copyBox([Math.min(B[0], w - PAD - B[2]), B[1] + dy, B[2]], LINE, 700, '');
  }

  // Phone (390x844) and tablet (820x900) compositions; frames blend by aspect ratio.
  function adaptive(w, h) {
    var pr = PHONE[0] / PHONE[1], tr = TABLET[0] / TABLET[1], ar = w / h;
    var t = clamp((ar - pr) / (tr - pr), 0, 1);
    var base = mix(SEQ[2], SEQ[3], t), k = Math.min(w / base[0], h / base[1]);
    var pad = w < base[0] ? Math.min(12, Math.max(8, 12 * k)) : 12;

    var geo = function (table, key) {
      if (!table[key][2] || !table[key][3]) return null;
      return mix(table[key][2], table[key][3], t);
    };
    var R = function (key) { var r = geo(TABLE, key); return r ? [r[0] * k, r[1] * k, r[2] * k, r[3] * k] : null; };
    var A = function (key) { var a = mix(ARC[key][2], ARC[key][3], t); return [a[0] * k, a[1] * k, a[2] * k, a[3]]; };
    var T = mix(TITLE[2], TITLE[3], t), B = mix(BODY[2], BODY[3], t);
    var font = lerp(15, 18, t), line = lerp(26.25, 28, t);

    fan(A('sector'));
    ring(arcs.inner, A('inner'));
    ring(arcs.outer, A('outer'));
    box(pics.persp.parentNode, R('persp'));
    pics.persp.src = FILE.perspM;
    ['mountain', 'bust', 'planet', 'moon', 'grain'].forEach(function (key) { box(pics[key], R(key)); });
    box(pics.plus, null);
    box(pics.eye, R('eye'));
    glyphs.forEach(function (g) {
      var pair = GLYPH[g.dataset.key], x = lerp(pair[2][0], pair[3][0], t), y = lerp(pair[2][1], pair[3][1], t);
      glyphAt(g, x * k, y * k, Math.round(lerp(14, 20, t) * k) + 'px');
    });

    titleBox([T[0] * k, T[1] * k, T[2] * k, T[3] * k, T[4] * k], 700);
    var copyW = Math.max(fitRatio < 1 ? w - PAD * 2 : 0, Math.min(B[2] * k, w - pad * 2));
    copyBox([B[0] * k, B[1] * k, copyW], line, 700, font);
    fitLabels();
  }

  // Phones held sideways: tablet art on the left, copy on the right.
  function landscape(w, h) {
    var k = Math.min(w, h / TABLET[1] * 1.3, (w * 0.52) / 380);
    k = clamp(k, 0.25, 0.62);
    var dx = 90 * k, dy = -55 * k;
    var R = function (key) {
      var r = TABLE[key][3];
      return r ? [r[0] * k + dx, r[1] * k + dy, r[2] * k, r[3] * k] : null;
    };
    var A = function (key) {
      var a = ARC[key][3];
      return [a[0] * k + dx, a[1] * k + dy, a[2] * k, a[3]];
    };

    fan(A('sector'));
    ring(arcs.inner, A('inner'));
    ring(arcs.outer, A('outer'));
    box(pics.persp.parentNode, R('persp'));
    pics.persp.src = FILE.perspM;
    ['mountain', 'bust', 'planet', 'moon', 'grain'].forEach(function (key) { box(pics[key], R(key)); });
    box(pics.plus, null);
    box(pics.eye, R('eye'));
    glyphs.forEach(function (g) {
      var pair = GLYPH[g.dataset.key][3];
      glyphAt(g, pair[0] * k + dx, pair[1] * k + dy, Math.round(18 * k) + 'px');
    });

    var cx = w * 0.47;
    titleBox([cx, 100, w * 0.5, 62, 45], 700);
    copyBox([cx, 170, w - cx - 24], 20, 700, 14);
  }

  function titleBox(r, weight) {
    if (!title) return;
    var o = title.outer;
    o.style.position = 'absolute';
    o.style.left = r[0] + 'px';
    o.style.top = r[1] + 'px';
    o.style.width = r[2] + 'px';
    o.style.height = r[3] + 'px';
    o.style.right = 'auto';
    o.style.bottom = 'auto';
    o.style.margin = '0';
    o.style.transform = 'none';
    o.style.display = 'block';
    o.style.whiteSpace = 'nowrap';
    o.style.fontSize = r[4] + 'px';
    o.style.fontWeight = weight + '';
    o.style.letterSpacing = '0.14em';
    title.label.style.fontSize = r[4] + 'px';
    title.label.style.lineHeight = '1';
    title.label.style.fontWeight = weight + '';
    title.label.style.letterSpacing = '0.14em';
  }

  function copyBox(r, line, weight, size) {
    if (!copy) return;
    var b = copy.box, p = copy.p;
    b.style.position = 'absolute';
    b.style.left = r[0] + 'px';
    b.style.top = r[1] + 'px';
    b.style.width = r[2] + 'px';
    b.style.height = 'auto';
    b.style.right = 'auto';
    b.style.bottom = 'auto';
    b.style.margin = '0';
    b.style.transform = 'none';
    p.style.position = 'relative';
    p.style.left = '0';
    p.style.right = 'auto';
    p.style.top = '0';
    p.style.bottom = 'auto';
    p.style.width = '100%';
    p.style.margin = '0';
    p.style.transform = 'none';
    p.style.lineHeight = line + 'px';
    p.style.fontWeight = weight + '';
    p.style.fontSize = typeof size === 'number' ? size + 'px' : size;
    p.style.textAlign = 'left';
  }

  build();
})();