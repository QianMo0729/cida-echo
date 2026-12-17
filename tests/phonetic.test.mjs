import assert from 'node:assert/strict';
import { test, mock } from 'node:test';
import { readPinyin } from '../engine/pinyin-reading.mjs';
import { classifyPinyin } from '../engine/pinyin-match.mjs';
import { decodePinyin } from '../engine/intent.js';
import { handleApi } from '../api.mjs';

test('拼音的声调、词界与已写出的汉字约束读法', () => {
  for (const raw of ['wo xiang he shui', 'woxiangheshui', 'wǒ xiǎng hē shuǐ', 'wo3 xiang3 he1 shui3']) {
    assert.equal(classifyPinyin(raw, '我想喝水'), 'exact', raw);
  }
  assert.equal(classifyPinyin('mai shu', '买书'), 'exact');
  assert.equal(classifyPinyin('mai shu', '卖书'), 'exact');
  assert.equal(classifyPinyin('mai3 shu1', '买书'), 'exact');
  assert.notEqual(classifyPinyin('mai3 shu1', '卖书'), 'exact');
  assert.equal(classifyPinyin('我想 he 水', '我想喝水'), 'exact');
  assert.equal(classifyPinyin('我想 he 水', '他想喝水'), null);
  assert.equal(classifyPinyin('wo bu xiang qu', '我想去'), null);
});

test('漏字母、未打完音节、漏音与无依据的增写分别处理', () => {
  assert.equal(classifyPinyin('wo xiag he shui', '我想喝水'), 'typo');
  assert.equal(classifyPinyin('wo xiang he sh', '我想喝水'), 'typo');
  assert.equal(classifyPinyin('wo xiang shui', '我想睡'), 'exact');
  assert.equal(classifyPinyin('wo xiang shui', '我想喝水'), 'missing');
  assert.equal(classifyPinyin('wo xiang shui', '我不想睡'), null);
  assert.equal(classifyPinyin('wo xiang shui', '我现在想喝热水'), null);
});

test('推荐读法经发音校验、去重并保留疑问', async () => {
  let calls = 0;
  const readJson = async () => {
    calls++;
    return { readings: ['我想睡', '我想睡。', '我是老师'], missing: ['我想喝水'] };
  };
  const result = await readPinyin('wo xiang shui?', { readJson });
  assert.deepEqual(result.readings, [
    { text: '我想睡？', kind: 'exact' }, { text: '我想喝水？', kind: 'missing' }
  ]);
  for (const input of ['明天交作业', 'MacBook 打不开', 'wo Excel 打不开']) {
    assert.equal(await readPinyin(input, { readJson }), null);
  }
  assert.equal(calls, 1);
  assert.equal(decodePinyin('wo Excel 打不开'), '我 Excel 打不开');
});

test('云端对同音或仅能猜测的读法先发出选择，不把未经确认的字用于组织表达', async () => {
  let reading;
  const upstream = mock.method(globalThis, 'fetch', async () => Response.json({
    choices: [{ message: { content: JSON.stringify(reading) } }]
  }));
  try {
    for (const [raw, direct, missing, kinds] of [
      ['mai shu', ['买书', '卖书'], [], ['exact', 'exact']],
      ['wo xiag he shui', ['我想喝水'], [], ['typo']],
      ['wo xiang tu shu guan', [], ['我想去图书馆'], ['missing']],
      ['ming tian jiao zuo ye', [], [], ['exact']],
      ['gong yuan men kou jian', ['同音完全无关'], [], []]
    ]) {
      reading = { readings: direct, missing };
      const request = new Request('https://demo.example/api/intent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
        body: JSON.stringify({ raw })
      });
      const response = await handleApi(request, { provider: 'cloud', apiKey: 'test-only' });
      const events = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
      assert.deepEqual(events.map(event => event.stage || event.type), ['pinyin', 'phonetic', 'result']);
      assert.equal(events[1].phonetic.selected, null);
      assert.deepEqual(events[1].phonetic.readings.map(row => row.kind), kinds);
      if (raw === 'ming tian jiao zuo ye') assert.equal(events[1].phonetic.readings[0].requiresConfirmation, true);
      assert.deepEqual(events[2].candidates, []);
    }
  } finally {
    upstream.mock.restore();
  }
});
