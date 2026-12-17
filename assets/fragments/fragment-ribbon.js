/* fragment-ribbon.js — 辞达第三屏「丝带波」纯几何单帧渲染
 * 自包含、无 DOM、无定时器、无网络。仅暴露浏览器全局 CidaFragmentRibbon.draw(canvas, options)。
 * draw(canvas, { cssWidth, cssHeight, dpr, time, pointer?, contour? })，只描画已有 canvas，不创建或改尺寸。
 *
 * 每个姿势的六根纯数字测量脊线是两条波带各自的首行、中间行、末行：
 *   rows 0/1/2 = 回声带（较淡），rows 3/4/5 = 主带。
 * 每一条丝线 = 一个固定「材料深度」d：在某一水平位置上对三根脊线（首/中/末）做规范化的
 * 视觉加权插值，权重为 (2d−1)(d−1)、4d(1−d)、d(2d−1)，三者之和恒为 1，
 * 故 d=0/0.5/1 精确命中首/中/末测量值；绝不把整个带宽在同一 x 处纵向连接起来。
 * 沿宽度方向对每根脊线做 Catmull-Rom 平滑插值，不在采样点接出硬折角。
 * 轮廓只由测量脊线驱动：不做带宽伸缩、整体倾斜、逐行抖动等与几何无关的附加形变。
 * 高精轮廓按数据对象身份缓存，仅首次或真正换稿时构建一次骨架，逐帧绘制不再复制规格。
 * 时间只在姿势之间做连续插值（末帧回绕首帧，周期闭合，首尾无突跳）；不做照片淡化。
 * 背景透明；每帧整张清干净。
 */
