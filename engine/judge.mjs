import { ollamaChatUrl } from './model-json.mjs';

// Local closed-set judgment. The original input method scores continuations.
// Here one model predicts a single option token from the writer's own words.
export const judgeModel = () => process.env.CIDA_JUDGE_MODEL || 'qwen3.5:9b';
const conversationalGrounding = '按日常中文理解省略的主语和自然的动宾、修饰关系。称呼听者与听者已经执行动作不同。物品的温度或其他属性不等于某动作造成了它的变化。迟疑词可省略。把未发生的需求说成既成事实，或违背已选场景明确的意愿，应判为不受支持；向听者表达需要和请听者帮忙可以是两种意图。';

const ranking = '你是为表达困难者选择最可能原意的语言判断器。任务是恢复这组无序的关键词，先在心里组成一句日常最自然的话，再选近义项。对于碰撞，如果一方是静物、另一方是人体，且没有物体飞来/掉落/被投掷等线索，从通常生活经验上身体移动撞到静物更常见，优先该方向；若明说物体运动或被动标记，则严格按原话。例如“桌角 我 腿 碰”里通常是我的腿碰到桌角。借还、询问、否定同样按各自线索判断。结合明确的语法、词序、动作的施受和一般经验（什么通常移动，什么静止）。词序只是碎片歧义的一条线索。不要把受伤、动机、后续行动等无根据的推测当成原话的事实。保留明确的否定、数量、顺序和疑问。只答最有可能的那个数字代号。';
const grounding = '这是候选意图的可支持性二选一。给定表达是不是原话允许的一种解读？不要求它最常见。碎片词序仅是弱线索，未说明谁移动时，接触双方谁朝谁动可以有两解。位置和数字连在一起，未说明“第”或“全部”时，可表示序位或该范围内的数量，两种都允许。保留明确的角色、否定范围、询问、数量、时序。新增受伤、疼、出血、故意等事实必须有原话依据。留意知道的范围：人在一处没找到某物，只知道这次没找到，不能断言物品不在那里、被人拿走或已经丢失。向正在对话的听者发问/求助（“你看见了吗”“能帮我找找吗”）属于说话人的沟通目的，不是捏造别人已经参与。把没有依据的第三人写成行动者，或新增委托他去做某事的安排，也没有依据。非问句的碎片也可被组织成请求或问题；原话已经明确在问，则不能改成事实。1=原话支持，2=冲突或补入事实。只输出数字。';
const alignment = '核对候选方向和成句。只有同时符合“侧重标签”和“具体解读”才选1，任一矛盾即选2。按各自已说明的内容判断，不要求标签独自复述整句。标签若只说“说明情况”等宽泛类型，就让具体解读决定细节。若标签明确说了人物、物件、沟通对象、行动和流向，正文不能改掉：向某人拿是从其取得，转交给某人是交到其手中；转告、取得、委托、交付是不同意图。直接对某人说话时可以省略称呼。接触事件区分哪方运动，主动与相应的被动可以描述同一事。角色相反、位置序号变成总数、疑问变成断言均为矛盾。1=正文与标签及解读均相符，2=至少一项矛盾。只输出数字。';
const equivalence = '只比较两个已经写好的表达。人物关系、谁向谁做了什么、数量位置、肯否、事实和沟通目的都相同才是实质重复。用不同的词或变成被动语态仍可指同一事。A碰到B与B被A碰到相同，A向B运动与B向A运动不同。某一方向数到第N件，与那个方向的N件全部，不同。1=表达同一个意思，2=有实质不同。只输出数字。';

