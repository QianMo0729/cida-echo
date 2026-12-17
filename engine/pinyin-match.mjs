import { mandarinReadings, mandarinSyllables } from './pinyin-data.mjs';

const syllables = new Set(mandarinSyllables);
const longest = Math.max(...mandarinSyllables.map(word => word.length));
const tones = ['\u0304', '\u0301', '\u030c', '\u0300'];
const han = /^\p{Script=Han}$/u;
const separator = /^[\s\p{Punctuation}]$/u;
// Filling in one of these can reverse the message or assign a participant,
// number, direction, or time that the writer never supplied.
const protectedMeaning = new Set([...('不没無无勿别別莫甭未非否' +
  '我你您他她它咱俺您们們谁誰爸妈媽爹娘哥姐弟妹父母叔姨爷爺奶' +
  '零〇一二两兩三四五六七八九十百千万萬亿億半几幾' +
  '把被给給由替向从從往借还還' +
  '昨今明前后後早晚已经經年月日时時分秒周週')]);

function latinLetter(character) {
  const parts = character.toLowerCase().normalize('NFD');
  if (!/^[a-z][\u0300-\u036f]*$/u.test(parts)) return null;
  const mark = [...parts].find(part => tones.includes(part));
  const umlaut = parts[0] === 'u' && parts.includes('\u0308');
  return { letter: umlaut ? 'v' : parts[0], tone: mark ? tones.indexOf(mark) + 1 : 0 };
}

function inputUnits(raw) {
  const value = [...raw.normalize('NFKC').normalize('NFC').trim()];
  const letters = [], literal = [], toneAt = [];
  const breaks = new Set([0]);
  let afterLatin = false;
  let romanCount = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    const latin = latinLetter(ch);
    if (latin) {
      if (latin.letter === 'u' && value[i + 1] === ':') { latin.letter = 'v'; i++; }
      letters.push(latin.letter);
      toneAt.push(latin.tone);
      literal.push(ch);
      afterLatin = true;
      romanCount++;
    } else if (afterLatin && /^[0-5]$/u.test(ch) && !/^[0-9]$/u.test(value[i + 1] || '')) {
      const iTone = letters.length - 1;
      const tone = Number(ch) || 5;
      if (toneAt[iTone] && toneAt[iTone] !== tone) return null;
      toneAt[iTone] = tone;
      breaks.add(letters.length);
      afterLatin = false;
    } else if (separator.test(ch)) {
      breaks.add(letters.length);
      afterLatin = false;
    } else if (han.test(ch) || /^[0-9]$/u.test(ch)) {
      breaks.add(letters.length);
      letters.push(han.test(ch) ? "\0" : ch);
      literal.push(ch);
      toneAt.push(0);
      breaks.add(letters.length);
      afterLatin = false;
    } else {
      return null;
    }
  }
  breaks.add(letters.length);
  const remaining = new Uint16Array(letters.length + 1);
  for (let i = letters.length - 1; i >= 0; i--) {
    if (/^[a-z]$/u.test(letters[i])) remaining[i] = 1 + (breaks.has(i + 1) ? 0 : remaining[i + 1]);
  }
  return { value: letters.join(''), literal, toneAt, remaining, breaks, romanCount };
}

export function canSegmentPinyin(raw) {
  if (typeof raw !== 'string' || raw.length > 480) return false;
  const input = inputUnits(raw);
  if (!input?.romanCount || input.romanCount !== input.value.length) return false;
  const reached = new Set([0]);
  for (const position of reached) {
    const max = Math.min(input.remaining[position], longest);
    for (let length = 1; length <= max; length++) {
      if (syllables.has(input.value.slice(position, position + length))) reached.add(position + length);
    }
  }
  return reached.has(input.value.length);
}

