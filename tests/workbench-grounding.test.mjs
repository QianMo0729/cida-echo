import assert from 'node:assert/strict';
import test from 'node:test';
import { handleApi } from '../api.mjs';
import { selectedScenario, withoutHesitation } from '../engine/fragments.mjs';

const water = '水…那个 喝 妈妈 凉';

test('只有选择原样场景才提供上下文，明确指物的词仍保留', () => {
  assert.equal(selectedScenario(water, 'water'), '口渴想喝凉水');
  for (const [raw, preset] of [[water, undefined], [water, 'bag'], [water + ' 不想喝', 'water'], [water, '__proto__']]) {
    assert.equal(selectedScenario(raw, preset), undefined);
  }
  assert.equal(withoutHesitation(water).trim().split(/\s+/u).join(' '), '水 喝 妈妈 凉');
  for (const raw of ['我要那个', '我要…那个杯子', '这杯喝完了…那个 喝完了吗']) {
    assert.equal(withoutHesitation(raw), raw);
  }
});

test('用原始草稿核对场景，只略去迟疑词，修复把水喝凉的结果', async () => {
  const documents = [];
  const request = new Request('https://review.example/api/intent', {
    method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/x-ndjson'},
    body: JSON.stringify({raw: water, preset: 'water'})
  });
  let completionAttempts = 0;
  const ai = {run: async (_model, body) => {
    const doc = JSON.parse(body.messages.at(-1).content);
    documents.push(doc);
    let value;
    if (doc.原始碎片) {
      value = {first: {focus: '说明自己的需要', reading: '妈妈，我想喝点凉水。'},
        second: {focus: '请对方帮忙', reading: '妈妈，能给我倒点凉水喝吗？'}, others: []};
    } else if (doc.方向) {
      assert.ok(!doc.保留原词.includes('那个'));
      completionAttempts++;
      value = completionAttempts === 1
        ? {s1: '妈妈，那个水已经喝凉了。', s2: '妈妈，能给我倒点凉水喝吗？'}
        : {s1: '妈妈，我想喝点凉水。'};
    } else {
      value = {ranked: doc.候选.map(({id}) => ({id, grounded: true, aligned: true, duplicateOf: ''}))};
    }
    return Response.json({choices: [{finish_reason: 'stop', message: {content: JSON.stringify(value)}}]});
  }};
  const response = await handleApi(request, {provider: 'cloud', workersAi: ai});
  const result = (await response.text()).trim().split('\n').map(JSON.parse).at(-1);
  assert.equal(result.type, 'result');
  assert.equal(completionAttempts, 2);
  assert.deepEqual(result.candidates.map(row => row.text).sort(), ['妈妈，我想喝点凉水。', '妈妈，能给我倒点凉水喝吗？'].sort());
  for (const doc of documents) {
    assert.equal(doc.原话 ?? doc.原始碎片, withoutHesitation(water));
    assert.equal(doc.已选场景, '口渴想喝凉水');
  }
});
