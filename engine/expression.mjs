import { decodePinyin } from './intent.js';
import { minimumDirections, plannerModel, planDirections } from './directions.mjs';
import { DEFAULT_COMPLETION_MODEL, completeDirections } from './completion.mjs';
import { judgeModel, rankCloudExpressions, rankExpressions, scoreFinalists } from './judge.mjs';
import { cloudModel, ollamaJson, siliconFlowJson, workersAiJson, workersAiModel } from './model-json.mjs';
import { readPinyin } from './pinyin-reading.mjs';

import { selectedScenario, withoutHesitation } from './fragments.mjs';

const inferredFacts = /受伤|伤情|疼痛|出血|流血|故意|肇事|求医|就医|不小心/gu;
function unsupportedLabel(raw, label) {
  return [...label.matchAll(inferredFacts)].some(m=>!raw.includes(m[0]));
}
function wordingKey(text) {
  return text.normalize('NFKC').replace(/[\s\p{Punctuation}]/gu,'')
    .replace(/(撞|碰|磕|蹭)(?:到了|到|上了|了)/gu,'$1');
}

// Only source-grounded, independently completed and judged alternatives can be
// returned. Retain good directions across rounds and give the planner the actual
// failed sentences so it can repair a reading without repeating the same mistake.
export async function serveLocalIntent(raw, options = {}) {
  const models = {planner:plannerModel(),completion:process.env.CIDA_COMPLETION_MODEL || DEFAULT_COMPLETION_MODEL,judge:judgeModel()};
  return serveIntent(raw, options, models);
}

export async function serveCloudIntent(raw, {apiKey = globalThis.process?.env?.SILICONFLOW_API_KEY, workersAi, ...options} = {}) {
  const model = workersAi ? workersAiModel : cloudModel;
  const models = { planner: model, completion: model, judge: model };
  return serveIntent(raw, options, models, workersAi ? workersAiJson(workersAi) : siliconFlowJson(apiKey));
}

async function serveIntent(raw, {signal, preset, onStage = () => {}, onPhonetic = () => {}}, models, cloudJson) {
  if(typeof raw !== 'string' || !raw.trim() || raw.length>480)throw new TypeError('原话须为 1 至 480 个字符');
  const deadline = AbortSignal.timeout(100000);
  const cancel = signal ? AbortSignal.any([deadline,signal]) : deadline;
  const phonetic = await readPinyin(raw.trim(), {
    model: models.planner, readJson: cloudJson || ollamaJson, signal: cancel,
    onStart: () => onStage('pinyin')
  });
  if (phonetic) {
    const [first] = phonetic.readings;
    phonetic.selected = phonetic.readings.length === 1 && first.kind === 'exact' && !first.requiresConfirmation
      ? first.text : null;
    onPhonetic(phonetic);
    if (!phonetic.selected) return { phonetic, candidates: [], models, minimumDirections };
  }
  const source = withoutHesitation(phonetic?.selected || decodePinyin(raw.trim())).trim();
  const scenario = selectedScenario(raw, preset);
  let accepted = [], feedback = '';
  for(let round=1;round<=3;round++){
    cancel.throwIfAborted();
    onStage('directions');
    const proposed = await planDirections(source,{signal:cancel,feedback,scenario,model:models.planner,readJson:cloudJson});
    if(proposed.length < minimumDirections) {
      feedback='每条都保留所有碎片，至少提供两种实质不同的解释。';
      continue;
    }
    const directions = proposed.filter(d=>!accepted.some(old=>old.focus===d.focus && old.reading===d.reading))
      .map((d,i)=>({...d,id:'r'+round+'d'+(i+1)}));
    const issues = [];
    if(directions.length) {
      onStage('completion');
      let sentences;
      try {
        sentences = await completeDirections(source,directions,{signal:cancel,scenario,model:models.completion,readJson:cloudJson});
        if(sentences.length!==directions.length)throw new Error('补全模型遗漏了方向');
      } catch(error) {
        if(error.message!=='小模型未能忠实补全所有方向')throw error;
        sentences = error.completed || [];
        for(const {id,issue} of error.issues || []) {
          const direction=directions.find(d=>d.id===id);
          if(direction)issues.push(direction.reading+'：'+issue);
        }
      }
      const byId=new Map(directions.map(d=>[d.id,d]));
      const batch=[...accepted,...sentences.map(({id,text})=>{
        if(!text || !byId.has(id))throw new Error('补全编号不匹配');
        return {...byId.get(id),text};
      })];
      if(batch.length) {
        onStage('ranking');
        const ranked = cloudJson
          ? await rankCloudExpressions(source, batch, {signal:cancel, scenario, model:models.judge, readJson:cloudJson})
          : await rankExpressions(source,batch,{signal:cancel,scenario});
        if(ranked.length!==batch.length)throw new Error('评判模型遗漏了表达');
        const seen=new Set(), focuses=new Set();
        accepted=ranked.filter(c=>{
          const signature=wordingKey(c.text);
          const problem = unsupportedLabel(source,c.focus) ? '标签加入原话没有的事实'
            : !c.grounded ? '原话不支持这句话' : !c.aligned ? '句子没有表达该方向'
            : c.duplicateOf!=null || seen.has(signature) || focuses.has(c.focus) ? '与另一方向实质重复' : '';
          if(problem) {issues.push(c.focus+'（'+c.text+'）'+problem);return false;}
          seen.add(signature);focuses.add(c.focus);return true;
        });
        if(accepted.length>=minimumDirections) {
          const final=cloudJson || accepted.length===ranked.length ? accepted : await scoreFinalists(source,accepted,{signal:cancel,scenario});
          const candidates=final.map(({id,focus,reading,text,score}, i) => {
            const row = {id,label:focus,reading,text,score};
            return cloudJson ? {...row, rank:i+1} : row;
          });
          return { candidates, models, minimumDirections, ...(cloudJson && {scoreKind:'rank'}), ...(phonetic && {phonetic}) };
        }
      }
    }
    feedback='已保留：'+(accepted.map(c=>c.reading).join(' / ')||'无')+'。需纠正：'+issues.join(' / ')+'。请补入另一种由原话支持的具体意图，保留原角色、否定与事实；不要换词重复已有解读。';
  }
  throw new Error('未形成至少两个有依据的不同方向');
}