(function (global) {
  'use strict';

  /* ---------------- 内置后备稿：6 个姿势 × 6 行 × 17 个横坐标，间隔 5.4 秒 ----------------
   * 偏移为设计振幅的千分之一，屏幕向下为正。 */
  var FALLBACK_POSES = [
    [
      [244, 207, 122, 8, -112, -223, -320, -388, -374, -202, 144, 563, 879, 929, 675, 248, -144],
      [93, 50, 8, -22, -50, -94, -161, -231, -252, -156, 61, 321, 510, 538, 392, 153, -62],
      [-18, 0, 47, 101, 120, 72, -38, -176, -283, -296, -193, -5, 211, 382, 441, 376, 233],
      [-95, -46, -1, 29, 47, 76, 149, 268, 351, 271, -45, -488, -851, -929, -661, -211, 165],
      [129, 189, 170, 75, -43, -114, -88, 35, 170, 200, 74, -131, -303, -346, -236, -64, 47],
      [301, 268, 112, -113, -304, -371, -279, -54, 217, 414, 466, 373, 162, -100, -306, -404, -407]
    ],
    [
      [189, 182, 118, -5, -150, -260, -298, -255, -129, 84, 356, 599, 692, 566, 265, -66, -286],
      [64, 14, -48, -115, -171, -194, -164, -77, 61, 240, 407, 477, 391, 164, -109, -301, -349],
      [-83, -105, -93, -67, -45, -27, 2, 53, 122, 187, 206, 140, 3, -149, -244, -243, -163],
      [-217, -356, -387, -273, -55, 179, 361, 473, 488, 351, 13, -431, -793, -894, -705, -375, -84],
      [-32, -105, -140, -108, -20, 82, 162, 210, 208, 116, -66, -255, -349, -297, -148, -23, 13],
      [195, 79, -67, -179, -214, -175, -94, 7, 112, 193, 241, 263, 252, 190, 67, -107, -270]
    ],
    [
      [47, 8, -53, -109, -125, -88, -21, 28, 46, 70, 132, 204, 213, 126, -10, -113, -138],
      [-86, -162, -211, -204, -129, -3, 132, 223, 251, 223, 156, 40, -121, -278, -352, -304, -169],
      [-227, -268, -239, -139, 12, 174, 304, 355, 298, 139, -88, -330, -512, -560, -446, -221, 16],
      [-296, -247, -102, 76, 209, 263, 279, 324, 373, 293, -27, -487, -842, -902, -679, -335, -26],
      [-99, 6, 134, 220, 217, 138, 52, 32, 70, 61, -66, -248, -349, -303, -169, -47, 23],
      [120, 171, 181, 122, 1, -134, -214, -171, -6, 188, 308, 322, 256, 137, -18, -172, -259]
    ],
    [
      [-29, 30, 88, 125, 134, 111, 45, -68, -199, -280, -250, -106, 97, 261, 306, 242, 147],
      [-180, -129, -30, 90, 191, 236, 202, 85, -77, -230, -323, -336, -264, -131, 14, 135, 222],
      [-294, -183, 4, 209, 359, 402, 326, 146, -102, -361, -567, -656, -565, -297, 52, 353, 520],
      [-78, -79, -79, -64, -21, 58, 175, 312, 385, 286, -39, -475, -829, -914, -663, -225, 146],
      [145, 158, 97, -10, -103, -127, -57, 81, 204, 208, 66, -136, -294, -330, -225, -61, 39],
      [322, 244, 47, -191, -361, -383, -251, -12, 242, 408, 442, 359, 174, -69, -278, -393, -420]
    ],
    [
      [227, 350, 372, 279, 105, -92, -277, -436, -539, -509, -284, 104, 511, 765, 782, 605, 338],
      [111, 184, 200, 155, 66, -41, -148, -252, -328, -322, -199, 12, 231, 373, 409, 358, 253],
      [-39, 54, 137, 184, 180, 124, 27, -102, -242, -352, -388, -326, -171, 38, 242, 380, 404],
      [-272, -396, -387, -231, 8, 231, 383, 470, 483, 355, 24, -418, -771, -861, -687, -394, -128],
      [-101, -149, -131, -44, 69, 157, 194, 197, 171, 75, -105, -287, -359, -281, -131, -24, 2],
      [131, 53, -31, -88, -105, -97, -77, -36, 36, 117, 182, 233, 262, 241, 131, -53, -229]
    ],
    [
      [301, 236, 102, -61, -205, -301, -356, -377, -329, -137, 219, 635, 918, 912, 624, 208, -158],
      [158, 69, -40, -131, -181, -195, -195, -190, -153, -28, 192, 427, 556, 504, 301, 52, -148],
      [27, -15, -41, -40, -25, -19, -40, -90, -142, -145, -71, 60, 192, 268, 263, 188, 76],
      [-241, -156, -14, 124, 201, 214, 219, 276, 341, 272, -44, -511, -880, -940, -682, -286, 53],
      [-29, 93, 199, 229, 168, 57, -20, -1, 81, 106, -9, -205, -345, -333, -198, -50, 42],
      [174, 225, 202, 92, -71, -215, -260, -159, 62, 284, 395, 361, 219, 36, -134, -257, -302]
    ]
  ];
  var FALLBACK_STEP = 5.4;

  /* ---------------- 常量 ---------------- */
  var TAU = Math.PI * 2;
  var MAIN_ROWS = [3, 4, 5];
  var ECHO_ROWS = [0, 1, 2];
  var INK = [17, 17, 17];        // 常规图线 ≈#111，靠不透明度变轻
  var ACCENT = [29, 111, 103];   // 有色线 ≈#1d6f67
  var GRAIN = [122, 136, 132];   // 青灰细尘
  var DOT = [126, 132, 128];     // 极淡点阵

  /* ---------------- 小工具 ---------------- */
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function smoother(f) { return f * f * f * (f * (f * 6 - 15) + 10); }

  function rgba(c, a) {
    var aa = a <= 0 ? 0 : a >= 1 ? 1 : Math.round(a * 1000) / 1000;
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + aa + ')';
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function makeRand(seed) {
    var s = seed || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* 均匀三次 Catmull-Rom：段内一阶连续，采样点处不会出现硬折角 */
  function catmull(y0, y1, y2, y3, t) {
    var t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2 * y1) + (-y0 + y2) * t
      + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2
      + (-y0 + 3 * y1 - 3 * y2 + y3) * t3);
  }

  /* ---------------- 轮廓数据规范化 ---------------- */
  /* 单个姿势：6 行纯数字；若某行恰好是 17 个点则原样保留，任意点数均可 */
  function normalizePose(p) {
    if (!p || p.length < 6) return null;
    var rows = [];
    for (var i = 0; i < 6; i++) {
      var row = p[i];
      if (!row || row.length < 2) return null;
      var out = [];
      for (var k = 0; k < row.length; k++) {
        var v = +row[k];
        if (!isFinite(v)) return null;
        out.push(v);
      }
      rows.push(out);
    }
    return rows;
  }

  /* 仅当高精数据对象（或步长）真正换掉时，才整体规范化一次并挂回对象上；
   * 同一对象反复调用 draw 直接命中缓存，不做分配。 */
  var CONTOUR_CACHE = typeof WeakMap === 'function' ? new WeakMap() : null;

  function normalizeContour(poses, step) {
    var list = [], n = 0;
    for (var i = 0; i < poses.length; i++) {
      var np = normalizePose(poses[i]);
      if (!np) continue;
      if (!n) n = np[0].length;
      if (np[0].length !== n) continue;       // 统一长度，缺失姿态跳过
      list.push(np);
    }
    return list.length >= 2 ? { poses: list, step: step, n: n } : null;
  }

  /* contour 接受 { poses, timeStepSeconds }，也容错直接传姿势数组 */
  function readContour(contour, defaultStep) {
    if (!contour) return null;
    var poses, step = defaultStep;
    if (Array.isArray(contour)) {
      poses = contour;
    } else if (Array.isArray(contour.poses)) {
      poses = contour.poses;
      if (typeof contour.timeStepSeconds === 'number' && contour.timeStepSeconds > 0) step = contour.timeStepSeconds;
    } else {
      return null;
    }
    if (!poses || poses.length < 2) return null;

    var cached = CONTOUR_CACHE ? CONTOUR_CACHE.get(poses) : poses.__cidaCz;
    if (cached && cached.step === step) return cached;
    var cz = normalizeContour(poses, step);
    if (cz) {
      if (CONTOUR_CACHE) CONTOUR_CACHE.set(poses, cz);
      /* 无 WeakMap 时退化为不可枚举标记，仅在对象可写时挂载 */
      else { try { Object.defineProperty(poses, '__cidaCz', { value: cz, configurable: true }); } catch (e) {} }
    }
    return cz;
  }

  var FALLBACK = { poses: [], step: FALLBACK_STEP, n: 17 };
  for (var fi = 0; fi < FALLBACK_POSES.length; fi++) FALLBACK.poses.push(normalizePose(FALLBACK_POSES[fi]));

  /* ---------------- 脊线平滑采样 ----------------
   * 对每行在原始采样点之间用 Catmull-Rom 加密到 MU 段，
   * 从而沿宽度方向平滑插值，不会在采样点接出硬折角。 */
  var MU = 10;

  function densifyRow(row) {
    var last = row.length - 1;
    var out = new Float32Array(last * MU + 1);
    var o = 0;
    for (var i = 0; i < last; i++) {
      var p0 = row[i > 0 ? i - 1 : 0];
      var p1 = row[i];
      var p2 = row[i + 1];
      var p3 = row[i + 2 <= last ? i + 2 : last];
      for (var s = 0; s < MU; s++) out[o++] = catmull(p0, p1, p2, p3, s / MU);
    }
    out[o] = row[last];
    return out;
  }

  function densifyPose(pose) {
    var d = [];
    for (var i = 0; i < 6; i++) d.push(densifyRow(pose[i]));
    return d;
  }

  /* 在加密行上按归一化 x∈[0,1] 取值（已加密，线性即平滑） */
  function sampleDense(d, x) {
    var last = d.length - 1;
    if (x <= 0) return d[0];
    if (x >= 1) return d[last];
    var f = x * last;
    var i = f | 0, t = f - i;
    return d[i] + (d[i + 1] - d[i]) * t;
  }

  function buildSkeleton(cz) {
    var keys = [];
    for (var i = 0; i < cz.poses.length; i++) keys.push(densifyPose(cz.poses[i]));
    return { keys: keys, N: keys.length, step: cz.step, src: null };
  }

  /* ---------------- 时间 → 当前时刻 6 根平滑脊线 ----------------
   * 相邻姿势之间做平滑阶跃插值；末帧回绕首帧，周期首尾闭合，无突跳。 */
  function rowsAtTime(sk, t) {
    var N = sk.N, step = sk.step, period = N * step;
    var tt = t % period;
    if (tt < 0) tt += period;
    var u = tt / step;
    var i0 = Math.floor(u);
    if (i0 >= N) i0 = N - 1;
    var i1 = (i0 + 1) % N;
    var f = smoother(u - i0);
    var A = sk.keys[i0], B = sk.keys[i1];
    var rows = new Array(6);
    for (var r = 0; r < 6; r++) {
      var a = A[r], b = B[r], len = a.length;
      var out = new Float32Array(len);
      for (var k = 0; k < len; k++) out[k] = a[k] + (b[k] - a[k]) * f;
      rows[r] = out;
    }
    return rows;
  }

  /* 视觉加权插值：首线 (2d−1)(d−1)、中线 4d(1−d)、末线 d(2d−1)，权重和恒为 1。
   * d=0 → 首值 a；d=0.5 → 中值 b；d=1 → 末值 c，三点精确命中。 */
  function quadDepth(a, b, c, d) {
    var w0 = (2 * d - 1) * (d - 1);
    var w1 = 4 * d * (1 - d);
    var w2 = d * (2 * d - 1);
    var w = w0 + w1 + w2;                       // 恒为 1；此处再归一，防浮点累积误差
    return (a * w0 + b * w1 + c * w2) / w;
  }

  /* ---------------- 静态装饰（随尺寸缓存） ---------------- */
  function makeLine(depth, rd, accent) {
    return {
      depth: depth,
      accent: accent,
      lw: 0.72 + rd() * 0.68,
      gapCenter: 0.40 + rd() * 0.09,
      gapHalf: accent ? 0.0022 + rd() * 0.0022 : 0.003 + rd() * 0.005
    };
  }

  function buildStatic(W, H, narrow) {
    var rd = makeRand(hash('fq:' + Math.round(W) + 'x' + Math.round(H)));
    var mainN = narrow ? 38 : 44;
    var echoN = narrow ? 22 : 25;
    var grains = narrow ? 60 : 88;
    var spacing = narrow ? 25 : 33;
    var i;

    /* 每条主线：深度、是否有色线、线宽、缺口位置与宽度 */
    var mainLines = [];
    for (i = 0; i < mainN; i++) {
      mainLines.push(makeLine(mainN > 1 ? i / (mainN - 1) : 0, rd, i % 9 === 4));
    }
    var echoLines = [];
    for (i = 0; i < echoN; i++) {
      echoLines.push(makeLine(echoN > 1 ? i / (echoN - 1) : 0, rd, false));
    }

    var gxs = new Float32Array(grains), gys = new Float32Array(grains), gas = new Float32Array(grains);
    for (i = 0; i < grains; i++) {
      gxs[i] = rd() * W;
      gys[i] = (0.22 + rd() * 0.42) * H;       // 主要分布于 22%–64% 高度
      gas[i] = 0.05 + rd() * 0.08;
    }

    var dots = [];
    var row = 0;
    while (row * spacing <= H) {
      var off = ((row & 1) ? spacing * 0.5 : 0) + rd() * spacing * 0.26;
      for (var x = off; x <= W; x += spacing) {
        dots.push(x, row * spacing + (rd() - 0.5) * spacing * 0.16);
      }
      row++;
    }

    return { mainLines: mainLines, echoLines: echoLines, gxs: gxs, gys: gys, gas: gas, dots: dots };
  }

  /* 每条丝线以低不透明度叠加，于白底合成为多道细线。中间深度更浅（笔画中心留白），
   * 两侧更深，与原画「两端深、中部稍浅」一致。主带整体比回声带更重。 */
  function lineAlpha(main, d, accent) {
    var edge = Math.abs(d - 0.5) * 2;           // 0 中 → 1 两端
    if (main) {
      if (accent) return 0.07 + edge * 0.10;    // 有色线
      return 0.085 + edge * 0.075;              // 主灰
    }
    return 0.022 + edge * 0.045;                // 回声带
  }

  /* ---------------- 画布状态缓存 ---------------- */
  var cache = { canvas: null, key: '', state: null };
  var scratch = { xs: new Float32Array(128), ys: new Float32Array(128) };

  function stateFor(canvas, W, H, dpr) {
    var narrow = W <= 620;
    var key = Math.round(W) + 'x' + Math.round(H) + '@' + Math.round(dpr * 100) + (narrow ? 'n' : 'd');
    if (cache.canvas === canvas && cache.key === key) return cache.state;
    var st = {
      W: W, H: H, dpr: dpr, narrow: narrow,
      base: H * (narrow ? 0.62 : 0.55),
      amp: Math.max(1, narrow ? Math.min(H * 0.42, W * 0.78) : Math.min(H * 0.52, W * 0.56)),
      st: buildStatic(W, H, narrow),
      SAMPLES: narrow ? 72 : 96
    };
    cache.canvas = canvas;
    cache.key = key;
    cache.state = st;
    return st;
  }

  /* ---------------- 主绘制 ---------------- */
  function draw(canvas, options) {
    if (!canvas || typeof canvas.getContext !== 'function') return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var o = options || {};

    var dpr = o.dpr > 0 ? o.dpr : (canvas.width / (o.cssWidth > 0 ? o.cssWidth : canvas.width)) || (global.devicePixelRatio || 1);
    var W = o.cssWidth > 0 ? o.cssWidth : (canvas.width / dpr) || 1;
    var H = o.cssHeight > 0 ? o.cssHeight : (canvas.height / dpr) || 1;
    var time = isFinite(o.time) ? +o.time : 0;

    /* 骨架：外部高精轮廓优先（33 × 16 × 1.8 秒），否则内置后备稿（17 × 6 × 5.4 秒）。
       骨架缓存按规范化轮廓对象本身判定：轮廓不变则永不重建，仅在真正换稿时重建一次。 */
    var ext = readContour(o.contour, 1.8);
    var cz = ext || FALLBACK;
    var sk = canvas.__cidaSk;
    if (!sk || sk.src !== cz) {
      sk = canvas.__cidaSk = buildSkeleton(cz);
      sk.src = cz;
    }

    var st = stateFor(canvas, W, H, dpr);
    var rows = rowsAtTime(sk, time);

    /* 整张透明画布：清干净（不铺底色，不改画布尺寸） */
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var ptr = o.pointer;
    var strength = ptr && isFinite(ptr.strength) ? clamp(ptr.strength, 0, 1) : 0;
    var gx = ptr && isFinite(ptr.x) ? clamp(ptr.x, 0, 1) * W : W * 0.5;
    var gy = ptr && isFinite(ptr.y) ? clamp(ptr.y, 0, 1) * H : H * 0.5;
    var glowR = Math.max(90, Math.min(W, H) * 0.22);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var S = st.st;

    /* 1) 极淡点阵（尺寸 1） */
    ctx.fillStyle = rgba(DOT, 0.10);
    var dots = S.dots;
    for (var di = 0; di < dots.length; di += 2) {
      var dxp = dots[di], dyp = dots[di + 1];
      if (dxp < 0 || dxp > W || dyp < 0 || dyp > H) continue;
      ctx.fillRect(dxp - 0.5, dyp - 0.5, 1, 1);
    }

    /* 2) 青灰细尘：极淡、缓慢漂移 */
    for (var gi = 0; gi < S.gas.length; gi++) {
      var gxp = S.gxs[gi] + Math.sin(time * 0.21 + gi * 1.7) * 0.006 * W;
      var gyp = S.gys[gi] + Math.cos(time * 0.17 + gi * 2.3) * 0.004 * H;
      if (gxp < 0 || gxp > W || gyp < 0 || gyp > H) continue;
      ctx.fillStyle = rgba(GRAIN, S.gas[gi]);
      ctx.fillRect(gxp, gyp, 1, 1);
    }

    var env = {
      base: st.base, amp: st.amp, W: W,
      glowX: gx, glowY: gy, glowR2: glowR * glowR, strength: strength
    };

    /* 3) 先浅层回声带（rows 0–2），再主带（rows 3–5） */
    drawBand(ctx, st, rows, false, env);
    drawBand(ctx, st, rows, true, env);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawBand(ctx, st, rows, main, env) {
    var lines = main ? st.st.mainLines : st.st.echoLines;
    var R = main ? MAIN_ROWS : ECHO_ROWS;
    var W = env.W, base = env.base;
    var scale = env.amp * 0.001;
    var SS = st.SAMPLES;
    var xs = scratch.xs, ys = scratch.ys;
    var r0 = rows[R[0]], r1 = rows[R[1]], r2 = rows[R[2]];

    for (var j = 0; j < lines.length; j++) {
      var L = lines[j];
      var d = L.depth;
      var x0 = -0.03, x1 = 1.03;              // 左右略出画，避免两端空刀

      /* 固定材料深度：每个采样点只得到一个 y，轮廓完全由测量脊线决定 */
      for (var i = 0; i < SS; i++) {
        var x = x0 + (x1 - x0) * (i / (SS - 1));
        var xc = x < 0 ? 0 : x > 1 ? 1 : x;
        var a = sampleDense(r0, xc);
        var b = sampleDense(r1, xc);
        var c = sampleDense(r2, xc);
        var off = quadDepth(a, b, c, d) * scale;
        var X = x * W;
        var Y = base + off;

        /* 指针局部抬升；无指针（strength=0）时不产生任何作用 */
        if (env.strength > 0.001) {
          var ddx = X - env.glowX, ddy = Y - env.glowY;
          var dd = ddx * ddx + ddy * ddy;
          if (dd < env.glowR2) {
            var g = 1 - dd / env.glowR2;
            g *= g;
            Y -= g * env.strength * (main ? 24 : 13);
            X += g * ddx * 0.05;
          }
        }
        xs[i] = X;
        ys[i] = Y;
      }

      /* 墨量与线宽：常规线 ≈#111，有色线 ≈#1d6f67，靠不透明度变轻 */
      ctx.lineWidth = L.lw;
      ctx.strokeStyle = rgba(L.accent ? ACCENT : INK, lineAlpha(main, d, L.accent));

      /* 小缺口：总宽 40%–49% 内，各行位置与宽度略异 */
      var gapA = (L.gapCenter - L.gapHalf) * W;
      var gapB = (L.gapCenter + L.gapHalf) * W;
      strokeWithGap(ctx, xs, ys, SS, gapA, gapB);
    }
  }

  /* 沿样本折线描画；跨过缺口时在该处留一个可见空隙 */
  function strokeWithGap(ctx, xs, ys, n, gapA, gapB) {
    var i;
    if (!(gapB > gapA) || xs[n - 1] < gapA || xs[0] > gapB) {
      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      for (i = 1; i < n; i++) ctx.lineTo(xs[i], ys[i]);
      ctx.stroke();
      return;
    }

    /* 第一段：起点 → 缺口左沿 */
    ctx.beginPath();
    ctx.moveTo(xs[0], ys[0]);
    var k = 1;
    for (; k < n && xs[k] < gapA; k++) ctx.lineTo(xs[k], ys[k]);
    if (k < n) {
      var xA = xs[k - 1], yA = ys[k - 1], xB = xs[k], yB = ys[k];
      var tA = (gapA - xA) / ((xB - xA) || 1);
      ctx.lineTo(gapA, yA + (yB - yA) * tA);
    }
    ctx.stroke();

    /* 第二段：缺口右沿 → 终点 */
    var r = k;
    while (r < n && xs[r] < gapB) r++;
    if (r >= n) return;
    ctx.beginPath();
    var xC = xs[r - 1], yC = ys[r - 1], xD = xs[r], yD = ys[r];
    var tB = (gapB - xC) / ((xD - xC) || 1);
    ctx.moveTo(gapB, yC + (yD - yC) * tB);
    for (var s = r; s < n; s++) ctx.lineTo(xs[s], ys[s]);
    ctx.stroke();
  }

  global.CidaFragmentRibbon = { draw: draw };
})(typeof window !== 'undefined' ? window : this);