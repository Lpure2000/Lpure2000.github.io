const ALLOWED_ORIGINS = new Set([
  'https://lpure2000.github.io',
  'http://127.0.0.1:8765',
  'http://localhost:8765'
]);

const CORS_HEADERS = (origin) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Cache-Control': 'no-store'
});

const json = (data, status = 200, origin = '') =>
  new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS(origin)
    }
  });

const sha256 = async (text) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
};

const randomToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
};

const timingSafeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const isAdmin = (request, env) => {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  return Boolean(env.ADMIN_TOKEN) && timingSafeEqual(token, env.ADMIN_TOKEN);
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const corsOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://lpure2000.github.io';
    if (request.method === 'OPTIONS') return json({}, 204, corsOrigin);

    const url = new URL(request.url);
    const parts = url.pathname.split('/').filter(Boolean);
    const now = Date.now();

    try {
      // 访客：创建新私密会话
      if (request.method === 'POST' && parts[0] === 'api' && parts[1] === 'threads' && parts.length === 2) {
        const body = await request.json().catch(() => ({}));
        const id = crypto.randomUUID();
        const token = randomToken();
        const nickname = String(body.nickname || '').trim().slice(0, 30);
        const contact = String(body.contact || '').trim().slice(0, 100);
        await env.DB.prepare(
          'INSERT INTO threads (id, token_hash, nickname, contact, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
        ).bind(id, await sha256(token), nickname, contact, now, now).run();
        return json({ threadId: id, token }, 201, corsOrigin);
      }

      // 访客：读取自己的会话消息
      if (request.method === 'GET' && parts[0] === 'api' && parts[1] === 'threads' && parts[2] && parts[3] === 'messages') {
        const row = await env.DB.prepare('SELECT token_hash, nickname FROM threads WHERE id = ?')
          .bind(parts[2]).first();
        const tokenHash = await sha256(url.searchParams.get('token') || '');
        if (!row || !timingSafeEqual(row.token_hash, tokenHash)) {
          return json({ error: '无权访问该会话' }, 403, corsOrigin);
        }
        const { results } = await env.DB.prepare(
          'SELECT id, sender, body, created_at FROM messages WHERE thread_id = ? ORDER BY id ASC LIMIT 200'
        ).bind(parts[2]).all();
        return json({ messages: results, nickname: row.nickname }, 200, corsOrigin);
      }

      // 访客：在已有会话中发送消息
      if (request.method === 'POST' && parts[0] === 'api' && parts[1] === 'threads' && parts[2] && parts[3] === 'messages') {
        const body = await request.json().catch(() => ({}));
        const row = await env.DB.prepare('SELECT token_hash FROM threads WHERE id = ?').bind(parts[2]).first();
        const tokenHash = await sha256(String(body.token || ''));
        if (!row || !timingSafeEqual(row.token_hash, tokenHash)) {
          return json({ error: '无权访问该会话' }, 403, corsOrigin);
        }
        const text = String(body.body || '').trim().slice(0, 1000);
        if (!text) return json({ error: '消息不能为空' }, 400, corsOrigin);
        await env.DB.batch([
          env.DB.prepare('INSERT INTO messages (thread_id, sender, body, created_at) VALUES (?, ?, ?, ?)')
            .bind(parts[2], 'visitor', text, now),
          env.DB.prepare('UPDATE threads SET updated_at = ? WHERE id = ?').bind(now, parts[2])
        ]);
        return json({ ok: true, createdAt: now }, 201, corsOrigin);
      }

      // 管理端：验证密钥并列出所有会话
      if (parts[0] === 'api' && parts[1] === 'admin') {
        if (!isAdmin(request, env)) return json({ error: '管理密钥无效' }, 401, corsOrigin);

        if (request.method === 'GET' && parts[2] === 'threads' && parts.length === 3) {
          const { results } = await env.DB.prepare(`
            SELECT t.id, t.nickname, t.contact, t.updated_at, t.owner_read_at,
              (SELECT body FROM messages WHERE thread_id = t.id ORDER BY id DESC LIMIT 1) AS last_message,
              (SELECT COUNT(*) FROM messages WHERE thread_id = t.id AND sender = 'visitor' AND created_at > t.owner_read_at) AS unread
            FROM threads t ORDER BY t.updated_at DESC LIMIT 100
          `).all();
          return json({ threads: results }, 200, corsOrigin);
        }

        if (parts[2] === 'threads' && parts[3] && parts[4] === 'messages') {
          const thread = await env.DB.prepare('SELECT id FROM threads WHERE id = ?').bind(parts[3]).first();
          if (!thread) return json({ error: '会话不存在' }, 404, corsOrigin);

          if (request.method === 'GET') {
            const { results } = await env.DB.prepare(
              'SELECT id, sender, body, created_at FROM messages WHERE thread_id = ? ORDER BY id ASC LIMIT 500'
            ).bind(parts[3]).all();
            await env.DB.prepare('UPDATE threads SET owner_read_at = ? WHERE id = ?').bind(now, parts[3]).run();
            return json({ messages: results }, 200, corsOrigin);
          }

          if (request.method === 'POST') {
            const body = await request.json().catch(() => ({}));
            const text = String(body.body || '').trim().slice(0, 1000);
            if (!text) return json({ error: '消息不能为空' }, 400, corsOrigin);
            await env.DB.batch([
              env.DB.prepare('INSERT INTO messages (thread_id, sender, body, created_at) VALUES (?, ?, ?, ?)')
                .bind(parts[3], 'owner', text, now),
              env.DB.prepare('UPDATE threads SET updated_at = ?, owner_read_at = ? WHERE id = ?')
                .bind(now, now, parts[3])
            ]);
            return json({ ok: true, createdAt: now }, 201, corsOrigin);
          }
        }
      }

      return json({ error: 'Not found' }, 404, corsOrigin);
    } catch (err) {
      return json({ error: '服务器错误' }, 500, corsOrigin);
    }
  }
};
