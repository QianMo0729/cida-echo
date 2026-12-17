import { pinyinWords } from './intent.js';
import { canSegmentPinyin, classifyPinyin } from './pinyin-match.mjs';

// Word boundaries and everyday collocations help the planner compare plausible
// homophones. Single characters alone cannot distinguish shui (水 / 睡).
const common = new Map(Object.entries(pinyinWords).map(([sound, word]) => [sound, [word]]));
const words = `
wo 我
xiang 想 向 像
shui 水 睡 谁
he 喝 和 河
wang 忘 往 网
yaoshi 钥匙 要是 药师
jiaoshi 教室 教师
jiao 交 教 叫 脚
shi 是 事 室 时
dai 待 带 戴
zai 在 再
ta 他 她 它
mai 买 卖
heshui 喝水 河水
shuijiao 睡觉 水饺
zaijia 在家
huijia 回家
xiayu 下雨
shijian 时间 事件
caochang 操场
shubao 书包
shitou 石头
tou 头
zhuang 撞
fan 饭
ge 歌
men 门
xie 写 鞋
wa 袜
ka 咖
kafei 咖啡
cha 茶
yao 要 药
che 车
piao 票
hua 花 画
cai 菜
bei 杯
bi 笔
meijiao 没交
meidai 没带
meilai 没来
buqu 不去
budai 不带 不待
budong 不懂
shangke 上课
xiake 下课
shangxue 上学
zuozuoye 做作业
jiaozuoye 交作业
wangji 忘记
diushi 丢失
shuibei 水杯
kouke 口渴
kunle 困了
shuile 睡了
buxiang 不想
xiangyao 想要
woxiang 我想
woyao 我要
womei 我没
wobu 我不
nixiang 你想
taixiang 太想
liangshui 凉水
reshui 热水
shuohua 说话
zuoche 坐车
gongjiaoche 公交车
chifan 吃饭
kanshu 看书
kaimen 开门
guanmen 关门
tingge 听歌
chuanxie 穿鞋
daimao 戴帽
chuanwa 穿袜
touyun 头晕
gangcai 刚才
jintian 今天
mingtian 明天
zuotian 昨天
jiating 家庭
`.trim();
for (const line of words.split('\n')) {
  const [sound, ...entries] = line.split(' ');
  common.set(sound, entries);
}

function roman(value) {
  return value.toLowerCase().replace(/u:|ü/gu, 'v').normalize('NFD')
    .replace(/[\u0300-\u036f1-5]/gu, '');
}

// Generate nearby lexicon keys via deletion, substitution and transposition.
// Only check the short words present in the hints lexicon.
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) return near(b, a);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  if (i === a.length) return false;
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

export function knownSpellingGuess(word) {
  return [...common.keys()].some(sound => sound.length >= 4 && near(roman(word), sound));
}

// A word-for-word reconstruction is a backup when a model translates a fixed
// Chinese span into pinyin or inserts a new word into a direct transcription.
// Only use it when the whole input is covered by known words.
export function dictionaryDraft(raw) {
  const groups = raw.trim().normalize('NFC').match(/[a-zü\u00c0-\u024f\u1e00-\u1eff:0-5]+(?:[\s'’-]+[a-zü\u00c0-\u024f\u1e00-\u1eff:0-5]+)*|\p{Script=Han}+|[\p{P}]/giu) || [];
  const output = [];
  for (const group of groups) {
    if (/^[\p{Script=Han}\p{P}]/u.test(group)) { output.push(group); continue; }
    const parts = group.toLowerCase().replace(/([0-5])/gu, '$1 ').trim().split(/[\s'’-]+/u);
    const path = new Array(parts.length + 1);
    path[parts.length] = { cost: 0, words: [] };
    for (let i = parts.length - 1; i >= 0; i--) {
      let letters = '';
      for (let j = i; j < Math.min(parts.length, i + 3); j++) {
        letters += roman(parts[j]);
        if (!path[j+1]) continue;
        let options = common.get(letters), edit = 0;
        if (!options && !canSegmentPinyin(parts.slice(i, j+1).join(' '))) {
          const match = [...common.keys()].find(sound => near(letters, sound)
            || j === parts.length - 1 && parts[j].length <= 3 && sound.startsWith(letters) && sound.length - letters.length <= 2);
          options = common.get(match);
          edit = 1;
        }
        if (!options) continue;
        const spelling = parts.slice(i, j+1).join(' ');
        const word = options.find(item => classifyPinyin(spelling, item));
        if (!word) continue;
        const cost = path[j+1].cost + edit * 10 + 1;
        if (!path[i] || cost < path[i].cost) path[i] = { cost, words: [word, ...path[j+1].words] };
      }
    }
    if (!path[0]) return null;
    output.push(...path[0].words);
  }
  return output.join(output.length >= 4 ? ' ' : '');
}

const activities = { 水:'喝水', 茶:'喝茶', 咖啡:'喝咖啡', 饭:'吃饭', 书:'看书', 歌:'听歌', 鞋:'穿鞋', 车:'坐车' };
const destinations = new Set(['教室', '学校', '图书馆', '操场', '超市', '公园', '食堂']);
export function desireReading(draft) {
  const match = draft?.replace(/[\s\p{P}]/gu, '').match(/^([我你他她]?(?:想要|想|要))(.+)$/u);
  if (!match) return null;
  if (destinations.has(match[2])) return match[1] + '去' + match[2];
  return Object.hasOwn(activities, match[2]) ? match[1] + activities[match[2]] : null;
}

export function tradeReading(direct) {
  const match = direct.replace(/[\s\p{P}]/gu, '').match(/^([买卖])(书|笔|票|车|菜|花|水|药|鞋|衣服|书包|电脑|手机|水果)$/u);
  return match ? (match[1] === '买' ? '卖' : '买') + match[2] : null;
}

export function readingHints(raw) {
  const out = [];
  const add = (letters, entries) => {
    if (!entries.length || out.some(row => row[0] === letters) || out.length >= 24) return;
    out.push([letters, entries.slice(0, 5)]);
  };
  for (const span of roman(raw).match(/[a-zv]+(?:[ '\t’-]+[a-zv]+)*/gu) || []) {
    const parts = span.split(/[ '\t’-]+/u);
    for (let i = 0; i < parts.length && out.length < 24; i++) {
      let letters = '';
      for (let j = i; j < Math.min(i + 3, parts.length); j++) {
        letters += parts[j];
        if (letters.length > 15) break;
        const entries = common.get(letters);
        if (entries) { add(parts.slice(i,j+1).join(' '), entries); continue; }
        if (letters.length < 3) continue;
        const possible = [];
        for (const [sound, options] of common) {
          const clipped = j === parts.length - 1 && parts[j].length <= 3
            && sound.startsWith(letters) && sound.length - letters.length <= 2;
          if (near(letters, sound) || clipped) possible.push(...options.map(t => t + ' (' + sound + ')'));
        }
        add(parts.slice(i,j+1).join(' '), possible);
      }
    }
    // Concatenated pinyin has no explicit word boundaries.
    if (parts.length === 1 && parts[0].length > 6) {
      for (const [sound, entries] of common) {
        if (sound.length >= 3 && parts[0].includes(sound)) add(sound, entries);
      }
    }
  }
  return out;
}
