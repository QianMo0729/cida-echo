import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker.mjs';
import { workersAiJson, workersAiModel } from '../engine/model-json.mjs';

function completion(value) {
  return Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(value) } }] });
}

test('Workers AI 绑定处理完整的拼音请求并把候选留给用户确认', async () => {
  const site = 'https://cida.example';
  const request = new Request('https://api.example/api/intent', {
    method: 'POST', headers: { Origin: site, 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
    body: JSON.stringify({ raw: 'mai shu' })
  });
  let calls = 0;
  const result = await worker.fetch(request, {
    CIDA_SITE_ORIGIN: site, DEMO_LIMIT: { limit: async () => ({ success: true }) },
    AI: { run: async (model, body, options) => {
      calls++;
      assert.equal(model, workersAiModel);
      assert.equal(body.chat_template_kwargs.enable_thinking, false);
      assert.equal(body.response_format.type, 'json_schema');
      assert.ok(body.response_format.json_schema.schema.properties.readings);
      assert.equal(options.returnRawResponse, true);
      assert.ok(options.signal instanceof AbortSignal);
      return completion({ readings: ['买书', '卖书'], missing: [] });
    } }
  });
  const events = (await result.text()).trim().split('\n').map(line => JSON.parse(line));
  assert.equal(calls, 1);
  assert.equal(events.at(-1).type, 'result');
  assert.equal(events.at(-1).models.planner, workersAiModel);
  assert.equal(events.at(-1).phonetic.selected, null);
  assert.deepEqual(events.at(-1).phonetic.readings.map(row => row.text), ['买书', '卖书']);
});

test('Workers AI 保留限流状态并拒绝无效的结构化输出', async () => {
  const request = {
    model: workersAiModel, format: { type: 'integer', enum: [1, 2] },
    options: { temperature: 0, num_predict: 1 }, messages: [{ role: 'system', content: '选择数字' }]
  };
  const signal = new AbortController().signal;
  const reader = run => workersAiJson({ run })(request, signal);
  assert.equal(await reader(async () => completion({ value: 2 })), 2);
  await assert.rejects(reader(async () => completion({ value: 5 })), /数据格式/);
  await assert.rejects(reader(async () => new Response('', { status: 429 })), { status: 429 });
});
