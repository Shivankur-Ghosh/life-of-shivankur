const encoder = new TextEncoder();
let jwksCache = { url: '', expiresAt: 0, keys: [] };

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}
function cleanPost(row) {
  return {
    id: row.id, title: row.title, caption: row.caption || '', hashtags: row.hashtags || '',
    platforms: JSON.parse(row.platforms || '[]'), format: row.format, scheduledAt: row.scheduled_at,
    status: row.status, reminders: JSON.parse(row.reminders || '{}'), completedAt: row.completed_at,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}
async function currentUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const now = new Date().toISOString();
  return await env.DB.prepare(
    'SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ? LIMIT 1'
  ).bind(tokenHash, now).first();
}
async function createSession(userId, env) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_SECONDS * 1000);
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).bind(await sha256(token), userId, expires.toISOString(), now.toISOString()).run();
  return token;
}
async function parseBody(request) {
  try { return await request.json(); } catch { return null; }
}
function validatePost(input) {
  if (!input || typeof input !== 'object') return 'Invalid request body.';
  if (!String(input.title || '').trim()) return 'Add a title for this content.';
  const allowedStatuses = new Set(['idea', 'draft', 'ready', 'scheduled', 'published']);
  if (!allowedStatuses.has(input.status)) return 'Choose a valid content status.';
  if (!['Story', 'Reel', 'YouTube video', 'Short'].includes(input.format)) return 'Choose a valid content format.';
  if (!Array.isArray(input.platforms) || input.platforms.length < 1 || input.platforms.length > 6) return 'Choose at least one platform.';
  const platforms = new Set(['Instagram', 'YouTube', 'LinkedIn', 'X', 'Facebook', 'TikTok']);
  if (!input.platforms.every((item) => platforms.has(item))) return 'A selected platform is not supported.';
  if (input.status === 'scheduled' && (!input.scheduledAt || Number.isNaN(Date.parse(input.scheduledAt)))) return 'Choose a valid date and time.';
  return null;
}

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: 'Database binding DB is not configured.' }, 503);
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '') || '/';
  const method = request.method.toUpperCase();

  try {
    if (path === '/api/health' && method === 'GET') return json({ ok: true, service: 'content-desk' });

    if (path === '/api/config' && method === 'GET') {
      if (!env.CLERK_PUBLISHABLE_KEY) return json({ error: 'Clerk is not configured for this deployment yet.' }, 503);
      return json({ publishableKey: env.CLERK_PUBLISHABLE_KEY });
    }

    if (path === '/api/auth/me' && method === 'GET') {
      const user = await currentUser(request, env);
      return user ? json({ user }) : json({ error: 'Please sign in to continue.' }, 401);
    }

    const user = await currentUser(request, env);
    if (!user) return json({ error: 'Please sign in to continue.' }, 401);

    if (path === '/api/posts' && method === 'GET') {
      const result = await env.DB.prepare(
        'SELECT * FROM posts WHERE user_id = ? ORDER BY CASE WHEN scheduled_at IS NULL THEN 1 ELSE 0 END, scheduled_at ASC, updated_at DESC'
      ).bind(user.id).all();
      return json({ posts: (result.results || []).map(cleanPost) });
    }

    if (path === '/api/posts' && method === 'POST') {
      const body = await parseBody(request);
      const error = validatePost(body);
      if (error) return json({ error }, 400);
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const reminders = {
        day: !body.reminders || body.reminders.day !== false,
        hour: !body.reminders || body.reminders.hour !== false,
        now: !body.reminders || body.reminders.now !== false,
        followup: !body.reminders || body.reminders.followup !== false,
      };
      await env.DB.prepare(
        'INSERT INTO posts (id, user_id, title, caption, hashtags, platforms, format, scheduled_at, status, reminders, completed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(
        id, user.id, String(body.title).trim(), String(body.caption || ''), String(body.hashtags || ''),
        JSON.stringify(body.platforms), body.format, body.scheduledAt || null, body.status,
        JSON.stringify(reminders), body.status === 'published' ? now : null, now, now,
      ).run();
      const row = await env.DB.prepare('SELECT * FROM posts WHERE id = ? AND user_id = ?').bind(id, user.id).first();
      return json({ post: cleanPost(row) }, 201);
    }

    const postMatch = path.match(/^\/api\/posts\/([a-f0-9-]+)$/i);
    if (postMatch && method === 'PUT') {
      const body = await parseBody(request);
      const error = validatePost(body);
      if (error) return json({ error }, 400);
      const id = postMatch[1];
      const existing = await env.DB.prepare('SELECT id FROM posts WHERE id = ? AND user_id = ?').bind(id, user.id).first();
      if (!existing) return json({ error: 'Content not found.' }, 404);
      const now = new Date().toISOString();
      const reminders = {
        day: !body.reminders || body.reminders.day !== false,
        hour: !body.reminders || body.reminders.hour !== false,
        now: !body.reminders || body.reminders.now !== false,
        followup: !body.reminders || body.reminders.followup !== false,
      };
      await env.DB.prepare(
        'UPDATE posts SET title = ?, caption = ?, hashtags = ?, platforms = ?, format = ?, scheduled_at = ?, status = ?, reminders = ?, completed_at = ?, updated_at = ? WHERE id = ? AND user_id = ?'
      ).bind(
        String(body.title).trim(), String(body.caption || ''), String(body.hashtags || ''),
        JSON.stringify(body.platforms), body.format, body.scheduledAt || null, body.status,
        JSON.stringify(reminders), body.status === 'published' ? (body.completedAt || now) : null, now, id, user.id,
      ).run();
      const row = await env.DB.prepare('SELECT * FROM posts WHERE id = ? AND user_id = ?').bind(id, user.id).first();
      return json({ post: cleanPost(row) });
    }

    if (postMatch && method === 'DELETE') {
      const result = await env.DB.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').bind(postMatch[1], user.id).run();
      return result.meta && result.meta.changes ? json({ ok: true }) : json({ error: 'Content not found.' }, 404);
    }

    return json({ error: 'Not found.' }, 404);
  } catch (error) {
    console.error('DUM3 S#!T API error:', error);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
}