function oneKeyError(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.slice(i + 1) === b.slice(i + 1)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

function tonesFit(input, start, length, tone) {
  for (let i = start; i < start + length; i++) {
    if (input.toneAt[i] && input.toneAt[i] !== tone) return false;
  }
  return true;
}

function matchesSyllable(input, start, length, spelling) {
  const end = start + length;
  const typed = input.value.slice(start, end);
  // Standard orthography writes u after j/q/x/y when the sound is ü.
  return typed === spelling || /^[jqxy]v/u.test(typed) && typed.replace('v', 'u') === spelling;
}

function outputUnits(text) {
  const units = [];
  let writtenLatin = 0;
  for (const [token] of text.normalize('NFKC').matchAll(/[a-zA-Z]+|[0-9]+|./gsu)) {
    if (han.test(token)) {
      units.push({ char: token, readings: mandarinReadings(token) });
    } else if (/^[a-zA-Z0-9]+$/u.test(token)) {
      units.push({ char: token });
      if (/^[a-zA-Z]/u.test(token)) writtenLatin += token.length;
    } else if ([...token].some(ch => !separator.test(ch))) {
      return null;
    }
  }
  return { units, writtenLatin };
}

// Find an alignment against every supported modern reading of each Han character.
// The three sets carry positions reachable with zero errors, one keyboard error,
// or one omitted syllable. Literal Han characters and Latin names must align
// in place; inserted negation, new quantities and role changes are rejected.
export function classifyPinyin(raw, text) {
  if (typeof raw !== 'string' || typeof text !== 'string' || raw.length > 480 || text.length > 480) return null;
  const input = inputUnits(raw);
  const output = outputUnits(text);
  if (!input?.romanCount || !output || output.writtenLatin >= input.romanCount) return null;
  const { units } = output;
  let states = [new Set([0]), new Set(), new Set()];
  for (let index = 0; index < units.length; index++) {
    const unit = units[index];
    const next = [new Set(), new Set(), new Set()];
    for (let kind = 0; kind < states.length; kind++) {
      for (const start of states[kind]) {
        const available = input.remaining[start];
        const literalLength = unit.readings ? 1 : unit.char.length;
        if (input.literal.slice(start, start + literalLength).join('') === unit.char) {
          if (unit.readings || input.breaks.has(start) && input.breaks.has(start + literalLength)) {
            next[kind].add(start + literalLength);
          }
        }
        if (!unit.readings?.length) continue;
        const nearRoman = available > 0 || start > 0 && input.remaining[start - 1] > 0;
        const allowChange = kind === 0 && !protectedMeaning.has(unit.char);
        if (allowChange && nearRoman && units.length >= 3) next[2].add(start);
        for (const reading of unit.readings) {
          const spelling = reading.slice(0, -1);
          const tone = Number(reading.at(-1));
          if (available >= spelling.length && matchesSyllable(input, start, spelling.length, spelling)
            && tonesFit(input, start, spelling.length, tone)) next[kind].add(start + spelling.length);
          if (!allowChange || !available) continue;
          const min = Math.max(1, spelling.length - 1);
          const max = Math.min(available, spelling.length + 1);
          for (let length = min; length <= max; length++) {
            const typed = input.value.slice(start, start + length);
            // A sole incorrect initial is too weak a basis for rewriting a word.
            if (input.romanCount === length && units.length === 1 && length < 3) continue;
            if (oneKeyError(typed, spelling) && tonesFit(input, start, length, tone)) next[1].add(start + length);
          }
          const finalPrefix = index === units.length - 1 && index > 0 && start > 0 &&
            input.breaks.has(start) && start + available === input.value.length &&
            available <= 3 && available < spelling.length;
          if (finalPrefix && spelling.startsWith(input.value.slice(start)) && tonesFit(input, start, available, tone)) {
            next[1].add(input.value.length);
          }
        }
      }
    }
    states = next;
    if (states.every(s => !s.size)) return null;
  }
  const end = input.value.length;
  if (states[0].has(end)) return 'exact';
  if (states[2].has(end)) return 'missing';
  return states[1].has(end) ? 'typo' : null;
}
