import assert from 'node:assert/strict';
import test from 'node:test';
import { serveLocalIntent } from '../engine/expression.mjs';

// Run against the installed Ollama weights. The exact wording can vary.
async function generate(raw) {
  const { candidates } = await serveLocalIntent(raw);
  assert.ok(candidates.length >= 2);
  assert.ok(Math.abs(candidates.reduce((sum, c) => sum + c.score, 0) - 100) < 0.01);
  return candidates;
}

test('两种碰撞方向都有各自的表达', async () => {
  const rows = await generate('石头 我 头 撞');
  assert.ok(rows.some(c => /我(?:的)?头撞.*石头/.test(c.text)));
  assert.ok(rows.some(c => /石头撞.*我(?:的)?头|我的头被石头撞/.test(c.text)));
});

test('书包场景保留明天与作业，不添加提交截止日期', async () => {
  const rows = await generate('书包 忘 教室 明天 作业');
  for (const { text } of rows) {
    for (const word of ['书包', '教室', '明天', '作业']) assert.ok(text.includes(word), text);
    assert.doesNotMatch(text, /(?:明天.{0,6}(?:须|得|要)交|作业.{0,5}到期|截止日期是)/);
  }
});

test('告知和请求两个方向都保留不想待的意愿', async () => {
  const rows = await generate('头 晕 刚才 吵 不想待');
  for (const { text } of rows) {
    assert.match(text, /不(?:想|愿意?)\s*(?:再|继续)?待/);
    for (const word of ['头', '晕', '刚才', '吵']) assert.ok(text.includes(word), text);
  }
  assert.ok(rows.some(c => /[?？]/.test(c.text)));
});

test('左三的序位和数量分别与各自标签一致', async () => {
  const rows = await generate('镜子 左三 蓝');
  const position = rows.find(c => c.label === '按位置');
  const count = rows.find(c => c.label === '按数量');
  assert.match(position?.text || '', /第[三3]/);
  assert.match(count?.text || '', /[三3]面/);
  assert.doesNotMatch(count.text, /第[三3]/);
});
