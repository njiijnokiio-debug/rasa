const purposes = {
  visit: 'Хочу познакомиться с центром',
  learning: 'Интересует обучение',
  admission: 'Хочу узнать о поступлении',
  summer: 'Интересуют летние сборы',
  question: 'Хочу задать вопрос',
  other: 'Другое',
};
const contacts = { phone: 'Телефон', telegram: 'Telegram' };
const maxRequestBytes = 4096;

async function readForm(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Empty request');
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxRequestBytes) {
        await reader.cancel();
        throw new Error('Request too large');
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(text + decoder.decode());
}

function validate(data) {
  if (
    !data || data.consent !== true || data.website !== '' ||
    typeof data.name !== 'string' || typeof data.phone !== 'string' ||
    typeof data.comment !== 'string' || typeof data.contact !== 'string' ||
    typeof data.purpose !== 'string' || typeof data.grade !== 'string'
  ) return null;

  const name = data.name.trim();
  const phone = data.phone.trim();
  const digits = phone.replace(/\D/g, '');
  if (
    name.length < 2 || name.length > 80 || /[\r\n]/.test(name) ||
    phone.length > 32 || !/^\+?[\d\s().-]+$/.test(phone) || /[\r\n]/.test(phone) ||
    digits.length < 10 || digits.length > 15 ||
    !Object.hasOwn(contacts, data.contact) || !Object.hasOwn(purposes, data.purpose) ||
    !/^[1-9]?$/.test(data.grade) || data.comment.length > 600
  ) return null;

  return {
    name,
    phone,
    contact: contacts[data.contact],
    grade: data.grade || 'Не указан',
    purpose: purposes[data.purpose],
    comment: data.comment.trim() || 'Без комментария',
  };
}

function message(form) {
  const timestamp = new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow',
  }).format(new Date());
  return [
    'Новая заявка с сайта «Раса».', '',
    `Имя: ${form.name}`,
    `Телефон: ${form.phone}`,
    `Способ связи: ${form.contact}`,
    `Класс ребёнка: ${form.grade}`,
    `Цель обращения: ${form.purpose}`,
    `Комментарий: ${form.comment}`,
    `Дата и время отправки: ${timestamp} (МСК)`,
  ].join('\n');
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowed = Boolean(origin && origin === env.SITE_ORIGIN);
    const headers = { 'Cache-Control': 'no-store', 'Vary': 'Origin' };
    if (allowed) headers['Access-Control-Allow-Origin'] = origin;
    const respond = (status, error) => Response.json(
      error ? { ok: false, error } : { ok: true }, { status, headers },
    );
    if (new URL(request.url).pathname !== '/application') return respond(404, 'not_found');
    if (!allowed) return respond(403, 'origin');
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...headers,
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '600',
        },
      });
    }
    if (request.method !== 'POST') return respond(405, 'method');
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') {
      return respond(415, 'content_type');
    }
    if (Number(request.headers.get('Content-Length')) > maxRequestBytes) return respond(413, 'request_size');
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID || !env.FORM_RATE_LIMITER) {
      return respond(503, 'unavailable');
    }

    try {
      const { success } = await env.FORM_RATE_LIMITER.limit({
        key: request.headers.get('CF-Connecting-IP') || 'unknown',
      });
      if (!success) return respond(429, 'rate_limit');
    } catch {
      return respond(503, 'unavailable');
    }

    let form;
    try {
      form = validate(await readForm(request));
    } catch {
      return respond(400, 'invalid');
    }
    if (!form) return respond(400, 'invalid');

    try {
      const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: message(form) }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok || !(await response.json()).ok) return respond(502, 'delivery');
      return respond(200);
    } catch {
      return respond(502, 'delivery');
    }
  },
};
