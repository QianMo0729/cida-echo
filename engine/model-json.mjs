export function ollamaChatUrl() {
  const url = new URL(process.env.CIDA_OLLAMA_ORIGIN || 'http://127.0.0.1:11434');
  const loopback = url.hostname === 'localhost' || url.hostname === '[::1]' || /^127(?:\.\d+){3}$/u.test(url.hostname);
  if (!loopback || !['http:', 'https:'].includes(url.protocol) || url.pathname !== '/'
      || url.username || url.password || url.search || url.hash) throw new Error('请填写本机 Ollama 的服务地址。');
  return url.origin + '/api/chat';
}

export async function ollamaJson(request, signal, { optional = false } = {}) {
  const response = await fetch(ollamaChatUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...request, stream: false, think: false }),
    redirect: 'error',
    signal
  });
  if (!response.ok) {
    if (optional) return null;
    throw new Error('本机模型暂不可用（' + response.status + '）');
  }
  const payload = await response.json();
  try {
    return JSON.parse(payload.message.content);
  } catch (error) {
    if (optional) return null;
    throw error;
  }
}

export const cloudModel = 'Qwen/Qwen2.5-7B-Instruct';
export const workersAiModel = '@cf/qwen/qwen3.8-27b';

// JSON object mode also works with models that do not enforce a custom grammar.
// Check the subset of JSON Schema used by our three stages before trusting output.
function conforms(value, schema) {
  if (schema.enum && !schema.enum.includes(value)) return false;
  switch (schema.type) {
    case 'object': {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
      if (schema.required?.some(key => !Object.hasOwn(value, key))) return false;
      return Object.entries(value).every(([key, entry]) => Object.hasOwn(schema.properties, key)
        ? conforms(entry, schema.properties[key]) : schema.additionalProperties !== false);
    }
    case 'array':
      return Array.isArray(value) && value.length >= (schema.minItems ?? 0)
        && value.length <= (schema.maxItems ?? Infinity) && value.every(item => conforms(item, schema.items));
    case 'boolean': return typeof value === 'boolean';
    case 'integer': return Number.isInteger(value);
    case 'string': return typeof value === 'string' && (!schema.pattern || new RegExp(schema.pattern, 'u').test(value));
    default: return false;
  }
}

export function siliconFlowJson(apiKey) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    throw Object.assign(new Error('云端模型尚未配置。'), { status: 503 });
  }
  return cloudJsonReader((body, signal) => fetch('https://api.siliconflow.cn/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey.trim() },
    redirect: 'error', signal, body: JSON.stringify(body)
  }));
}

export function workersAiJson(ai) {
  return cloudJsonReader(({ model, max_tokens, ...body }, signal, schema) => ai.run(model, {
    ...body, chat_template_kwargs: { enable_thinking: false }, max_completion_tokens: max_tokens + 128,
    response_format: { type: 'json_schema', json_schema: { name: 'cida', schema } }
  }, { signal, returnRawResponse: true }));
}

function cloudJsonReader(send) {
  return async function readJson({ format, model, messages, options }, signal) {
    // Some stages return a single digit. JSON object mode requires wrapping it.
    const wrap = format.type !== 'object';
    const schema = wrap
      ? { type: 'object', required: ['value'], properties: { value: format }, additionalProperties: false }
      : format;
    const [system, ...conversation] = messages;
    const outputFormat = (wrap ? '把判定数字填入 value 字段。' : '') +
      '只输出一个 JSON 对象，字段须符合这个 JSON Schema：' + JSON.stringify(schema);
    const response = await send({
      model, stream: false, temperature: options.temperature,
      max_tokens: Math.max(32, options.num_predict),
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system.content + '\n' + outputFormat },
        ...conversation
      ]
    }, signal, schema);
    if (!response.ok) {
      throw Object.assign(new Error('云端模型请求失败。'), { status: response.status });
    }
    const choice = (await response.json()).choices?.[0];
    if (choice?.finish_reason === 'length' || typeof choice?.message?.content !== 'string') {
      throw new Error('云端模型返回的内容不完整。');
    }
    const value = JSON.parse(choice.message.content);
    if (!conforms(value, schema)) throw new Error('云端模型返回的数据格式有误。');
    return wrap ? value.value : value;
  };
}
