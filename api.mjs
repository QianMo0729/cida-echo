import { serveCloudIntent, serveLocalIntent } from './engine/expression.mjs';
import { isGameInput, serveGame } from './engine/game.mjs';

function json(value, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function readInput(request) {
  const reader = request.body?.getReader();
  if (!reader) return json({ error: '请提交请求内容。' }, 400);
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 24000) {
        await reader.cancel();
        return json({ error: '输入过长。' }, 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return json({ error: '无法读取请求内容。' }, 400);
  } finally {
    reader.releaseLock();
  }
}

function publicError(error) {
  if (error?.status === 429) return { status: 429, message: '云端模型当前请求较多，请稍后重试。' };
  return { status: 503, message: '模型暂时未能生成完整候选。' };
}

export async function handleApi(request, { provider, apiKey, workersAi, allowRequest }) {
  const pathname = new URL(request.url).pathname;
  if (pathname === '/api/status' && request.method === 'GET') return json({ provider });
  if (!['/api/intent', '/api/game', '/api/status'].includes(pathname)) return json({ error: '没有这个接口。' }, 404);
  if (pathname === '/api/status' || request.method !== 'POST') return json({ error: '请求方法不支持。' }, 405);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json({ error: '请使用 JSON 提交请求。' }, 415);
  }
  const input = await readInput(request);
  if (input instanceof Response) return input;
  if (pathname === '/api/game') {
    if (!isGameInput(input)) return json({ error: '游戏操作或输入不符合当前关卡要求。' }, 400);
  } else if (typeof input?.raw !== 'string' || !input.raw.trim() || input.raw.length > 480) {
    return json({ error: '请写 1 至 480 个字符。' }, 400);
  }
  if (input.localOnly && provider !== 'local') return json({ error: '这个工作台未启用本机模型。' }, 409);
  if (provider === 'cloud' && !apiKey && !workersAi) return json({ error: '云端模型尚未配置。' }, 503);
  if (allowRequest && !await allowRequest()) return json({ error: '请求较多，请稍后重试。' }, 429);

  if (pathname === '/api/game') {
    try {
      return json(await serveGame(input, { provider, apiKey, workersAi, signal: request.signal }));
    } catch (error) {
      const { status, message } = publicError(error);
      return json({ error: status === 429 ? message : '游戏模型暂时无法连接或完成本轮回应。' }, status);
    }
  }

  const generate = provider === 'cloud' ? serveCloudIntent : serveLocalIntent;
  if (!request.headers.get('accept')?.includes('application/x-ndjson')) {
    try {
      return json(await generate(input.raw, { signal: request.signal, preset: input.preset, apiKey, workersAi }));
    } catch (error) {
      const { status, message } = publicError(error);
      return json({ error: message }, status);
    }
  }

  const stop = new AbortController();
  const signal = AbortSignal.any([request.signal, stop.signal]);
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const emit = event => {
        if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
      };
      try {
        const result = await generate(input.raw, {
          signal, preset: input.preset, apiKey, workersAi, onStage: stage => emit({ type: 'stage', stage }),
          onPhonetic: phonetic => emit({ type: 'phonetic', phonetic })
        });
        emit({ type: 'result', ...result });
      } catch (error) {
        const { status, message } = publicError(error);
        emit({ type: 'error', status, message });
      } finally {
        if (!stop.signal.aborted) controller.close();
      }
    },
    cancel() { stop.abort(); }
  });
  return new Response(body, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' } });
}