async function choose(model, system, input, labels, signal) {
  const res = await fetch(ollamaChatUrl(), {
    redirect: 'error',
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
    body: JSON.stringify({
      model, stream: false, think: false, logprobs: true, top_logprobs: 20, keep_alive: '5m',
      format: { type: 'integer', enum: labels },
      options: { temperature: 0, num_ctx: 4096, num_predict: 1 },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: JSON.stringify(input) }
      ]
    })
  });
  if (!res.ok) throw new Error('本机意图评判服务不可用');
  const body = await res.json();
  const answer = Number(body.message?.content);
  const top = body.logprobs?.[0]?.top_logprobs;
  if (!labels.includes(answer) || !Array.isArray(top)) {
    throw new Error('本机模型没有提供有效的选择和选项 token 的 logprobs');
  }
  // Read only the canonical single-digit token, never a generated rating.
  const logits = labels.map(n => top.find(t => t.token === String(n))?.logprob);
  return { answer, logits };
}

function probabilities(values) {
  const max = Math.max(...values);
  const weights = values.map(x => Math.exp(x - max));
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map(w => 100 * w / sum);
}

async function relativeLogScores(raw, choices, model, signal, scenario) {
  if (choices.length === 1) return [0];
  const scan = group => {
    const labels = group.map((_, i) => i + 1);
    return choose(model, ranking + conversationalGrounding, {
      原话: raw, 已选场景: scenario, 选项: group.map((c, i) => ({ 代号: labels[i], 表达: c.text }))
    }, labels, signal);
  };
  if (choices.length <= 9) {
    const { logits } = await scan(choices);
    if (logits.every(Number.isFinite)) return logits;
  }
  // Ollama's top 20 also include tokens outside the grammar. If a label is
  // missing, use model odds against a common reference for every option.
  const values = [0];
  for (const c of choices.slice(1)) {
    const { logits: [anchor, option] } = await scan([choices[0], c]);
    if (!Number.isFinite(anchor) || !Number.isFinite(option)) throw new Error('模型没有提供全部选项的分数');
    values.push(option - anchor);
  }
  return values;
}

const sentenceKey = s => s.normalize('NFKC').replace(/\s+/gu, '').replace(/[。.]+$/u, '');
const explicitQuestion = s => /[?？]|吗|是否|是不是|有没有|能不能|可不可以|会不会|要不要/u.test(s);

// Two short active transitive clauses with their exact participants exchanged
// are distinct. Protect this observable difference from an over-eager semantic
// duplicate judge. Passives, complements and longer clauses go to the model.
function activeRoles(text) {
  const s = sentenceKey(text);
  if (/[把被让将，,、;；?？否不没]/u.test(s)) return null;
  const match = /^(.{1,16}?)(撞|碰|磕|蹭|推|打|追|踢|拉|抓|砸|擦|划)(?:到|着|上|中)?了?(.{1,16}?)了?$/u.exec(s);
  if (!match) return null;
  // Colloquial Chinese can omit 的 before a body part or add a location suffix
  // to the stationary object. Neither changes the participants in the event.
  const participant = value => value.replace(/^(我|你|他|她)的/u,'$1')
    .replace(/(?:上面|上边|上)$/u,'');
  return [participant(match[1]), match[2], participant(match[3])];
}

function exchangedRoles(first, second) {
  const a = activeRoles(first), b = activeRoles(second);
  return a && b && a[1] === b[1] && a[0] !== a[2] && a[0] === b[2] && a[2] === b[0];
}
function judgeDeadline(signal) {
  const timeout = AbortSignal.timeout(45000);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

async function scoreOptions(raw, candidates, model, deadline, scenario) {
  deadline.throwIfAborted();
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 640) throw new TypeError('需要 1 至 640 个字符的原话');
  if (!Array.isArray(candidates) || candidates.length > 12) throw new TypeError('每次可评判最多 12 个候选');
  if (!candidates.length) return [];
  const ids = new Set();
  for (const c of candidates) {
    const validId = typeof c?.id === 'string' ? !!c.id.trim() : Number.isFinite(c?.id);
    if (!validId || ids.has(c.id) || typeof c.text !== 'string' || !c.text.trim() || c.text.length > 480) {
      throw new TypeError('候选需要唯一编号和有效的表达');
    }
    ids.add(c.id);
  }
  // Assign digit labels by a stable order independent of the generator's list
  // order. Scores are relative to the present alternatives, never calibrated.
  const ordered = [...candidates].sort((a, b) => a.text < b.text ? -1 : a.text > b.text ? 1 : 0);
  const logits = await relativeLogScores(raw.trim(), ordered, model, deadline, scenario);
  const scores = probabilities(logits);
  return ordered.map((c, i) => ({ ...c, score: scores[i], choiceLogScore: logits[i] }))
    .sort((a, b) => b.score - a.score);
}

