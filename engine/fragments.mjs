// A demonstrative followed by a noun (or used as an object, as in “我要那个”)
// stays intact. Only mark a hesitation between an ellipsis and a separate verb.
export function withoutHesitation(raw) {
  return raw.replace(/(?:…+|\.{3,})\s*(?:那个|这个)(?=[\s，,、]+(?:喝|吃|穿|要|想|去|找|说|问|帮|拿|用|等|看)(?:[\s，,、。！？!?]|$))/gu, ' ');
}

// Accept only the title of the exact example actually selected on the page.
const presets = new Map([
  ['water', ['水…那个 喝 妈妈 凉', '口渴想喝凉水']],
  ['bag', ['书包 忘 教室 明天 作业', '忘带书包']],
  ['noise', ['头 晕 刚才 吵 不想待', '声音太吵头晕']]
]);

export function selectedScenario(raw, preset) {
  const example = presets.get(preset);
  return example && raw === example[0] ? example[1] : undefined;
}
