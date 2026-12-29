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


function decodeXml(value = '') {
  return String(value).replace(/<!\\[CDATA\\[|\\]\\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
}
function calculateSafe(expression) {
  const input = String(expression).replace(/,/g, '').trim();
  const tokens = input.match(/(?:\\d+(?:\\.\\d*)?|\\.\\d+)|[()+\\-*/%^]/g) || [];
  if (!tokens.length || tokens.join('') !== input.replace(/\\s+/g, '')) throw new Error('I can calculate basic arithmetic: +, −, ×, ÷, %, powers and parentheses.');
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const primary = () => {
    if (peek() === '(') {
      take();
      const value = addSub();
      if (take() !== ')') throw new Error('Check the brackets in that expression.');
      return value;
    }
    const token = take();
    if (!token || !/^\\d/.test(token) && !/^\\.\\d/.test(token)) throw new Error('That calculation is not valid.');
    return Number(token);
  };
  const unary = () => peek() === '+' ? (take(), unary()) : peek() === '-' ? (take(), -unary()) : primary();
  const power = () => {
    const left = unary();
    if (peek() === '^') { take(); return left ** power(); }
    return left;
  };
  const multiply = () => {
    let value = power();
    while (['*','/','%'].includes(peek())) {
      const op = take(), right = power();
      if ((op === '/' || op === '%') && right === 0) throw new Error('Division by zero is undefined.');
      value = op === '*' ? value * right : op === '/' ? value / right : value % right;
    }
    return value;
  };
  const addSub = () => {
    let value = multiply();
    while (peek() === '+' || peek() === '-') {
      const op = take(), right = multiply();
      value = op === '+' ? value + right : value - right;
    }
    return value;
  };
  const result = addSub();
  if (index !== tokens.length || !Number.isFinite(result) || Math.abs(result) > 1e100) throw new Error('That calculation is outside the supported range.');
  return Number(result.toPrecision(12)).toLocaleString('en-IN', { maximumFractionDigits: 10 });
}
async function runAssistantCommand(message) {
  const text = String(message || '').trim();
  let match = text.match(/^(?:calculate|compute)\\s+(.+)$/i);
  if (!match) match = text.match(/^what is\\s+([\\d().+\\-*/%^\\s,]+)\\??$/i);
  if (match) {
    try { return { content: '**Result:** ' + calculateSafe(match[1]), links: [] }; }
    catch (error) { return { content: error.message, links: [] }; }
  }

  match = text.match(/^(?:weather|weather forecast)(?:\\s+(?:in|for))?\\s+(.+)$/i);
  if (/^weather(?: forecast)?$/i.test(text)) return { content: 'Which city should I check the weather for?', links: [] };
  if (match) {
    const city = match[1].trim();
    const geoResponse = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(city) + '&count=1&language=en&format=json');
    if (!geoResponse.ok) throw new Error('The weather service is unavailable right now.');
    const geo = await geoResponse.json();
    const place = geo.results?.[0];
    if (!place) return { content: 'I couldn’t find **' + city + '**. Try a nearby city or a more specific name.', links: [] };
    const weatherResponse = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + place.latitude + '&longitude=' + place.longitude + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto');
    if (!weatherResponse.ok) throw new Error('The weather service is unavailable right now.');
    const weather = (await weatherResponse.json()).current || {};
    const descriptions = {0:'clear sky',1:'mainly clear',2:'partly cloudy',3:'overcast',45:'fog',48:'rime fog',51:'light drizzle',53:'drizzle',55:'dense drizzle',61:'light rain',63:'rain',65:'heavy rain',71:'light snow',73:'snow',75:'heavy snow',80:'rain showers',81:'moderate rain showers',82:'heavy rain showers',95:'thunderstorm',96:'thunderstorm with hail',99:'severe thunderstorm'};
    return { content: '**Weather in ' + place.name + (place.admin1 ? ', ' + place.admin1 : '') + '**\\n' + (descriptions[weather.weather_code] || 'conditions unavailable') + ', **' + weather.temperature_2m + '°C** (feels like ' + weather.apparent_temperature + '°C).\\nHumidity: ' + weather.relative_humidity_2m + '% · Wind: ' + weather.wind_speed_10m + ' km/h.', links: [{title:'Open weather map',url:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place.name)}] };
  }

  if (/^(?:news|headlines|latest news)(?:\\s+(?:in|for)\\s+india)?$/i.test(text)) {
    const response = await fetch('https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en');
    if (!response.ok) throw new Error('The news feed is unavailable right now.');
    const xml = await response.text();
    const items = [...xml.matchAll(/<item>([\\s\\S]*?)<\\/item>/g)].slice(0,6);
    const stories = items.map((item) => {
      const title = item[1].match(/<title>([\\s\\S]*?)<\\/title>/)?.[1];
      const link = item[1].match(/<link>([\\s\\S]*?)<\\/link>/)?.[1];
      return { title: decodeXml(title || ''), url: decodeXml(link || '') };
    }).filter((item) => item.title);
    return { content: stories.length ? '**Latest headlines**\\n' + stories.map((story,i)=>(i+1)+'. '+story.title).join('\\n') : 'I couldn’t retrieve headlines just now.', links: [{title:'More news',url:'https://news.google.com/?hl=en-IN&gl=IN&ceid=IN:en'}, ...stories.map((story)=>({title:story.title,url:story.url}))] };
  }

  match = text.match(/^(?:wikipedia(?:\\s+(?:search|about|for))?|tell me about|look up)\\s+(.+)$/i);
  if (!match) match = text.match(/^who is\\s+(.+)\\??$/i);
  if (match) {
    const query = match[1].trim();
    const response = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(query.replace(/\\s+/g, '_')), { headers: { Accept: 'application/json' } });
    if (response.ok) {
      const result = await response.json();
      if (result.extract) return { content: '**' + (result.title || query) + '**\\n' + result.extract, links: result.content_urls?.desktop?.page ? [{title:'Read on Wikipedia',url:result.content_urls.desktop.page}] : [] };
    }
    return { content: 'I couldn’t find a Wikipedia summary for **' + query + '**.', links: [{title:'Search Wikipedia',url:'https://en.wikipedia.org/w/index.php?search='+encodeURIComponent(query)}] };
  }

  match = text.match(/^(?:search(?:\\s+google)?\\s+for|google|look up on google)\\s+(.+)$/i);
  if (match) return { content:'Here’s a Google search for **'+match[1]+'**.', links:[{title:'Search Google',url:'https://www.google.com/search?q='+encodeURIComponent(match[1])}] };
  match = text.match(/^(?:youtube|search youtube for|play on youtube)\\s+(.+)$/i);
  if (match) return { content:'Here are YouTube results for **'+match[1]+'**.', links:[{title:'Search YouTube',url:'https://www.youtube.com/results?search_query='+encodeURIComponent(match[1])}] };
  match = text.match(/^(?:movie|film)\\s+(.+)$/i);
  if (match) return { content:'I’ve prepared an IMDb search for **'+match[1]+'**.', links:[{title:'Search IMDb',url:'https://www.imdb.com/find/?q='+encodeURIComponent(match[1])}] };

  if (/\\b(send|email)\\b/i.test(text)) return { content:'I can help write and refine an email, but sending from this platform is not connected yet. Tell me the recipient, subject and what you want to say, and I’ll prepare a draft for you to review.', links:[] };
  if (/\\b(open command prompt|open camera|open notepad|open discord|open gta|click my mouse|press enter|type into my computer)\\b/i.test(text)) return { content:'Those commands in the original BLAZE project control a local Windows desktop. DUM3 S#!T runs in a browser, so it cannot safely launch local applications or control your keyboard and mouse. I can open web services and prepare browser actions instead.', links:[] };
  if (/\\b(my ip|ip address)\\b/i.test(text)) return { content:'I don’t retrieve or display your public IP address inside the assistant. You can check it directly through a trusted IP lookup service.', links:[{title:'IP lookup',url:'https://icanhazip.com/'}] };
  return null;
}
async function generateAssistantReply(env, history) {
  if (!env.AI || typeof env.AI.run !== 'function') {
    return 'I’m BLAZE, now inside DUM3 S#!T. My browser tools are ready for calculations, weather, news headlines, Wikipedia, Google and YouTube searches.\\n\\nFor open-ended conversation and natural-language tasks, the AI model connection still needs to be enabled for this Pages project.';
  }
  const messages = [
    { role:'system', content:'You are BLAZE, the personal assistant inside DUM3 S#!T. Be useful, warm, direct and concise. You can help with research, writing, planning, explanations, calculations and creator workflows. Publishing is always manual: never claim you posted or scheduled anything unless the platform itself confirms it. You cannot control the user’s local operating system, launch desktop apps, move their mouse, or send email without an explicit connected integration. Ask one clear question when essential information is missing. Use short paragraphs.' },
    ...history.slice(-14).map((item)=>({role:item.role,content:item.content})),
  ];
  const response = await env.AI.run('@cf/google/gemma-4-26b-a4b-it', { messages, max_tokens: 900, temperature: 0.5 });
  const answer = response?.response || response?.choices?.[0]?.message?.content || response?.result?.response || response?.output_text;
  if (!answer) throw new Error('The AI model returned an empty response.');
  return String(answer).trim();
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


    if (path === '/api/assistant/status' && method === 'GET') {
      return json({ ready: Boolean(env.AI && typeof env.AI.run === 'function'), name: 'BLAZE' });
    }

    if (path === '/api/assistant/conversations' && method === 'GET') {
      const result = await env.DB.prepare(
        'SELECT id, title, created_at, updated_at FROM assistant_conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT 30'
      ).bind(user.id).all();
      return json({ conversations: (result.results || []).map((row) => ({ id: row.id, title: row.title, createdAt: row.created_at, updatedAt: row.updated_at })) });
    }

    const assistantConversationMatch = path.match(/^\/api\/assistant\/conversations\/([a-f0-9-]+)$/i);
    if (assistantConversationMatch && method === 'GET') {
      const conversationId = assistantConversationMatch[1];
      const conversation = await env.DB.prepare(
        'SELECT id, title FROM assistant_conversations WHERE id = ? AND user_id = ? LIMIT 1'
      ).bind(conversationId, user.id).first();
      if (!conversation) return json({ error: 'Conversation not found.' }, 404);
      const result = await env.DB.prepare(
        'SELECT id, role, content, metadata_json, created_at FROM assistant_messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at ASC LIMIT 100'
      ).bind(conversationId, user.id).all();
      return json({
        conversation,
        messages: (result.results || []).map((row) => ({
          id: row.id, role: row.role, content: row.content,
          links: (() => { try { return JSON.parse(row.metadata_json || '[]'); } catch { return []; } })(),
          createdAt: row.created_at,
        })),
      });
    }

    if (path === '/api/assistant/chat' && method === 'POST') {
      const body = await parseBody(request);
      const messageText = String(body?.message || '').trim();
      if (!messageText) return json({ error: 'Write a message first.' }, 400);
      if (messageText.length > 4000) return json({ error: 'Keep each message under 4,000 characters.' }, 400);
      let conversationId = String(body?.conversationId || '');
      let conversation = conversationId
        ? await env.DB.prepare('SELECT id, title FROM assistant_conversations WHERE id = ? AND user_id = ? LIMIT 1').bind(conversationId, user.id).first()
        : null;
      if (conversationId && !conversation) return json({ error: 'Conversation not found.' }, 404);
      const now = new Date().toISOString();
      if (!conversation) {
        conversationId = crypto.randomUUID();
        const title = messageText.replace(/\s+/g, ' ').slice(0, 64) || 'New conversation';
        await env.DB.prepare('INSERT INTO assistant_conversations (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
          .bind(conversationId, user.id, title, now, now).run();
      }
      const userMessageId = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO assistant_messages (id, conversation_id, user_id, role, content, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(userMessageId, conversationId, user.id, 'user', messageText, '[]', now).run();
      const contextResult = await env.DB.prepare(
        'SELECT role, content FROM assistant_messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 14'
      ).bind(conversationId, user.id).all();
      const history = (contextResult.results || []).reverse();
      const toolReply = await runAssistantCommand(messageText);
      let assistantContent;
      let links = [];
      if (toolReply) {
        assistantContent = toolReply.content;
        links = toolReply.links || [];
      } else {
        assistantContent = await generateAssistantReply(env, history);
      }
      const assistantMessageId = crypto.randomUUID();
      const assistantCreatedAt = new Date().toISOString();
      await env.DB.prepare('INSERT INTO assistant_messages (id, conversation_id, user_id, role, content, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(assistantMessageId, conversationId, user.id, 'assistant', assistantContent, JSON.stringify(links), assistantCreatedAt).run();
      await env.DB.prepare('UPDATE assistant_conversations SET updated_at = ? WHERE id = ? AND user_id = ?')
        .bind(assistantCreatedAt, conversationId, user.id).run();
      return json({
        conversationId,
        aiReady: Boolean(env.AI && typeof env.AI.run === 'function'),
        message: { id: assistantMessageId, role: 'assistant', content: assistantContent, links, createdAt: assistantCreatedAt },
      });
    }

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