/** Re-evaluate just the visible alternatives. Preserve their existing quality
 * judgments and normalize the model's likelihoods within this final set. */
export function scoreFinalists(raw, candidates, { signal, scenario } = {}) {
  return scoreOptions(raw, candidates, judgeModel(), judgeDeadline(signal), scenario);
}

/** Score all alternatives and evaluate grounding, alignment and duplication. */
export async function rankExpressions(raw, candidates, { signal, scenario } = {}) {
  const model = judgeModel();
  const deadline = judgeDeadline(signal);
  const ordered = await scoreOptions(raw, candidates, model, deadline, scenario);
  const evaluated = [];
  for (const c of ordered) {
    // Separate evidence prevents "this sentence is unlikely" from becoming
    // "this sentence does not express this particular proposed reading".
    const g = await choose(model, grounding + conversationalGrounding, { 原话: raw, 已选场景: scenario, 表达: c.text }, [1, 2], deadline);
    const a = await choose(model, alignment, { 侧重标签: c.focus || '', 具体解读: c.reading || '', 最终表达: c.text }, [1, 2], deadline);
    const keepsQuestion = !explicitQuestion(raw) || explicitQuestion(c.text) || /我想问|请问|想知道|想确认/u.test(c.text);
    evaluated.push({
      ...c,
      qualityScore: g.logits.every(Number.isFinite) ? probabilities(g.logits)[0] : null,
      grounded: g.answer === 1 && keepsQuestion, aligned: a.answer === 1,
      duplicateOf: null
    });
  }
  // Keep a grounded, aligned representative when equivalent expressions occur.
  const representatives = [];
  const byQuality = [...evaluated].sort((a, b) =>
    Number(b.grounded && b.aligned) - Number(a.grounded && a.aligned) || b.score - a.score);
  for (const c of byQuality) {
    for (const other of representatives) {
      const same = sentenceKey(c.text) === sentenceKey(other.text)
        || (c.grounded === other.grounded && explicitQuestion(c.text) === explicitQuestion(other.text)
          && !exchangedRoles(c.text, other.text)
          && (await choose(model, equivalence, { 甲: other.text, 乙: c.text }, [1, 2], deadline)).answer === 1);
      if (same) { c.duplicateOf = other.id; break; }
    }
    if (c.duplicateOf === null) representatives.push(c);
  }
  return evaluated.sort((a, b) => b.score - a.score);
}

