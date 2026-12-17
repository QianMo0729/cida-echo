/* wave-design.js — 辞达展示页声波画布流动
 * 单文件、自包含：只创建/使用自己场景内的 canvas.wave，只对场景做被动指针监听。
 * 每条竖条直接取自原始 Image 的连续区域，一次 drawImage 映射到目标 canvas；
 * 无临时画布、无读像素、无降采样、无格子化。
 */
(function () {
  'use strict';

  var FLAG = Symbol.for('wave-design.bound');
  if (window[FLAG]) return;
  try { window[FLAG] = true; } catch (e) { /* ignore */ }

  var RES = {
    top: { desktop: 'boards/desktop/wave-home.webp', mobile: 'boards/mobile/wave-home.webp' }
  };

  /* 第三屏改由独立原生绘图器（CidaFragmentRibbon）绘制，不再取图 */
  var FRAG_SCRIPT = 'assets/fragments/fragment-ribbon.js';
  var FRAG_DATA = 'assets/fragments/wave-contour-study.json';
  var FRAG_FPS = 30;

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(mq && mq.matches);
  var pageVisible = !document.hidden;

  var imgs = {};            // url -> { img, ok }
  var instances = [];
  var raf = 0;
  var lastNow = 0;

  function resolveUrl(rel) {
    try { return new URL(rel, document.baseURI).href; } catch (e) { return rel; }
  }

  function getImage(sceneKey, variant) {
    var url = resolveUrl(RES[sceneKey][variant]);
    var rec = imgs[url];
    if (rec) return rec;
    rec = imgs[url] = { img: new Image(), ok: false };
    rec.img.decoding = 'async';
    rec.img.onload = function () { rec.ok = true; adoptLoaded(rec); scheduleAll(); };
    rec.img.onerror = function () { rec.ok = false; };
    rec.img.src = url;
    return rec;
  }

  function pickVariant(w, h) {
    var narrow = window.innerWidth <= 820 && window.innerHeight > window.innerWidth;
    var portrait = h > w * 1.05;
    return (narrow || (portrait && w < 720)) ? 'mobile' : 'desktop';
  }

  /* 动画是否允许运行：几何可见 + 章节激活 + 文档可见 + 图片就绪 */
  function isLive(inst) {
    return inst && inst.visible && inst.active && pageVisible && inst.ready;
  }

  /* contain 后的实际内容框（设备像素）；高宽比与原图不同时上下或左右留白 */
  function contentBox(inst) {
    if (!inst.srcW || !inst.srcH) return { x: 0, y: 0, w: 0, h: 0, s: 1 };
    var s = Math.min(inst.pixW / inst.srcW, inst.pixH / inst.srcH);
    var w = inst.srcW * s, h = inst.srcH * s;
    return { x: (inst.pixW - w) / 2, y: (inst.pixH - h) / 2, w: w, h: h, s: s };
  }

  /* 场景是否为当前激活章节：显式 aria-hidden="true" 或 inert 即不激活；
   * 同一宿主里存在带 .is-active 的互斥固定屏时，只有当前 .is-active 的该项激活；
   * 未提供这些状态（独立 HTML）时按实际几何可见度处理 */
  function sceneActive(scene) {
    if (!scene || !scene.isConnected) return true;
    if (scene.hasAttribute('inert')) return false;
    if (scene.getAttribute('aria-hidden') === 'true') return false;
    var parent = scene.parentElement;
    if (parent && parent.querySelector(':scope > .is-active')) return scene.classList.contains('is-active');
    return true;
  }

  /* 按当前尺寸选图；返回是否有实例换了图（需立即重绘） */
  function syncSources() {
    var changed = false;
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (inst.mode === 'fragments') continue;
      var v = pickVariant(inst.cssW, inst.cssH);
      if (inst.variant === v && inst.rec) continue;
      inst.variant = v;
      inst.rec = getImage(inst.key, v);
      inst.srcW = 0;
      inst.srcH = 0;
      inst.ready = false;
      if (inst.rec.ok) adopt(inst);
      changed = true;
    }
    return changed;
  }

  /* 就绪只取决于当前选定资源是否成功，与屏幕是否可见无关 */
  function adopt(inst) {
    if (!inst.rec || !inst.rec.ok) return false;
    var img = inst.rec.img;
    var w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return false;
    inst.srcW = w;
    inst.srcH = h;
    inst.ready = true;
    return true;
  }

  /* 资源加载完成时，为所有仍选用这个资源、尚未就绪的实例完成准备 */
  function adoptLoaded(rec) {
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (inst.rec === rec && !inst.ready) adopt(inst);
    }
  }

  /* 每次检查当前资源可用；可见则绘制首帧 */
  function ensureReady(inst) {
    if (inst.mode === 'fragments') {
      if (inst.ready && inst.visible && inst.active && !inst.drawn) {
        inst.drawn = drawFragmentStatic(inst);
      }
      return inst.ready;
    }
    if (!inst.ready) adopt(inst);
    if (inst.ready && inst.visible && inst.active && !inst.drawn) {
      drawStatic(inst);
      inst.drawn = true;
    }
    return inst.ready;
  }

  /* 静态原图：一次完整 drawImage，与同尺寸普通图片逐像素一致 */
  function drawStatic(inst) {
    if (!inst.ready) return;
    var ctx = inst.ctx, W = inst.pixW, H = inst.pixH;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    var b = contentBox(inst);
    ctx.drawImage(inst.rec.img, b.x, b.y, b.w, b.h);
  }

  /* 动画帧：同一 contain 比例与实际内容高度；每条竖条单次直接映射原图连续区域 */
  function drawFrame(inst, t, fade) {
    var srcW = inst.srcW, srcH = inst.srcH;
    var ctx = inst.ctx;
    if (!ctx || !inst.pixW || !inst.pixH) return;
    var b = contentBox(inst);
    var s = b.s;
    var offX = b.x, offY = b.y, contentW = b.w, contentH = b.h;
    var visX0 = offX, visX1 = offX + contentW;

    var p = inst.pointer;
    var amp = p.amp, px = p.x;
    var radius = 200 * inst.dpr;
    var lift = (p.y - (offY + contentH * 0.5)) / (inst.pixH || 1);
    var cols = Math.max(1, Math.round(contentW / (2 * inst.dpr)));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    /* 先铺白底（含上下留白），避免不透明画布的原生黑像素露出 */
    ctx.clearRect(0, 0, inst.pixW, inst.pixH);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, inst.pixW, inst.pixH);

    for (var i = 0; i < cols; i++) {
      var gx0 = visX0 + contentW * i / cols;
      var gx1 = visX0 + contentW * (i + 1) / cols;
      var sx0 = Math.round((gx0 - offX) / s);
      var sx1 = Math.round((gx1 - offX) / s);
      if (sx1 <= sx0) sx1 = sx0 + 1;
      if (sx0 < 0) sx0 = 0;
      if (sx1 > srcW) sx1 = srcW;
      if (sx1 <= sx0) continue;

      var xCss = ((gx0 + gx1) * 0.5 - offX) / s;
      var off = 3.2 * Math.sin(0.0048 * xCss - 0.75 * t)
        + 1.7 * Math.sin((0.0048 * xCss - 0.75 * t) * 1.83 + 1.25)
        + 0.9 * Math.sin((0.0048 * xCss - 0.75 * t) * 2.7 + xCss * 0.012 - 0.6 * t);
      off *= fade;
      var dx = (gx0 + gx1) * 0.5 - px;
      if (amp > 0.001 && dx < radius && dx > -radius) {
        var f = 1 - (dx * dx) / (radius * radius);
        off += amp * 14 * f * f * (0.65 + lift * 0.9);
      }
      /* 位移只改变目标纵向位置，目标高度始终为内容实际高，避免整画布拉伸 */
      var dy = offY + off * inst.dpr;

      var tx0 = Math.round(gx0);
      var tw = Math.max(1, Math.round(gx1) - tx0);
      /* 目标高度 = 静态 contain 后的实际内容高；位移只移动纵向位置，不拉伸 */
      ctx.drawImage(inst.rec.img, sx0, 0, sx1 - sx0, srcH, tx0, dy, tw, contentH);
    }
  }

  /* ---------------- 第三屏：独立绘图器单帧 ---------------- */
  var fragScript = null;    // 'load' | 'ok' | 'fail'
  var fragJson = null;      // 'load' | 'ok' | 'fail'
  var fragContour = null;   // 解析后的 JSON 对象（仅 http/https 成功时存在）

  function ribbonReady() {
    return !!(window.CidaFragmentRibbon && typeof window.CidaFragmentRibbon.draw === 'function');
  }

  function canFetch() {
    var p = location.protocol;
    return p === 'http:' || p === 'https:';
  }

  function fragSettled() {
    return fragScript !== 'load' && (!canFetch() || fragJson !== 'load');
  }

  /* 只画一帧；返回是否真正交给绘图器 */
  function drawFragment(inst, t, strength) {
    if (!ribbonReady() || !inst.ctx || !inst.pixW || !inst.pixH) return false;
    var p = inst.pointer;
    window.CidaFragmentRibbon.draw(inst.canvas, {
      cssWidth: inst.cssW, cssHeight: inst.cssH, dpr: inst.dpr,
      time: t, contour: fragContour,
      pointer: { x: p.x / inst.pixW, y: p.y / inst.pixH, strength: strength }
    });
    return true;
  }

  /* 静帧：减少动态或首帧统一 time=0、strength=0 */
  function drawFragmentStatic(inst) {
    return drawFragment(inst, 0, 0);
  }

  function markFragReady() {
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (inst.mode !== 'fragments') continue;
      inst.ready = true;
      if (inst.visible && inst.active && !inst.drawn) {
        inst.drawn = drawFragmentStatic(inst);
      }
    }
    resumeIfLive();
  }

  function loadFragmentScript() {
    if (fragScript) return;
    fragScript = 'load';
    var s = document.createElement('script');
    s.src = FRAG_SCRIPT;
    s.async = true;
    s.onload = function () {
      fragScript = ribbonReady() ? 'ok' : 'fail';
      markFragReady();
    };
    s.onerror = function () {
      fragScript = 'fail';
      updateFragments();
    };
    (document.head || document.documentElement).appendChild(s);
  }

  function fetchFragmentData() {
    if (fragJson || !canFetch() || typeof fetch !== 'function') return;
    fragJson = 'load';
    fetch(FRAG_DATA, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('contour ' + r.status);
      return r.json();
    }).then(function (data) {
      fragContour = data;
      fragJson = 'ok';
      updateFragments();
    }).catch(function () {
      fragJson = 'fail';
      updateFragments();
    });
  }

  /* 材料先后到达时只重绘一次；停留期间立即按当前时间出帧，已在播放的则原地续接 */
  function updateFragments() {
    if (!fragSettled()) return;
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (inst.mode !== 'fragments') continue;
      if (!(inst.visible && inst.active)) continue;
      if (reduced) { inst.drawn = drawFragmentStatic(inst); }
      else if (isLive(inst)) {
        var p = inst.pointer;
        inst.drawn = drawFragment(inst, inst.phase, p.amp);
        inst.fragNow = null;   // 下一帧立即接上，不等待节流
      }
    }
    resumeIfLive();
  }

  function advancePointer(p, dt) {
    var k = Math.min(1, dt * 0.012);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    if (performance.now() - p.last > 1200) p.target = 0;
    p.amp += (p.target - p.amp) * Math.min(1, dt * 0.004);
    if (p.target === 0 && p.amp < 0.003) p.amp = 0;
  }

  /* ---------------- 调度 ---------------- */
  function anyLive() {
    if (!pageVisible) return false;
    for (var i = 0; i < instances.length; i++) {
      if (isLive(instances[i])) return true;
    }
    return false;
  }

  function tick(now) {
    raf = 0;
    var dt = lastNow ? Math.min(now - lastNow, 64) : 16;
    lastNow = now;

    /* 第三屏按自己上一帧的时间累加，避免与首页共用循环时被 30fps 节流失真 */
    var fragDt = 0;
    for (var j = 0; j < instances.length; j++) {
      var f = instances[j];
      if (f.mode !== 'fragments' || !f.lastNow) continue;
      var d = Math.min(now - f.lastNow, 64);
      if (d > fragDt) fragDt = d;
    }

    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (!isLive(inst)) continue;
      if (inst.mode === 'fragments') {
        var fp = inst.pointer;
        advancePointer(fp, dt);
        /* 第三屏限 30fps；每帧只调用独立绘图器一次 */
        if (inst.fragNow != null && now - inst.fragNow < 1000 / FRAG_FPS - 4) continue;
        /* 时间以原父程序可见时所积累的秒数为单位 */
        inst.phase = (inst.phase || 0) + (fragDt || dt) / 1000;
        inst.fragNow = now;
        inst.drawn = drawFragment(inst, inst.phase, fp.amp);
        inst.lastNow = now;
        continue;
      }
      /* 相位只在实例实际可见的帧间累加，离开期间不计 */
      inst.phase = (inst.phase || 0) + dt / 1000;
      var fade = inst.phase < 1 ? inst.phase * inst.phase * (3 - 2 * inst.phase) : 1;
      advancePointer(inst.pointer, dt);
      drawFrame(inst, inst.phase, fade);
    }

    if (!reduced && anyLive()) raf = requestAnimationFrame(tick);
  }

  function start() {
    if (reduced || raf) return;
    lastNow = 0;
    raf = requestAnimationFrame(tick);
  }

  /* 统一入口：无活动实例时停止下一帧并让各实例相位从零重新柔和起幅 */
  function resumeIfLive() {
    if (reduced) return;
    if (anyLive()) start();
    else {
      stop();
      for (var i = 0; i < instances.length; i++) {
        var inst = instances[i];
        if (!isLive(inst)) inst.phase = 0;
      }
    }
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastNow = 0;
  }

  function scheduleAll() {
    var changed = syncSources();
    for (var i = 0; i < instances.length; i++) {
      ensureReady(instances[i]);
    }
    if (changed) recomputeStates();
    resumeIfLive();
  }

  /* ---------------- 尺寸 ---------------- */
  function measure(inst) {
    var r = inst.canvas.getBoundingClientRect();
    var w = r.width || inst.canvas.clientWidth || 1;
    var h = r.height || inst.canvas.clientHeight || 1;
    var dpr = Math.min(2.5, Math.max(1, window.devicePixelRatio || 1));
    var pw = Math.max(1, Math.round(w * dpr));
    var ph = Math.max(1, Math.round(h * dpr));
    if (w === inst.cssW && h === inst.cssH && pw === inst.pixW && ph === inst.pixH) return false;
    inst.cssW = w; inst.cssH = h;
    inst.dpr = dpr; inst.pixW = pw; inst.pixH = ph;
    if (inst.canvas.width !== pw) inst.canvas.width = pw;
    if (inst.canvas.height !== ph) inst.canvas.height = ph;
    return true;
  }

  function blank(inst) {
    if (!inst.ctx || !inst.pixW || !inst.pixH) return;
    inst.ctx.setTransform(1, 0, 0, 1, 0, 0);
    inst.ctx.globalAlpha = 1;
    inst.ctx.globalCompositeOperation = 'source-over';
    inst.ctx.fillStyle = '#fff';
    inst.ctx.fillRect(0, 0, inst.pixW, inst.pixH);
  }

  /* ResizeObserver / 旋转 / 窗口变化都真正重新量尺寸并重绘 */
  function remeasure() {
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      var changed = measure(inst);
      if (inst.mode === 'fragments') {
        /* 尺寸变化清空了画布；未就绪时交给每次重算补画，就绪时这里立即补一帧 */
        inst.drawn = false;
        if (inst.visible && inst.active && inst.ready) {
          inst.drawn = reduced ? drawFragmentStatic(inst) : !!drawFragment(inst, inst.phase, inst.pointer.amp);
          inst.fragNow = null;
        }
        continue;
      }
      var v = pickVariant(inst.cssW, inst.cssH);
      var switched = v !== inst.variant;
      if (!changed && !switched) continue;
      /* 尺寸刚初始化：原图未就绪前先铺纯白，避免不透明画布短暂发黑 */
      if (changed) blank(inst);
      if (switched) {
        inst.variant = v;
        inst.rec = getImage(inst.key, v);
        inst.srcW = 0;
        inst.srcH = 0;
        inst.ready = false;
        inst.phase = 0;
      }
      inst.drawn = false;
      if (ensureReady(inst) && !isLive(inst)) { drawStatic(inst); inst.drawn = true; }
    }
    resumeIfLive();
  }

  /* ---------------- 可见交集 ---------------- */
  /* 严格正宽且正高：完全不贴视口边缘也算不可见；固定堆叠时取激活场景的矩形 */
  function computeVisible(inst) {
    var scene = inst.scene;
    if (!scene || !scene.isConnected) return false;
    var vw = document.documentElement.clientWidth || window.innerWidth || 0;
    var vh = document.documentElement.clientHeight || window.innerHeight || 0;
    if (vw <= 0 || vh <= 0) return false;
    var host = inst.stackActive ? scene : inst.canvas;
    var r = host.getBoundingClientRect();
    var left = Math.max(r.left, 0), top = Math.max(r.top, 0);
    var right = Math.min(r.right, vw), bottom = Math.min(r.bottom, vh);
    return (right - left) > 0 && (bottom - top) > 0;
  }

  /* 是否处于固定堆叠（多个场景叠在同一位置） */
  function detectStack() {
    var n = 0, r0 = null;
    for (var i = 0; i < instances.length; i++) {
      var s = instances[i].scene;
      if (!s || !s.isConnected) continue;
      var r = s.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (!r0) { r0 = r; n++; continue; }
      if (Math.abs(r.left - r0.left) < 4 && Math.abs(r.top - r0.top) < 4
        && Math.abs(r.width - r0.width) < 4 && Math.abs(r.height - r0.height) < 4) n++;
    }
    return n > 1;
  }

  function recomputeStates() {
    /* 冷加载时同步选图，保证每次几何重算都基于当前尺寸对应的资源 */
    syncSources();
    var stacked = detectStack();
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (inst.stackActive !== stacked && !isLive(inst)) inst.phase = 0;
      inst.stackActive = stacked;
      inst.active = sceneActive(inst.scene);
      inst.visible = computeVisible(inst);
      /* 重新进入时首帧从 time=0 静帧起步 */
      if (!inst.visible) inst.drawn = false;
      ensureReady(inst);
      if ((!inst.visible || !inst.active) && inst.pointer.target) {
        inst.pointer.target = 0;
      }
    }
    resumeIfLive();
  }

  /* 固定堆叠的滚动不改变场景位置，用滚动/尺寸事件补算可见度 */
  var recomputePending = false;
  function queueRecompute() {
    if (recomputePending) return;
    recomputePending = true;
    requestAnimationFrame(function () {
      recomputePending = false;
      recomputeStates();
    });
  }

  /* ---------------- 挂载与被动监听 ---------------- */
  function mount(key) {
    var scene = document.getElementById(key);
    if (!scene) return;
    var canvas = scene.querySelector('canvas.wave');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'wave';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.pointerEvents = 'none';
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      /* 插在场景第一项，位于前景内容之下；只设置画布自身布局 */
      if (scene.firstChild) scene.insertBefore(canvas, scene.firstChild);
      else scene.appendChild(canvas);
    }

    var isFrag = key === 'fragments';
    var inst = {
      canvas: canvas, ctx: canvas.getContext('2d', { alpha: true }), key: key,
      mode: isFrag ? 'fragments' : 'photo',
      scene: scene, stackActive: false,
      cssW: 0, cssH: 0, dpr: 0, pixW: 0, pixH: 0,
      variant: '', rec: null, srcW: 0, srcH: 0, ready: false, drawn: false,
      visible: false, active: true, phase: 0, fragNow: null, lastNow: 0,
      pointer: { x: 0, y: 0, tx: 0, ty: 0, amp: 0, target: 0, last: -1e9 }
    };
    inst.canvas.style.pointerEvents = 'none';
    instances.push(inst);
    canvas.__wave = inst;

    measure(inst);
    if (inst.mode === 'fragments') {
      /* 不铺底色、不取图；就绪只取决于独立绘图器是否已到达 */
      if (ribbonReady()) inst.ready = true;
      loadFragmentScript();
      fetchFragmentData();
    } else {
      /* alpha:false 兜底与尺寸初始化同刻：先铺纯白再等原图 */
      blank(inst);
      inst.variant = pickVariant(inst.cssW, inst.cssH);
      inst.rec = getImage(key, inst.variant);
    }

    var p = inst.pointer;
    var move = function (e) {
      if (e.pointerType === 'touch') return;
      if (!inst.active) { p.target = 0; return; }
      var r = inst.canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) { p.target = 0; return; }
      p.tx = x * inst.dpr;
      p.ty = y * inst.dpr;
      if (p.last < 0) { p.x = p.tx; p.y = p.ty; }
      p.last = performance.now();
      p.target = 1;
      resumeIfLive();
    };
    var leave = function () { p.target = 0; };
    scene.addEventListener('pointermove', move, { passive: true });
    scene.addEventListener('pointerleave', leave, { passive: true });
    scene.addEventListener('pointercancel', leave, { passive: true });
    scene.addEventListener('pointerup', leave, { passive: true });

    /* 观察器只负责在滚动进入/离开时触发重算；真实可见度由严格几何判定，
     * 固定堆叠中重叠的画布不会被误判为全部可见 */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function () {
        if (!inst.stackActive) recomputeStates();
      }, { threshold: [0, 0.0001, 0.01] }).observe(canvas);
    }

    /* CSS 翻页转入视口期间交点可能还未判定：宿主转场结束后刷新真实几何 */
    var host = scene.parentElement;
    if (host) {
      host.addEventListener('transitionend', queueRecompute, { passive: true });
      host.addEventListener('animationend', queueRecompute, { passive: true });
    }

    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { remeasure(); }).observe(canvas);
    }

    /* 只听自己场景的 class / aria-hidden / inert 变化 */
    if ('MutationObserver' in window) {
      new MutationObserver(function () { recomputeStates(); }).observe(scene, {
        attributes: true, attributeFilter: ['class', 'aria-hidden', 'inert']
      });
    }
  }

  function init() {
    mount('top');
    mount('fragments');
    recomputeStates();
    scheduleAll();
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { remeasure(); recomputeStates(); }, 80);
    queueRecompute();
  }, { passive: true });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { remeasure(); recomputeStates(); }, 200);
    queueRecompute();
  });
  /* 原生滚动：只读几何，不拦截 */
  window.addEventListener('scroll', queueRecompute, { passive: true });

  document.addEventListener('visibilitychange', function () {
    pageVisible = !document.hidden;
    if (!pageVisible) {
      stop();
      for (var i = 0; i < instances.length; i++) {
        instances[i].pointer.amp = 0;
        instances[i].pointer.target = 0;
        instances[i].pointer.last = -1e9;
        instances[i].phase = 0;
        instances[i].fragNow = null;
        instances[i].lastNow = 0;
      }
    } else {
      recomputeStates();
    }
  });

  if (mq) {
    var onMq = function () {
      reduced = !!mq.matches;
      if (reduced) {
        stop();
        for (var i = 0; i < instances.length; i++) {
          var inst = instances[i];
          inst.pointer.amp = 0;
          inst.pointer.target = 0;
          inst.pointer.last = -1e9;
          inst.phase = 0;
          /* 减少动态：就绪与几何可见即重绘静帧，不依赖当前激活标记 */
          if (inst.ready && inst.visible) {
            inst.drawn = inst.mode === 'fragments' ? drawFragmentStatic(inst) : (drawStatic(inst), true);
          }
        }
      } else {
        for (var j = 0; j < instances.length; j++) instances[j].drawn = false;
        recomputeStates();
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();