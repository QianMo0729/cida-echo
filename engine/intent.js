// The instant path runs in the browser. It uses only the words the writer supplies.
export const pinyinWords = {
  wo: '我', ni: '你', ta: 'TA', women: '我们', jintian: '今天', mingtian: '明天', zuotian: '昨天',
  zaoshang: '早上', wanshang: '晚上', xianzai: '现在', zuoye: '作业', zenme: '怎么', shenme: '什么',
  shihou: '时候', jiao: '交', xie: '写', mei: '没', meiyou: '没有', bu: '不', bushi: '不是',
  buxiang: '不想', buyao: '不要', xiang: '想', yao: '要', qu: '去', chuqu: '出去',
  jiaoshi: '教室', tai: '太', chao: '吵', anjing: '安静', xiuxi: '休息', deng: '等',
  yixia: '一下', yihuir: '一会儿', buhui: '不会', zhaobudao: '找不到', shengqi: '生气',
  bangmang: '帮忙', keyi: '可以', ma: '吗', zai: '在', nali: '哪里', tushuguan: '图书馆',
  shu: '书', pengyou: '朋友', yue: '月', shan: '山', xing: '星', diandeng: '点灯',
  zuofa: '左阀', zhuanhuan: '转环', shui: '水', fang: '放', baiyu: '白羽', chifan: '吃饭',
  shuihu: '水壶', fuxi: '复习', laoshi: '老师', ting: '听', qingchu: '清楚', xiexie: '谢谢',
  fangxue: '放学', gongjiao: '公交', menkou: '门口', zhao: '找', mingbai: '明白',
  jingzi: '镜子', zuosan: '左三', zuobian: '左边', zuoqi: '左起', disan: '第三', lanse: '蓝色', lan: '蓝',
  dengdeng: '等等', xiwu: '西屋', shengyin: '声音', hen: '很', dale: '大了'
};
const pinyinKeys = Object.keys(pinyinWords).sort((a, b) => b.length - a.length);
const romanPhrases = Object.entries(pinyinWords)
  .filter(([roman]) => roman.length > 3)
  .sort(([a], [b]) => b.length - a.length);
