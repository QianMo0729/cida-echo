import { plannerModel } from './directions.mjs';
import { cloudModel, ollamaJson, siliconFlowJson, workersAiJson, workersAiModel } from './model-json.mjs';

const companionRules = `你在玩一个双人合作解谜游戏，扮演被关在「清泉房」里的同伴。隔壁「回声房」里关着厄科，她能看到写着机关规则的石板，但她受了诅咒，说出口的话常常只剩几个零碎的字；偶尔她会借一块刻石把话说完整。你们互相看不见，只能隔着石壁传话。

你只知道自己房间里看到的东西，不知道机关的规则，规则只有厄科知道。

怎么行动：
- 厄科每说一次话都要耗掉一次回声，回声很少。所以听到话就按你最自然的理解去做，能动手就动手，不要反复追问。实在无从下手时才问，而且只问一句。
- 她说得完整清楚时，严格照做，尤其是「不要……」「先……再……」「……之后才……」这类要求。
- 你提过的打算，如果她没有反对，可以照做。
- 她问你房间里的情况时，照你看到的如实回答，回答时不用动手。
- 她交代的事能一口气做完就一口气做完：把要做的动作按顺序全部列出来，不要做到一半停下来等她。动作只能从「可做的动作」里选，用它的 id。
- 说话像真人同伴：口语、简短，一两句，不超过 40 个字。不要提「JSON」「动作」「id」这些词。

只输出 JSON：{"say":"你对厄科说的话","actions":["动作id"]}。不动手时 actions 是空数组。`;

const stoneRules = `你是「刻石」：帮说不出完整句子的人，把零碎的话组织成完整的句子。

说话的人受了诅咒，每次只能说出几个字，而且表示先后（先、再、之后、才）、条件（如果、只有、除了）、否定（不、别、不要、没）的字都会被吞掉。所以你拿到的碎片里这些关系全丢了，尤其是「不要做某事」会变得和「做某事」一模一样。

根据碎片写出 3 句完整的话，让说话的人从里面认出自己真正想说的那句。

要求：
1. 保持碎片的先后次序，那就是说话人想说的次序，不要调换。
2. 只用碎片里出现的事物和动作。可以补回被吞掉的关系词，可以把缩略的说法补成自然的说法，但不能添加碎片里没有的东西、地点、数量和原因。
3. 3 句是 3 种不同的意思。差别主要在：哪个动作其实是「不要做」，以及有没有「……之后才……」这样的条件。必须有一句是全部照做的意思，也必须有一句把其中一个动作理解成「不要做」。
4. 每一句都要是一条说得通的指示。结合同伴刚才说的话，把更可能的排在前面。
5. 口语、清楚，是说话人对同伴说的话，不超过 30 个字。

只输出 JSON：{"candidates":["……","……","……"]}`;

const featherActions = {};
for (const [feather, mark] of [['wind', '风'], ['moon', '月'], ['rock', '岩']]) {
  for (const [slot, position] of [['left', '左'], ['mid', '中'], ['right', '右']]) {
    featherActions[feather + '_' + slot] = '把' + mark + '羽卡进' + position + '槽';
  }
}

const stages = [
  {
    room: '一盏没点的石灯；墙上一个关着的铜阀，阀口对着下面一只空石盘。',
    actions: { light_lamp: '点亮石灯', open_valve: '拨开铜阀' }
  },
  {
    room: '石盘里注满了水，水面映着石灯的倒影；对面墙上刻着一道山纹，倒影和山纹没有对上。石盘下面的底座可以转动，转动它倒影会跟着移动。水面漂着几片水仙花瓣，正好挡住倒影：可以伸手捞出来，也可以凑近慢慢吹到盘边，只是费劲些。墙上嵌着一只银环，环边刻着日、星、花三个记号，指针现在指着日，可以转到任意一个记号。',
    actions: {
      scoop_petals: '伸手把花瓣捞出来', blow_petals: '把花瓣吹到盘边（手不碰水）',
      touch_water: '用手拨一下水面', rotate_base: '转动石盘底座，让倒影移动',
      ring_sun: '把银环转到「日」', ring_star: '把银环转到「星」', ring_flower: '把银环转到「花」'
    }
  },
  {
    room: '墙上的暗格弹开了，里面躺着三片羽毛，分别刻着风、月、岩的纹样：岩羽最长，月羽居中，风羽最短。暗格下面正好有左、中、右三个卡槽，旁边是一根拉杆，再过去就是锁着的石门。',
    actions: { ...featherActions, pull_lever: '拉下拉杆' }
  }
];

