const encoder = new TextEncoder();
let jwksCache = { url: '', expiresAt: 0, keys: [] };

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}
function hex(bytes) {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
function base64UrlBytes(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}
function decodeJwtPart(value) {
  return JSON.parse(new TextDecoder().decode(base64UrlBytes(value)));
}
function frontendApiFromKey(publishableKey) {
  const encoded = String(publishableKey || '').split('_')[2];
  if (!encoded) throw new Error('Clerk publishable key is not configured.');
  return atob(encoded).replace(/\$$/, '');
}
async function getClerkJwks(url) {
  if (jwksCache.url === url && jwksCache.expiresAt > Date.now()) return jwksCache.keys;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Unable to retrieve Clerk signing keys.');
  const body = await response.json();
  if (!Array.isArray(body.keys) || !body.keys.length) throw new Error('Clerk signing keys are unavailable.');
  jwksCache = { url, keys: body.keys, expiresAt: Date.now() + 60 * 60 * 1000 };
  return jwksCache.keys;
}
async function verifyClerkSession(request, env) {
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : null;
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = decodeJwtPart(parts[0]);
    const claims = decodeJwtPart(parts[1]);
    if (header.alg !== 'RS256' || !header.kid || !claims.sub) return null;
    const frontendApi = frontendApiFromKey(env.CLERK_PUBLISHABLE_KEY);
    const issuer = env.CLERK_ISSUER || 'https://' + frontendApi;
    if (claims.iss !== issuer) return null;
    const now = Math.floor(Date.now() / 1000);
    if (!claims.exp || claims.exp <= now || (claims.nbf && claims.nbf > now)) return null;
    const allowedParties = String(env.CLERK_ALLOWED_ORIGINS || 'https://app.shivankurghosh.work,https://content-desk-9t5.pages.dev')
      .split(',').map((item) => item.trim()).filter(Boolean);
    if (!claims.azp || !allowedParties.includes(claims.azp)) return null;
    const jwksUrl = env.CLERK_JWKS_URL || 'https://' + frontendApi + '/.well-known/jwks.json';
    const jwk = (await getClerkJwks(jwksUrl)).find((key) => key.kid === header.kid && key.kty === 'RSA');
    if (!jwk) return null;
    const publicKey = await crypto.subtle.importKey(
      'jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'],
    );
    const signedData = encoder.encode(parts[0] + '.' + parts[1]);
    const signature = base64UrlBytes(parts[2]);
    const valid = await crypto.subtle.verify({ name: 'RSASSA-PKCS1-v1_5' }, publicKey, signature, signedData);
    if (!valid) return null;
    return { id: claims.sub, sessionId: claims.sid || null };
  } catch (error) {
    console.warn('Clerk token verification failed:', error);
    return null;
  }
}
async function syncClerkUser(clerkUserId, env) {
  const existing = await env.DB.prepare('SELECT id, email FROM users WHERE id = ? LIMIT 1').bind(clerkUserId).first();
  if (existing) return existing;
  if (!env.CLERK_SECRET_KEY) throw new Error('Clerk Secret Key is not configured on the server.');
  const response = await fetch('https://api.clerk.com/v1/users/' + encodeURIComponent(clerkUserId), {
    headers: { Authorization: 'Bearer ' + env.CLERK_SECRET_KEY, Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('Could not sync your Clerk account to the workspace.');
  const profile = await response.json();
  const primary = (profile.email_addresses || []).find((item) => item.id === profile.primary_email_address_id);
  const email = primary?.email_address || profile.email_addresses?.[0]?.email_address;
  if (!email) throw new Error('Add and verify an email address in your Clerk account before continuing.');
  // These random legacy schema values are never used to authenticate. Clerk exclusively verifies credentials.
  const now = new Date().toISOString();
  const randomHash = hex(crypto.getRandomValues(new Uint8Array(32)));
  const randomSalt = hex(crypto.getRandomValues(new Uint8Array(16)));
  await env.DB.prepare(
    'INSERT OR IGNORE INTO users (id, email, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?)'
  ).bind(clerkUserId, email, randomHash, randomSalt, now).run();
  return await env.DB.prepare('SELECT id, email FROM users WHERE id = ? LIMIT 1').bind(clerkUserId).first();
}
async function currentUser(request, env) {
  const identity = await verifyClerkSession(request, env);
  if (!identity) return null;
  return await syncClerkUser(identity.id, env);
}
function cleanPost(row) {
  return {
    id: row.id, title: row.title, caption: row.caption || '', hashtags: row.hashtags || '',
    platforms: JSON.parse(row.platforms || '[]'), format: row.format, scheduledAt: row.scheduled_at,
    status: row.status, reminders: JSON.parse(row.reminders || '{}'), completedAt: row.completed_at,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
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
    if (path === '/api/health' && method === 'GET') return json({ ok: true, service: 'dum3-shit' });

    if (path === '/api/config' && method === 'GET') {
      if (!env.CLERK_PUBLISHABLE_KEY || !env.CLERK_SECRET_KEY) {
        return json({ error: 'Clerk is not configured for this deployment yet.' }, 503);
      }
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