export function decodePinyin(raw) {
  const normalized = raw.normalize('NFC').replace(/[a-zA-ZüÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'’\s]+/gu, span => {
    const original = span.trim().split(/[\s'’]+/).filter(Boolean);
    const chunks = original.map(chunk => chunk.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
    if (!chunks.length) return span;
    const decoded = [];
    for (let i = 0; i < chunks.length;) {
      let found;
      // A spaced compound such as "ming tian" should remain one Chinese word.
      for (let n = Math.min(4, chunks.length - i); n > 0; n--) {
        const combined = chunks.slice(i, i + n).join('');
        if (Object.hasOwn(pinyinWords, combined)) { found = { word: pinyinWords[combined], count: n }; break; }
      }
      if (found) { decoded.push(found.word); i += found.count; continue; }
      const token = chunks[i++];
      const compact = romanPhrases.some(([w]) => w.length < token.length && token.startsWith(w));
      const memo = new Map();
      function segment(pos) {
        if (pos === token.length) return [];
        if (memo.has(pos)) return memo.get(pos);
        for (const word of pinyinKeys) {
          if (!token.startsWith(word, pos)) continue;
          const rest = segment(pos + word.length);
          if (rest) { const list = [pinyinWords[word], ...rest]; memo.set(pos, list); return list; }
        }
        memo.set(pos, null); return null;
      }
      decoded.push(compact ? (segment(0)?.join('') || original[i - 1]) : original[i - 1]);
    }
    const joined = decoded.join(' ');
    if (!/[\p{Script=Han}]/u.test(joined)) return span;
    return (span.startsWith(' ') ? ' ' : '') + joined + (span.endsWith(' ') ? ' ' : '');
  });
  return normalized.trim();
}
const end = (s, mark = '。') => /[。！？!?…]$/u.test(s) ? s : s + mark;
const keyOf = s => s.replace(/[\s，。、！？,.?!；;：:“”「」]/gu, '');
const pair = (label, text) => ({ label, text });
const compactFragments = s => s.trim().replace(/(?<=[\p{Script=Han}0-9])\s+(?=[\p{Script=Han}0-9])/gu, '');
function isQuestion(source) {
  const s = compactFragments(source);
  if (/[?？]|(?:吗|对不对|是不是)[。！!]*$/u.test(s)) return true;
  if (/(?:不知道|没想好|不清楚|不明白|没说|忘了|想起来|记得)(?:.{0,6})(?:哪|怎么|谁|多少|为什么|什么)/u.test(s)) return false;
  return /(?:哪儿|哪里|哪个|哪一|怎么|谁|多少|为什么|什么|几[点时个面次天]|能不能|要不要|是不是|可不可以)|么[。！!]*$/u.test(s);
}
function questionSuggestions(decoded) {
  const line = compactFragments(decoded).replace(/[。！？?!]+$/u,'');
  return [pair('直接询问',line + '？'),pair('请对方回应','想问问你，' + line + '？')];
}

// A direction and number can identify one item by position or several items by count.
export function positionSuggestions(decoded, asking) {
  let key = keyOf(decoded.normalize('NFKC')).replace(/吗$/u,'');
  if (/(?:不|没|别|勿|可能|也许|大概|似乎)/u.test(key)) return null;
  const objectMatch = key.match(/镜子|镜面|镜|窗户|按钮|格子|灯/u);
  const object = objectMatch ? (objectMatch[0] === '镜' ? '镜子' : objectMatch[0]) : '';
  if (objectMatch) key = key.replace(objectMatch[0],'');
  const colorMatch = key.match(/(?:是)?((?:深|浅|淡)?[蓝红绿黄白黑紫])(?:色)?(?:的)?/u);
  if (colorMatch) key = key.replace(colorMatch[0],'');
  const where = key.match(/^(?:从)?(左|右)(?:手边|边|侧)?(起|数起|数)?(第)?(十|[一二两三四五六七八九]|10|[1-9])(面|扇|盏|个)?(都|全)?$/u);
  if (!where) return null;
  const [,side,start,ordinal,digits,classifier,all] = where;
  const chinese = '零一二三四五六七八九十';
  const n = Number(digits) || (digits === '两' ? 2 : chinese.indexOf(digits));
  const written = chinese[n];
  const unit = classifier || ({镜子:'面',镜面:'面',窗户:'扇',灯:'盏'}[object]) || '个';
  const hue = colorMatch ? colorMatch[1] + '色' : '';
  const one = '从' + side + '边数，' + '第' + written + unit + object;
  const many = side + '边的' + (n === 2 ? '两' : written) + unit + object;
  const byPosition = hue ? one + '是' + hue + '的' : '我指的是' + one.replace('，','的');
  const byCount = hue ? many + (n > 1 ? '都' : '') + '是' + hue + '的' : '我指的是' + many;
  const statement = t => t + (asking ? '吗？' : '。');
  const agreed = t => '我想确认一下，' + t + '，对吗？';
  if (ordinal || start || n === 1) return [pair('按位置',statement(byPosition)),pair('核对位置',agreed(byPosition))];
  if (all || classifier) return [pair('按数量',statement(byCount)),pair('核对数量',agreed(byCount))];
  return [pair('按位置',statement(byPosition)),pair('按数量',statement(byCount))];
}
const partsOf = s => s.split(/[\s，,。；;、\n]+/u).filter(Boolean);
function gameSuggestions(decoded) {
  const words = partsOf(decoded);
  const line = words.join('，');
  const known = {
    '低灯': '低处的灯', '左阀': '左侧的阀门', '点低灯': '点亮低处的灯', '开左阀': '打开左侧的阀门',
    '转银环': '转动银环', '放白羽': '放下白羽', '勿碰水': '不要碰水', '点灯': '点亮灯',
    '等稳': '等它稳定', '转环': '转动环', '月': '月', '山': '山', '星': '星'
  };
  if (/^(一起出去|一起离开)$/u.test(keyOf(line))) return [pair('提议', '我们一起出去吧。'), pair('询问', '我们可以一起出去了吗？')];
  if (words.every(t => known[t])) {
    const expanded = words.map(t => known[t]);
    if (words.every(t => ['月','山','星'].includes(t)) && words.length > 1) {
      return [pair('说明顺序', '顺序是' + expanded.join('、') + '。'), pair('确认顺序', '是按' + expanded.join('、') + '的顺序吗？')];
    }
    const action = /^(点|开|转|放|勿|等)/u;
    if (words.some(t => action.test(t))) {
      const msg = expanded.map((w, i) => i > 0 && !/^(不要|等)/u.test(w) ? '再' + w : w).join('，');
      return [pair('提示动作', end(msg)), pair('核对动作', end('是' + msg + '吗', '？'))];
    }
    return [pair('指出物件', '我想说的是' + expanded.join('和') + '。'), pair('询问物件', '你那里有' + expanded.join('和') + '吗？')];
  }
  return [pair('说出线索', end(line)), pair('向同伴核对', '我想确认一下，' + line.replace(/[。？！?！]+$/u, '') + '，对吗？')];
}
// The game also works without a model. It uses its own vocabulary of discovered objects.
export function suggestGameFragments(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  const decoded=decodePinyin(raw.trim().slice(0,480));
  const asking=isQuestion(decoded);
  return positionSuggestions(decoded,asking) || (asking ? questionSuggestions(decoded) : gameSuggestions(decoded));
}
