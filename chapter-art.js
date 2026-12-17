/* chapter-art.js — screens 04–07: layered transparent art, glow, copy card */
(() => {
  'use strict';

  const BASE = 'assets/chapters/';
  const R = (n) => (typeof n === 'string' ? BASE + n + '.png' : n);

  // every rect: [left, top, width, height] in design px
  const RING = R('shared-orbit-ring');
  const DOT = null;

  const DESIGN = [
    {
      id: 'context',
      word: 'SOCIAL', wordX: 616, wordY: -40, wordS: 220, wordO: '.34',
      word2: 'CARE', word2X: 616, word2Y: 120, word2S: 200, word2O: '.28',
      indexNo: '01', indexX: 585, indexY: 565, indexS: 190, indexO: '.24',
      d1440: {
        copy: [754, 346], word: [770, -46, 220, '.34'], word2: [770, 158, 200, '.28'],
        items: [
          { src: R('audience-walkers'), r: [117, 55, 660, 720], layer: 'fig' },
          { src: RING, r: [575, 237, 146, 146], layer: 'fig' },
          { src: R('audience-sewing-machine'), r: [600, 262, 96, 96], layer: 'fig' },
          { src: RING, r: [478, 574, 111, 111], layer: 'fig' },
          { src: R('audience-telegraph'), r: [421, 565, 225, 130], layer: 'fig' }
        ]
      },
      d1117: {
        copy: [616, 306], word: [616, -26, 168, '.3'], word2: [616, 140, 150, '.26'],
        items: [
          { src: R('audience-walkers'), r: [71, 68, 660, 720], layer: 'fig' },
          { src: RING, r: [466, 298, 109, 109], layer: 'fig' },
          { src: R('audience-sewing-machine'), r: [484, 317, 72, 72], layer: 'fig' },
          { src: RING, r: [403, 556, 95, 95], layer: 'fig' },
          { src: R('audience-telegraph'), r: [370, 554, 161, 98], layer: 'fig' }
        ]
      },
      m390: {
        copy: [24, 510], word: [24, 434, 96], word2: [24, 530, 88],
        items: [
          { src: R('audience-walkers'), r: [-1, 226, 342, 255], layer: 'fig' },
          { src: R('audience-sewing-machine'), r: [236, 306, 60, 60], layer: 'fig' },
          { src: RING, r: [221, 291, 90, 90], layer: 'fig' },
          { src: R('audience-telegraph'), r: [152, 521, 134, 72], layer: 'fig' },
          { src: RING, r: [180, 517, 79, 79], layer: 'fig' }
        ]
      },
      glow: {
        desk: 'radial-gradient(ellipse 84% 74% at 68% 6%, rgba(152,158,0,.42) 0%, rgba(112,116,0,.27) 27%, rgba(64,66,0,.12) 53%, rgba(24,26,0,.045) 74%, rgba(0,0,0,0) 92%), linear-gradient(180deg, rgba(30,32,0,.12) 0%, rgba(0,0,0,0) 62%)',
        mobile: 'radial-gradient(ellipse 46% 13% at 50% 30%, rgba(150,156,0,.4) 0%, rgba(80,84,0,.15) 60%, rgba(0,0,0,0) 100%), radial-gradient(ellipse 120% 30% at 50% 8%, rgba(70,72,0,.16) 0%, rgba(0,0,0,0) 70%)'
      }
    },
    {
      id: 'challenges',
      word: 'PAIN', wordX: 590, wordY: -104, wordS: 250, wordO: '.3',
      word2: 'POINTS', word2X: 592, word2Y: 120, word2S: 208, word2O: '.26',
      indexNo: '02', indexX: 590, indexY: 540, indexS: 190, indexO: '.22',
      d1440: {
        copy: [754, 346], word: [752, 281, 146, '.34'], word2: [752, 435, 146, '.3'],
        disc: { r: [296, 872, 432, 432], grow: 0.7 },
        items: [
          { src: R('challenges-motorcars'), r: [142, 65, 660, 720], layer: 'fig' },
          { src: R('challenges-biplane'), r: [580, 235, 241, 113], layer: 'fig' },
          { src: RING, r: [664, 393, 94, 94], layer: 'fig' },
          { src: R('challenges-lightbulb'), r: [682, 392, 59, 82], layer: 'fig' },
          { src: R('challenges-scientist-bust'), r: [242, 285, 108, 108], layer: 'fig' },
          { src: RING, r: [569, 589, 82, 82], layer: 'fig' },
          { src: R('challenges-telephone'), r: [574, 565, 72, 154], layer: 'fig' }
        ]
      },
      d1117: {
        copy: [616, 320], word: [600, 263, 146, '.34'], word2: [600, 403, 148, '.3'],
        disc: { r: [237, 752, 312, 312], grow: 0.7 },
        items: [
          { src: R('challenges-motorcars'), r: [71, 68, 660, 720], layer: 'fig' },
          { src: R('challenges-biplane'), r: [478, 248, 188, 85], layer: 'fig' },
          { src: RING, r: [540, 426, 63, 63], layer: 'fig' },
          { src: R('challenges-lightbulb'), r: [546, 436, 50, 72], layer: 'fig' },
          { src: R('challenges-scientist-bust'), r: [241, 268, 81, 76], layer: 'fig' },
          { src: RING, r: [463, 560, 62, 95], layer: 'fig' },
          { src: R('challenges-telephone'), r: [467, 550, 54, 115], layer: 'fig' }
        ]
      },
      m390: {
        copy: [24, 510], word: [24, 488, 86], word2: [24, 584, 88],
        items: [
          { src: R('challenges-motorcars'), r: [-16, 189, 400, 462], layer: 'fig' },
          { src: R('challenges-biplane'), r: [200, 326, 156, 85], layer: 'fig' },
          { src: R('challenges-scientist-bust'), r: [47, 336, 67, 67], layer: 'fig' },
          { src: RING, r: [285, 311, 52, 52], layer: 'fig' },
          { src: R('challenges-lightbulb'), r: [286, 315, 50, 60], layer: 'fig' },
          { src: RING, r: [223, 372, 62, 79], layer: 'fig' },
          { src: R('challenges-telephone'), r: [232, 364, 44, 96], layer: 'fig' }
        ]
      },
      glow: {
        desk: 'radial-gradient(ellipse 70% 80% at 38% 34%, rgba(158,164,0,.33) 0%, rgba(110,114,0,.2) 36%, rgba(58,60,0,.08) 64%, rgba(0,0,0,0) 88%), radial-gradient(ellipse 90% 16% at 50% 100%, rgba(28,30,0,.2) 0%, rgba(0,0,0,0) 100%), linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.4) 100%)',
        mobile: 'radial-gradient(ellipse 62% 40% at 44% 38%, rgba(158,164,0,.3) 0%, rgba(90,94,0,.12) 55%, rgba(0,0,0,0) 90%), linear-gradient(180deg, rgba(0,0,0,0) 10%, rgba(0,0,0,.3) 30%, rgba(0,0,0,.55) 100%)'
      }
    },
    {
      id: 'decision',
      word: 'DECISION', wordX: 604, wordY: -66, wordS: 190, wordO: '.32',
      word2: 'MODEL', word2X: 604, word2Y: 152, word2S: 196, word2O: '.26',
      indexNo: '03', indexX: 592, indexY: 548, indexS: 190, indexO: '.22',
      d1440: {
        copy: [754, 332], word: [762, 267, 150, '.34'], word2: [762, 417, 150, '.3'],
        dot: { r: [561, 568, 22, 22] },
        orb: { x: 504, d: 394 },
        items: [
          { src: R('decoding-computer-scene'), r: [162, 55, 660, 720], layer: 'fig' },
          { src: DOT, r: [424, 518, 22, 22], layer: 'deco', cls: 'ch-dot', mobile: true },
          { src: R('decoding-cloud-bubble'), r: [242, 375, 64, 64], layer: 'fig' },
          { src: R('decoding-wifi-bubble'), r: [615, 265, 96, 96], layer: 'fig' },
          { src: R('decoding-handset'), r: [626, 439, 40, 162], layer: 'fig' }
        ]
      },
      d1117: {
        copy: [616, 268], word: [616, 203, 140, '.34'], word2: [616, 351, 140, '.3'],
        dot: { r: [440, 565, 17, 17] },
        orb: { x: 390, d: 296 },
        items: [
          { src: R('decoding-computer-scene'), r: [71, 68, 660, 720], layer: 'fig' },
          { src: DOT, r: [351, 526, 17, 17], layer: 'deco', cls: 'ch-dot', mobile: true },
          { src: R('decoding-cloud-bubble'), r: [221, 368, 55, 55], layer: 'fig' },
          { src: R('decoding-wifi-bubble'), r: [406, 308, 90, 90], layer: 'fig' },
          { src: R('decoding-handset'), r: [511, 478, 30, 121], layer: 'fig' }
        ]
      },
      m390: {
        copy: [24, 498], word: [24, 434, 86], word2: [24, 530, 86],
        dot: { r: [200, 317, 14, 14] },
        items: [
          { src: R('decoding-computer-scene'), r: [4, 189, 342, 373], layer: 'fig' },
          { src: DOT, r: [132, 426, 14, 14], layer: 'deco', cls: 'ch-dot' },
          { src: R('decoding-handset'), r: [276, 236, 25, 121], layer: 'fig' },
          { src: R('decoding-cloud-bubble'), r: [44, 384, 55, 55], layer: 'fig' },
          { src: R('decoding-wifi-bubble'), r: [236, 304, 90, 90], layer: 'fig' },
          { src: R('decoding-mobile-orbit'), r: [5, 389, 371, 94], layer: 'deco' }
        ]
      },
      glow: {
        desk: 'radial-gradient(ellipse 74% 86% at 40% 30%, rgba(152,158,0,.36) 0%, rgba(104,108,0,.22) 34%, rgba(54,56,0,.09) 62%, rgba(0,0,0,0) 88%)',
        mobile: 'radial-gradient(ellipse 74% 30% at 46% 36%, rgba(150,156,0,.34) 0%, rgba(80,84,0,.12) 58%, rgba(0,0,0,0) 92%)'
      }
    },
    {
      id: 'device',
      word: 'ON-DEVICE', wordX: 604, wordY: -76, wordS: 150, wordO: '.32',
      word2: 'AI', word2X: 604, word2Y: 238, word2S: 180, word2O: '.26',
      indexNo: '04', indexX: 600, indexY: 540, indexS: 190, indexO: '.2',
      d1440: {
        copy: [754, 303], word: [756, 238, 112, '.34'], word2: [756, 388, 140, '.3'],
        halo: { r: [537, 682, 12, 12] },
        items: [
          { src: R('device-house'), r: [162, 285, 460, 185], layer: 'fig' },
          { src: RING, r: [391, 168, 145, 145], layer: 'fig' },
          { src: R('device-moon'), r: [407, 198, 99, 99], layer: 'fig' },
          { src: R('device-drone'), r: [581, 175, 215, 134], layer: 'fig' },
          { src: R('device-dna-bubble'), r: [202, 425, 101, 101], layer: 'fig' },
          { src: R('device-vr-bubble'), r: [598, 537, 118, 118], layer: 'fig' }
        ]
      },
      d1117: {
        copy: [616, 253], word: [616, 188, 106, '.34'], word2: [616, 332, 130, '.3'],
        halo: { r: [437, 512, 10, 10] },
        items: [
          { src: R('device-house'), r: [71, 298, 447, 179], layer: 'fig' },
          { src: RING, r: [349, 278, 109, 109], layer: 'fig' },
          { src: R('device-moon'), r: [366, 306, 70, 70], layer: 'fig' },
          { src: R('device-drone'), r: [503, 198, 163, 102], layer: 'fig' },
          { src: R('device-dna-bubble'), r: [241, 398, 77, 77], layer: 'fig' },
          { src: R('device-vr-bubble'), r: [516, 458, 90, 90], layer: 'fig' }
        ]
      },
      m390: {
        copy: [24, 498], word: [24, 423, 48], word2: [24, 519, 90],
        halo: { r: [128, 608, 8, 8] },
        items: [
          { src: R('device-house'), r: [22, 189, 342, 137], layer: 'fig' },
          { src: RING, r: [139, 244, 90, 90], layer: 'fig' },
          { src: R('device-moon'), r: [149, 264, 60, 60], layer: 'fig' },
          { src: R('device-drone'), r: [251, 269, 135, 85], layer: 'fig' },
          { src: R('device-dna-bubble'), r: [44, 419, 53, 53], layer: 'fig' },
          { src: R('device-vr-bubble'), r: [236, 469, 90, 90], layer: 'fig' }
        ]
      },
      glow: {
        desk: 'radial-gradient(ellipse 46% 42% at 20% 94%, rgba(196,196,192,.2) 0%, rgba(128,128,124,.1) 45%, rgba(0,0,0,0) 78%), radial-gradient(ellipse 52% 40% at 30% 58%, rgba(64,64,62,.18) 0%, rgba(0,0,0,0) 80%)',
        mobile: 'radial-gradient(ellipse 96% 24% at 22% 84%, rgba(200,200,196,.22) 0%, rgba(120,120,116,.1) 48%, rgba(0,0,0,0) 82%), radial-gradient(ellipse 110% 26% at 66% 100%, rgba(120,120,116,.14) 0%, rgba(0,0,0,0) 85%)'
      }
    }
  ];

  const COPY = {
    context: {
      title: ['面向人群'],
      rows: [
        '服务「能表达但表达不清」的人群：',
        '约 70–100 万孤独症谱系障碍儿童、约 2300 万 ADHD 儿童青少年；',
        '以及超 5000 万痴呆与轻度认知障碍老年群体。',
        '填补无口语沟通板与通用大模型之间的空白。'
      ]
    },
    challenges: {
      title: ['为什么需要辞达'],
      rows: [
        '碎片化表达常伴随信息遗漏、顺序混乱与偏离主题；',
        '通用大模型容易擅自补充未经确认的事实、改变原意；',
        '云端推理延迟高，且未成年人与患者隐私难以保障。',
        '我们需要真正尊重表达自主权的端侧辅助工具。'
      ]
    },
    decision: {
      title: ['端侧「生成—决策」原理'],
      rows: [
        '支持零散词语、拼音、照片与语音等碎片化输入；',
        '轻量生成模块提出多假设候选，决策模块一次前向完成意图排序；',
        '以「候选选择」代替追问，实时刷新并逐步逼近真实意图；',
        '最终表达须经本人确认后发出，绝不擅自添加事实。'
      ]
    },
    device: {
      title: ['离线低延迟', '· 隐私零泄露'],
      rows: [
        '0.6B 小参数模型本地部署，数百毫秒内实时刷新候选；',
        '完全离线运行，不依赖云端算力，数据永不离开个人设备；',
        '硬件门槛低，适用于特教学校、康复机构、家庭与基层乡镇；',
        '以系统级文本输入组件形式跨应用调用，随时辅助沟通。'
      ]
    }
  };

  const root = document.documentElement;
  const canFloat = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stageOf = {};

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  /* ---------------- copy card ---------------- */

  function buildCopy(section, id) {
    const box = section.querySelector('.chap-copy');
    if (!box) return null;
    const data = COPY[id];
    let h2 = box.querySelector('h2');
    let p = box.querySelector('p');
    if (!h2) { h2 = document.createElement('h2'); box.prepend(h2); }
    if (!p) { p = document.createElement('p'); box.append(p); }
    h2.textContent = '';
    const head = document.createElement('span');
    head.className = 'ch-copy-heading';
    data.title.forEach((t) => {
      const s = document.createElement('span');
      s.className = 'hl';
      s.textContent = t;
      head.append(s);
    });
    h2.append(head);
    p.textContent = '';
    const body = document.createElement('span');
    body.className = 'ch-copy-body';
    data.rows.forEach((t) => {
      const s = document.createElement('span');
      s.className = 'ch-row';
      s.textContent = t;
      body.append(s);
    });
    p.append(body);
    box.classList.add('ch-copy');
    return box;
  }

  /* ---------------- stage ---------------- */

  function el(tag, cls) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  const VARIANTS = ['d1440', 'd1117', 'm390'];
  // any slot without a real, non-empty image path is a geometric dot
  const isDot = (src) => !(typeof src === 'string' && src.trim() !== '');

  function buildStage(section, cfg) {
    const stage = el('div', 'ch-stage');
    stage.setAttribute('aria-hidden', 'true');
    stage.dataset.chapter = section.id;

    const glow = el('div', 'ch-glow');

    const deco = el('div', 'ch-deco');
    const fig = el('div', 'ch-fig');
    const box = el('div', 'ch-shot');

    // one created node per stable slot: material name + its n-th appearance in that variant
    const shots = {};
    VARIANTS.forEach((v) => {
      const variant = cfg[v];
      const items = variant && Array.isArray(variant.items) ? variant.items : [];
      const seen = {};
      shots[v] = items.map((it, i) => {
        seen[it.src] = (seen[it.src] || 0) + 1;
        const key = it.src + '#' + (seen[it.src] - 1);
        const node = el('div', it.cls || 'ch-img');
        if (isDot(it.src)) {
          node.classList.remove('ch-img');
          node.classList.add('ch-dot');
        } else {
          node.classList.add('ch-img');
          const img = el('img', 'ch-img');
          img.alt = '';
          img.decoding = 'async';
          img.draggable = false;
          img.src = it.src;
          node.append(img);
        }
        if (canFloat && (it.layer === 'fig' || it.layer === 'deco')) node.classList.add(['ch-float-a', 'ch-float-b', 'ch-float-c'][i % 3]);
        node.style.display = 'none';
        (it.layer === 'deco' ? deco : fig).append(node);
        return { node, it, key };
      });
    });

    const extras = [];
    const mk = (cls, fill, text, variant) => {
      const n = el('div', cls);
      if (text) n.textContent = text;
      (fill.layer === 'deco' ? deco : fig).append(n);
      extras.push({ node: n, spec: Object.assign({ variant }, fill) });
      return n;
    };

    box.append(deco, fig);

    const word = el('div', 'ch-word');
    word.textContent = cfg.word;
    const word2 = cfg.word2 ? el('div', 'ch-word ch-word-2') : null;
    if (word2) word2.textContent = cfg.word2;
    const index = el('div', 'ch-index');
    index.textContent = cfg.indexNo;

    // the yellow disc straddling the top edge (challenges behind the figure,
    // decision above the computer); glow stays underneath at the bottom
    const orb = el('div', 'ch-orb');
    stage.append(glow, orb, box, index, word);
    if (word2) stage.append(word2);
    section.prepend(stage);

    VARIANTS.forEach((v) => {
      const d = cfg[v] || {};
      if (d.disc) mk('ch-disc', Object.assign({ layer: 'deco' }, d.disc), '', v);
      if (d.halo) mk('ch-dot-halo', Object.assign({ layer: 'deco' }, d.halo), '', v);
      if (d.dot && d.dot.disc) mk('ch-halo-disc', Object.assign({ layer: 'deco' }, d.dot), '', v);
    });
    // each breakpoint's geometric shapes are the designed colour, not theme acid
    deco.querySelectorAll('.ch-dot, .ch-dot-halo').forEach((n) => { n.style.background = '#e7ec00'; });
    deco.querySelectorAll('.ch-disc').forEach((n) => { n.style.background = '#e7ec00'; });
    deco.querySelectorAll('.ch-halo-disc').forEach((n) => { n.style.background = '#fdfef2'; });

    return { stage, glow, orb, box, shots, extras, word, word2, index };
  }

  function setRect(node, r, k, ox, oy) {
    node.style.left = (ox + r[0] * k) + 'px';
    node.style.top = (oy + r[1] * k) + 'px';
    node.style.width = (r[2] * k) + 'px';
    node.style.height = (r[3] * k) + 'px';
  }

  /* ---------------- layout ---------------- */

  function variantOf(cfg, key, mobile, short) {
    if (mobile) return cfg.m390;
    if (short) return cfg.d1117;
    return key === 'd1440' ? cfg.d1440 : cfg.d1117;
  }

  function layout() {
    if (!root.classList.contains('ch-ready')) return;
    const vw = innerWidth;
    const vh = innerHeight;

    DESIGN.forEach((cfg) => {
      const st = stageOf[cfg.id];
      if (!st) return;
      const section = st.stage.closest('.screen');
      const box = section.querySelector('.chap-copy');
      const mobile = vw <= 760;
      const short = mobile ? false : vh < 560 && vw > vh;
      const descKey = mobile ? 'm390' : (short || vw < 1280) ? 'd1117' : 'd1440';
      const design = variantOf(cfg, descKey, mobile, short);

      // 1:1 on the design canvases (390×844 / 1117×936 / 1440×900):
      // the art origin is the viewport origin on every breakpoint
      const refW = { d1440: 1440, d1117: 1117, m390: 390 }[descKey];
      // very short viewports shrink the illustration track (never the copy)
      const tiny = !mobile && vh < 640;
      const sc = Math.min(vw / refW, short ? 0.9 : 1) * (tiny ? 0.82 : 1);
      const ox = 0;

      st.glow.style.backgroundImage = mobile ? cfg.glow.mobile : cfg.glow.desk;

      // copy anchors: phone x24 / 342 wide, desktop at the designed left/head
      let copyX;
      if (mobile) {
        copyX = 24;
        box.style.left = copyX + 'px';
        box.style.width = Math.max(0, vw - copyX * 2) + 'px';
      } else if (short) {
        copyX = Math.max(vw * 0.52, ox + 700 * sc);
        box.style.left = copyX + 'px';
        box.style.width = Math.min(275, Math.max(240, vw - copyX - 24)) + 'px';
      } else {
        copyX = design.copy[0] * sc;
        box.style.left = copyX + 'px';
        box.style.width = (descKey === 'd1440' && vw >= 1400 ? 444 : 275) + 'px';
      }

      const h2 = box.querySelector('h2');
      if (h2) {
        const titleFs = mobile ? 28 * (vw < 360 ? 0.86 : 1) : (short ? 22 : sc * 38);
        h2.style.fontSize = titleFs + 'px';
        h2.style.lineHeight = (mobile ? 35 * (vw < 360 ? 0.9 : 1) : titleFs * (short ? 1.26 : 1.263)) + 'px';
      }
      const rowFs = mobile ? 14 * (vw < 360 ? 0.92 : 1) : (short ? 12 : Math.min(1, sc) * 16);
      const rowLh = mobile ? 24 * (vw < 360 ? 0.92 : 1) : (short ? 19 : Math.min(1, sc) * 29);
      box.querySelectorAll('.ch-row').forEach((row) => {
        row.style.display = 'block';
        row.style.fontSize = rowFs + 'px';
        row.style.minHeight = rowLh + 'px';
        row.style.lineHeight = rowLh + 'px';
      });

      // vertical anchor: designed head top, clamped inside the screen
      box.style.transform = 'none';
      const ch = box.offsetHeight;
      let top;
      if (tiny) {
        // short desktop: copy always ends 68px above the bottom edge
        top = Math.max(68, Math.min(vh - ch - 68, vh * 0.12));
      } else {
        top = short
          ? Math.max(44, Math.min((vh - ch) / 2, vh - ch - 24))
          : Math.max(56, Math.min(design.copy[1] * sc, vh - ch - 24));
      }
      if (mobile) {
        const safe = 68 + 52 + 16; // bottom clearance + current/denominator block
        const ideal = design.copy[1] * Math.min(1, vh / 844);
        top = Math.min(ideal, vh - ch - (vh < 700 ? safe : 24));
        top = Math.max(top, 24);
        if (top + ch > vh - 68) top = vh - ch - 68;
      }
      box.style.top = top + 'px';

      // lettering: large hollow words behind the body copy; the phone tracks
      // the live copy head so it follows short heights too
      if (mobile) {
        st.word.style.left = (copyX + 10) + 'px';
        st.word.style.top = (top - 75) + 'px';
        st.word.style.fontSize = '86px';
        st.word.style.opacity = design.word && design.word[3] ? design.word[3] : '.34';
        if (st.word2) {
          st.word2.style.left = (copyX + 10) + 'px';
          st.word2.style.top = (top - 75 + 92) + 'px';
          st.word2.style.fontSize = '84px';
          st.word2.style.opacity = design.word2 && design.word2[3] ? design.word2[3] : '.3';
        }
      } else {
        // keep the full "word word + number" below the brand bar
        const lift = short ? 10 : 56;
        st.word.style.left = (ox + (design.word ? design.word[0] : cfg.wordX) * sc) + 'px';
        st.word.style.top = Math.max(design.word ? design.word[1] : cfg.wordY, lift) + 'px';
        st.word.style.fontSize = Math.max(24, (design.word ? design.word[2] : cfg.wordS) * sc) + 'px';
        st.word.style.opacity = design.word && design.word[3] ? design.word[3] : cfg.wordO;
        if (st.word2) {
          const w2 = design.word2;
          st.word2.style.left = (ox + (w2 ? w2[0] : cfg.word2X) * sc) + 'px';
          st.word2.style.top = Math.max(w2 ? w2[1] : cfg.word2Y, lift + 60) + 'px';
          st.word2.style.fontSize = Math.max(24, (w2 ? w2[2] : cfg.word2S) * sc) + 'px';
          st.word2.style.opacity = w2 && w2[3] ? w2[3] : cfg.word2O;
        }
      }
      st.index.style.left = (ox + cfg.indexX * sc) + 'px';
      st.index.style.top = (cfg.indexY * sc) + 'px';
      st.index.style.fontSize = (cfg.indexS * sc) + 'px';
      st.index.style.opacity = cfg.indexO;

      // art: only this breakpoint's track, same stable slot for every repeat
      VARIANTS.forEach((v) => {
        st.shots[v].forEach((shot) => { shot.node.style.display = 'none'; });
      });
      (st.shots[descKey] || []).forEach((shot) => {
        shot.node.style.display = 'block';
        shot.node.style.transform = '';
        shot.node.style.transformOrigin = '';
        setRect(shot.node, shot.it.r, sc, ox, 0);
      });

      // extras: only the ones declared for this breakpoint (white disc, yellow halo…)
      const slot = design || {};
      st.extras.forEach(({ node }) => { node.style.display = 'none'; });
      const show = slot ? 'block' : 'none';

      const extOf = (cls) => st.extras.find((e) => e.spec.variant === descKey && e.node.classList.contains(cls));
      const disc = extOf('ch-disc');
      if (disc && slot.disc) {
        disc.node.style.display = show;
        setRect(disc.node, slot.disc.r, sc, ox, 0);
        disc.node.style.transformOrigin = '50% 0%';
      }
      const haloDot = extOf('ch-dot-halo');
      if (haloDot && slot.halo) {
        haloDot.node.style.display = show;
        setRect(haloDot.node, slot.halo.r, sc, ox, 0);
      }
      const haloDisc = extOf('ch-halo-disc');
      if (haloDisc && slot.dot && slot.dot.disc) {
        haloDisc.node.style.display = show;
        const r = slot.dot.r;
        const d = r[2] * sc * (1 + slot.dot.disc * 1.6);
        const cx = ox + (r[0] + r[2] / 2) * sc;
        const cy = (r[1] + r[3] / 2) * sc;
        haloDisc.node.style.left = (cx - d / 2) + 'px';
        haloDisc.node.style.top = (cy - d / 2) + 'px';
        haloDisc.node.style.width = d + 'px';
        haloDisc.node.style.height = d + 'px';
      }

      if (slot.orb) {
        st.orb.style.display = 'block';
        st.orb.style.left = (slot.orb.x * sc - slot.orb.d * sc / 2) + 'px';
        st.orb.style.top = (-slot.orb.d * sc / 2) + 'px';
        st.orb.style.width = (slot.orb.d * sc) + 'px';
        st.orb.style.height = (slot.orb.d * sc) + 'px';
      } else {
        st.orb.style.display = 'none';
      }
    });
  }

  /* ---------------- init ---------------- */

  const screens = DESIGN.map((cfg) => {
    const section = document.getElementById(cfg.id);
    if (!section) return null;
    section.querySelectorAll('.ch-stage').forEach((a) => a.remove());
    section.querySelectorAll('.art').forEach((a) => a.remove());
    section.querySelectorAll('.chap-copy .wm').forEach((w) => w.remove());
    section.classList.add('ch-screen');
    const copy = buildCopy(section, cfg.id);
    const built = buildStage(section, cfg);
    stageOf[cfg.id] = built;
    return { section, copy };
  }).filter(Boolean);

  if (!screens.length) return;

  root.classList.add('ch-ready');
  layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  requestAnimationFrame(layout);

  let raf = 0;
  const reflow = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(layout);
  };
  addEventListener('resize', reflow);
  addEventListener('orientationchange', () => {
    reflow();
    setTimeout(layout, 240);
  });

  // light/dark chapter inversion + active card anchoring
  const deck = document.getElementById('deck');
  if (deck && 'MutationObserver' in window) {
    let last = -1;
    new MutationObserver(() => {
      const active = screens.findIndex((s) => s.section.classList.contains('is-active'));
      if (active === last) return;
      last = active;
      reflow();
    }).observe(deck, { attributes: true, attributeFilter: ['class'], subtree: true });
  }
})();