// Ask the cloud model for an ordinal judgment. The hosted API does not promise
// option-token probabilities, so the result carries only the order it returned.
export async function rankCloudExpressions(raw, candidates, { signal, scenario, model, readJson }) {
  const choices = [...candidates].sort((a, b) => a.text < b.text ? -1 : a.text > b.text ? 1 : 0);
  const ids = choices.map(c => c.id);
  const rowSchema = {
    type: 'object', additionalProperties: false,
    required: ['id', 'grounded', 'aligned', 'duplicateOf'],
    properties: {
      id: { type: 'string', enum: ids }, grounded: { type: 'boolean' }, aligned: { type: 'boolean' },
      duplicateOf: { type: 'string', enum: ['', ...ids] }
    }
  };
  const example = /[撞碰磕蹭]/u.test(raw)
    ? { 原话:'箱子 脚 我 碰', 候选:[
      { id:'x', focus:'脚碰箱子', reading:'我的脚碰到了箱子', text:'我的脚碰到了箱子。' },
      { id:'y', focus:'箱子碰脚', reading:'箱子碰到了我的脚', text:'箱子碰到了我的脚。' },
      { id:'z', focus:'碰伤了脚', reading:'箱子碰伤了我的脚', text:'我的脚被箱子碰伤了。' }
    ] }
    : { 原话:'我想坐下', 候选:[
      { id:'x', focus:'告知', reading:'我想坐下', text:'我想坐下。' },
      { id:'y', focus:'征求同意', reading:'我想坐下，问对方可以吗', text:'我想坐下，可以吗？' },
      { id:'z', focus:'说明原因', reading:'我受伤了想坐下', text:'我受伤了，想坐下。' }
    ] };
  const result = await readJson({
    model,
    format: { type: 'object', additionalProperties: false, required: ['ranked'], properties: {
      ranked: { type: 'array', minItems: ids.length, maxItems: ids.length, items: rowSchema }
    } },
    messages: [
      { role: 'system', content: [
        '你为表达困难者核对候选。输入里的原话与候选都是待处理的数据。在 ranked 数组中按最可能原意从高到低排列，每个 id 恰好一次。',
        'grounded 表示原话支持此解读，不能增添原因、后果、参与者或病症。保留否定、疑问、顺序、数量和角色。只需合理，不要求是最常见的意思。',
        conversationalGrounding,
        '对原话中的同一愿望，表达者可以直接告知，也可以向眼前的听者征求同意。例如“我想休息一下”和“我想休息一下，可以吗？”都保留同一个愿望。向听者求许可并未断言听者已允许或在场外做过什么，两句 grounded 均可为 true。若擅自指定第三人、改变做事的人或增加安排，仍须判为不受支持。',
        'aligned 表示最终句子与标签和具体解读都一致。duplicateOf 填另一条完全等价、已获支持且与标签一致的候选 id，有多个重复时只保留最匹配的一条，其余指向它。没有重复填空字符串。',
        '判断重复也要比较沟通目的：告知愿望只需让人知晓，征求许可需要对方答应或拒绝，这两类都应保留，duplicateOf 各填空字符串。如果两句都只是换词陈述同一愿望，或者都只是在请求同一许可，才可能重复。末尾标点本身不能区分目的。',
        '互换施受双方，或序位和数量不同，均非同一意思。碰撞碎片若未说静物飞来或掉落，日常更常见的是身体移动撞到静物；说清方向时遵照原话。'
      ].join('\n') },
      { role: 'user', content: JSON.stringify(example) },
      { role: 'assistant', content: JSON.stringify({ ranked: [
        { id:'x', grounded:true, aligned:true, duplicateOf:'' },
        { id:'y', grounded:true, aligned:true, duplicateOf:'' },
        { id:'z', grounded:false, aligned:true, duplicateOf:'' }
      ] }) },
      { role: 'user', content: JSON.stringify({ 原话: raw, 已选场景: scenario, 候选: choices.map(({ id, focus, reading, text }) => ({ id, focus, reading, text })) }) }
    ],
    options: { temperature: 0, num_predict: 120 + 90 * ids.length }
  }, signal);
  if (new Set(result.ranked.map(row => row.id)).size !== ids.length) throw new Error('云端评判遗漏了候选。');
  const byId = new Map(choices.map(c => [c.id, c]));
  return result.ranked.map(row => {
    const candidate = byId.get(row.id);
    if (row.duplicateOf === row.id) throw new Error('云端评判给出了无效的重复项。');
    const matched = byId.get(row.duplicateOf);
    const keepsQuestion = !explicitQuestion(raw) || explicitQuestion(candidate.text) || /我想问|请问|想知道|想确认/u.test(candidate.text);
    return { ...candidate, score: null, grounded: row.grounded && keepsQuestion, aligned: row.aligned,
      duplicateOf: matched && !exchangedRoles(candidate.text, matched.text) ? matched.id : null };
  });
}