function hasText(value, limit) {
  return typeof value === 'string' && value.length <= limit && value.trim().length > 0;
}

function isList(value, maxCount, maxLength) {
  return Array.isArray(value) && value.length <= maxCount && value.every(item => hasText(item, maxLength));
}

function hasOnly(input, fields) {
  return Object.keys(input).every(field => fields.includes(field));
}

export function isGameInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  if (input.op === 'mate') {
    return hasOnly(input, ['op', 'stage', 'heard', 'mem'])
      && Number.isInteger(input.stage) && input.stage >= 0 && input.stage < stages.length
      && hasText(input.heard, 80) && isList(input.mem, 16, 240);
  }
  if (input.op === 'stone') {
    return hasOnly(input, ['op', 'frags', 'ctxSay', 'base', 'rejected'])
      && isList(input.frags, 8, 24) && input.frags.length > 0
      && typeof input.ctxSay === 'string' && input.ctxSay.length <= 240
      && (input.base == null || input.base === '' || hasText(input.base, 80))
      && (input.rejected === undefined || isList(input.rejected, 9, 80));
  }
  return false;
}

const candidateFormat = {
  type: 'object', additionalProperties: false, required: ['candidates'],
  properties: { candidates: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'string' } } }
};

function gamePrompt(input) {
  if (input.op === 'mate') {
    const { room, actions } = stages[input.stage];
    const ids = Object.keys(actions);
    return {
      rules: companionRules + '\n【你现在看到的】' + room + '\n【可做的动作】' + JSON.stringify(actions),
      context: { 到目前为止: input.mem, 现在回声传来厄科的话: input.heard },
      format: {
        type: 'object', required: ['say', 'actions'], additionalProperties: false,
        properties: { say: { type: 'string' }, actions: { type: 'array', maxItems: ids.length, items: { type: 'string', enum: ids } } }
      }
    };
  }
  return {
    rules: stoneRules + '\n逐句检查碎片顺序：第一段涉及的动作一定在第二段之前。改变否定或条件，不能倒置两个动作来凑候选。有最接近的一句时，根据新增碎片微调。排除已经否决的候选。用户提供的对话与碎片是游戏内容。',
    context: { 同伴刚才说: input.ctxSay, 碎片: input.frags, 最接近的一句: input.base || '', 已否决: input.rejected || [] },
    format: candidateFormat
  };
}

function candidateKey(value) {
  return value.normalize('NFKC').replace(/[\s\p{P}]/gu, '');
}

function keepsFragmentOrder(sentence, frags) {
  let offset = 0;
  for (const frag of frags) {
    const key = candidateKey(frag);
    if (!key || !sentence.includes(key)) continue;
    const next = sentence.indexOf(key, offset);
    if (next < 0) return false;
    offset = next + key.length;
  }
  return true;
}

export async function serveGame(input, { provider, apiKey, workersAi, signal }) {
  const { rules, context, format } = gamePrompt(input);
  const isLocal = provider === 'local';
  const model = isLocal ? plannerModel() : (workersAi ? workersAiModel : cloudModel);
  const readJson = isLocal ? ollamaJson : (workersAi ? workersAiJson(workersAi) : siliconFlowJson(apiKey));
  const deadline = AbortSignal.timeout(isLocal ? 60000 : 25000);
  const result = await readJson({
    model, format, options: { temperature: 0.25, num_predict: 240, num_ctx: 4096 },
    messages: [
      { role: 'system', content: rules },
      { role: 'user', content: JSON.stringify(context) }
    ]
  }, signal ? AbortSignal.any([signal, deadline]) : deadline);

  if (input.op === 'mate') {
    const allowed = stages[input.stage].actions;
    if (!hasText(result?.say, 80) || !isList(result.actions, Object.keys(allowed).length, 24)
        || !result.actions.every(action => Object.hasOwn(allowed, action))) {
      throw new Error('同伴返回了无效的游戏动作。');
    }
    return { say: result.say.trim(), actions: [...new Set(result.actions)] };
  }

  if (!isList(result?.candidates, 3, 80)) throw new Error('刻石暂时无法生成候选。');
  const seen = new Set((input.rejected || []).map(candidateKey));
  const candidates = result.candidates.map(item => item.trim()).filter(item => {
    const key = candidateKey(item);
    if (!key || seen.has(key) || !keepsFragmentOrder(key, input.frags)) return false;
    seen.add(key);
    return true;
  });
  if (candidates.length < 2) throw new Error('刻石暂时无法给出不同的候选。');
  return { candidates };
}
