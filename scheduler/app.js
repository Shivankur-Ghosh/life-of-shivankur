const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const PLATFORMS = ['Instagram', 'YouTube', 'LinkedIn', 'X', 'Facebook', 'TikTok'];
const FORMATS = ['Story', 'Reel', 'YouTube video', 'Short'];
const STATUSES = [['idea','Idea'],['draft','Draft'],['ready','Ready to schedule'],['scheduled','Scheduled'],['published','Published']];
const DEFAULT_REMINDERS = { day: true, hour: true, now: true, followup: true };
let user = null;
let posts = [];
let tab = 'today';
let authMode = 'register';
let month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedDay = new Date();
let libraryFilter = 'all';
let reminderTimer = null;
let toastTimer = null;
let assistantConversationId = null;
let assistantConversations = [];
let assistantMessages = [];
let assistantAIReady = null;
let assistantSending = false;
let assistantPendingText = '';
let assistantVoiceOutput = false;
let assistantSpeechRecognition = null;

let clerk = null;
let clerkLoadPromise = null;
let authStep = 'credentials';
let jwksWarning = false;

async function api(path, options = {}) {
  const token = clerk?.session ? await clerk.session.getToken() : null;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(path, {
    ...options,
    credentials: 'same-origin',
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
function clerkError(error) {
  return error?.errors?.map((item) => item.longMessage || item.message).filter(Boolean).join(' ') || error?.message || 'Authentication failed. Please try again.';
}
async function loadClerk() {
  if (clerk) return clerk;
  if (clerkLoadPromise) return clerkLoadPromise;
  clerkLoadPromise = (async () => {
    const response = await fetch('/api/config', { cache: 'no-store' });
    const config = await response.json().catch(() => ({}));
    if (!response.ok || !config.publishableKey) throw new Error(config.error || 'Clerk is not configured for this deployment yet.');
    const encoded = config.publishableKey.split('_')[2];
    if (!encoded) throw new Error('The Clerk publishable key is invalid.');
    const frontendApi = atob(encoded).replace(/\$/, '');
    if (!/^[a-z0-9.-]+$/i.test(frontendApi)) throw new Error('The Clerk Frontend API domain is invalid.');
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://' + frontendApi + '/npm/@clerk/clerk-js@6/dist/clerk.browser.js';
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.setAttribute('data-clerk-publishable-key', config.publishableKey);
      script.onload = resolve;
      script.onerror = () => reject(new Error('Could not load Clerk. Check the Clerk Frontend API domain and network access.'));
      document.head.appendChild(script);
    });
    if (!window.Clerk) throw new Error('Clerk did not initialise.');
    await window.Clerk.load();
    clerk = window.Clerk;
    return clerk;
  })();
  try { return await clerkLoadPromise; }
  catch (error) { clerkLoadPromise = null; throw error; }
}
function setAuthError(message, target = '#authError') {
  const el = $(target);
  if (!el) return;
  el.textContent = message || '';
  el.hidden = !message;
}
async function finishAuthentication() {
  await clerk.load();
  const data = await api('/api/auth/me');
  user = data.user;
  if (!user?.email) throw new Error('Your Clerk account does not have a verified email address.');
  await loadPosts();
  showApp();
  startReminderChecks();
}
async function setClerkSession(sessionId) {
  if (!sessionId) throw new Error('Clerk did not return an active session.');
  await clerk.setActive({ session: sessionId });
  await finishAuthentication();
}
function esc(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
}
function dateLabel(value, opts = { month: 'short', day: 'numeric' }) {
  if (!value) return 'No date';
  return new Intl.DateTimeFormat('en-IN', opts).format(new Date(value));
}
function timeLabel(value) { return value ? new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(value)) : ''; }
function sameDay(a, b) { return a && b && new Date(a).toDateString() === new Date(b).toDateString(); }
function dateInput(value) {
  const d = value ? new Date(value) : new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function timeInput(value) { return value ? new Date(value).toTimeString().slice(0,5) : '19:00'; }
function labelStatus(key) { return (STATUSES.find((item) => item[0] === key) || [key,key])[1]; }
function initials(email = '') { return (email[0] || 'S').toUpperCase(); }
function platformSlug(name) { return name.toLowerCase().replace(/[^a-z]/g, ''); }
function platformsHTML(items = []) { return '<div class="platform-tags">' + items.map((p) => '<span class="platform-tag ' + platformSlug(p) + '">' + esc(p) + '</span>').join('') + '</div>'; }
function badge(status) { return '<span class="status-badge ' + esc(status) + '">' + esc(labelStatus(status)) + '</span>'; }
function showToast(message) {
  const el = $('#toast'); el.textContent = message; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}
function showAuth() { $('#authScreen').hidden = false; $('#appShell').hidden = true; }
function showApp() {
  $('#authScreen').hidden = true; $('#appShell').hidden = false;
  $('#avatarSide').textContent = initials(user.email); $('#avatarTop').textContent = initials(user.email);
  $('#profileName').textContent = user.email.split('@')[0]; $('#mobileEmail').textContent = user.email;
  render();
}
async function loadPosts() {
  const data = await api('/api/posts'); posts = data.posts || [];
  render();
}
function updateNav() {
  $$('.nav-item[data-tab],.mobile-nav-item[data-tab]').forEach((el) => el.classList.toggle('active', el.dataset.tab === tab));
  $('#crumb').textContent = tab === 'today' ? 'TODAY' : tab.toUpperCase();
  const todayCount = posts.filter((p) => p.scheduledAt && sameDay(p.scheduledAt, new Date())).length;
  $('#todayCount').textContent = todayCount; $('#todayCount').hidden = !todayCount;
}
function render() {
  updateNav();
  const page = $('#pageContent');
  if (tab === 'today') page.innerHTML = renderToday();
  if (tab === 'assistant') page.innerHTML = renderAssistant();
  if (tab === 'calendar') page.innerHTML = renderCalendar();
  if (tab === 'library') page.innerHTML = renderLibrary();
  if (tab === 'reminders') page.innerHTML = renderReminders();
  if (tab === 'settings') page.innerHTML = renderSettings();
}

function assistantTextHTML(value = '') {
  return String(value).split('**').map((part, index) => index % 2
    ? '<strong>' + esc(part) + '</strong>'
    : esc(part)).join('').replaceAll('\\n', '<br>').replaceAll('\n', '<br>');
}
function renderAssistantMessage(message) {
  const isAssistant = message.role === 'assistant';
  const links = (message.links || []).filter((link) => link.url && String(link.url).startsWith('https://'));
  return '<article class="assistant-message ' + (isAssistant ? 'assistant' : 'user') + '">' +
    (isAssistant ? '<div class="assistant-message-mark">B</div>' : '') +
    '<div class="assistant-message-body"><div class="assistant-message-meta">' + (isAssistant ? 'BLAZE' : 'YOU') + '</div>' +
    '<div class="assistant-bubble">' + assistantTextHTML(message.content || '') + '</div>' +
    (links.length ? '<div class="assistant-links">' + links.map((link) => '<a href="' + esc(link.url) + '" target="_blank" rel="noopener noreferrer">' + esc(link.title || 'Open link') + ' ↗</a>').join('') + '</div>' : '') +
    (isAssistant && assistantVoiceOutput ? '<button class="assistant-read" type="button" data-action="assistant-read" data-message="' + esc(message.content || '') + '">▶ Read aloud</button>' : '') +
    '</div></article>';
}
function renderAssistant() {
  const statusText = assistantAIReady === true
    ? 'AI model connected · browser tools online'
    : assistantAIReady === false
      ? 'Browser tools online · AI model connection pending'
      : 'Checking assistant services…';
  const history = assistantConversations.length
    ? assistantConversations.map((item) => '<button class="assistant-history-item ' + (item.id === assistantConversationId ? 'active' : '') + '" data-assistant-conversation="' + esc(item.id) + '"><span>◷</span><b>' + esc(item.title) + '</b></button>').join('')
    : '<div class="assistant-history-empty">Your conversations will appear here.</div>';
  const messages = assistantMessages.length
    ? assistantMessages.map(renderAssistantMessage).join('')
    : '<div class="assistant-welcome"><div class="assistant-orbit"><span>B</span></div><div class="section-kicker">BLAZE / YOUR PERSONAL ASSISTANT</div><h2>What are we figuring out?</h2><p>Research something, get a quick answer, work through an idea or ask for help with your creator workflow.</p><div class="assistant-capabilities"><span>✳ Research</span><span>◷ Plan</span><span>⌁ Create</span><span>↗ Explore</span></div></div>';
  return '<div class="page-title-row assistant-title-row"><div><div class="eyebrow">THE HOUSE OF DUM3 S#!T / INTELLIGENCE</div><h1>BLAZE.</h1><p>A personal assistant for the things you want to get done.</p><div class="assistant-status"><i class="' + (assistantAIReady === true ? 'ready' : '') + '"></i>' + statusText + '</div></div><button class="primary-button" data-action="assistant-new">＋ &nbsp; New chat</button></div>' +
    '<div class="assistant-layout"><aside class="panel assistant-history-panel"><div class="assistant-history-heading"><div><div class="section-kicker">YOUR SPACE</div><h2>Recent chats</h2></div><span>' + assistantConversations.length + '</span></div><div id="assistantHistory" class="assistant-history-list">' + history + '</div><div class="assistant-history-foot">Your conversations are private to your account.</div></aside>' +
    '<section class="panel assistant-chat-panel"><div class="assistant-chat-top"><div><b><span class="assistant-pulse"></span> BLAZE / ONLINE</b><small>Browser-native assistant · Manual actions only</small></div><button class="assistant-voice-toggle ' + (assistantVoiceOutput ? 'active' : '') + '" data-action="assistant-voice-output">' + (assistantVoiceOutput ? '◖ Voice replies on' : '◖ Voice replies off') + '</button></div>' +
    '<div id="assistantMessages" class="assistant-messages">' + messages + (assistantPendingText ? renderAssistantMessage({role:'user',content:assistantPendingText}) : '') + (assistantSending ? '<div class="assistant-thinking"><span></span><span></span><span></span><small>BLAZE is thinking</small></div>' : '') + '</div>' +
    '<div class="assistant-suggestion-row">' + ['Give me today’s headlines','Weather in Bengaluru','Calculate 12500 / 7','Search Wikipedia for artificial intelligence'].map((prompt) => '<button type="button" data-assistant-prompt="' + esc(prompt) + '">' + esc(prompt) + '</button>').join('') + '</div>' +
    '<form id="assistantForm" class="assistant-composer"><textarea id="assistantInput" rows="1" maxlength="4000" placeholder="Ask BLAZE anything…" required></textarea><div class="assistant-composer-actions"><span>↵ Send · Shift + ↵ New line</span><div><button class="assistant-mic" type="button" data-action="assistant-voice" title="Use voice input">♩</button><button class="primary-button assistant-send" type="submit" ' + (assistantSending ? 'disabled' : '') + '>Send ↗</button></div></div></form></section></div>' +
    (assistantAIReady === false ? '<div class="assistant-setup-note"><b>AI model setup pending.</b> BLAZE’s live browser tools are available now. Open-ended AI chat becomes available when a Workers AI binding named <code>AI</code> is connected to this Pages project.</div>' : '');
}
async function loadAssistantConversations() {
  try {
    const [status, data] = await Promise.all([
      api('/api/assistant/status'),
      api('/api/assistant/conversations'),
    ]);
    assistantAIReady = Boolean(status.ready);
    assistantConversations = data.conversations || [];
    if (!assistantConversationId && assistantConversations.length) {
      await loadAssistantConversation(assistantConversations[0].id);
    } else if (tab === 'assistant') {
      render();
    }
  } catch (error) {
    assistantAIReady = false;
    if (tab === 'assistant') render();
    console.error('Could not load BLAZE history:', error);
  }
}
async function loadAssistantConversation(id) {
  try {
    const data = await api('/api/assistant/conversations/' + encodeURIComponent(id));
    assistantConversationId = data.conversation.id;
    assistantMessages = data.messages || [];
    if (tab === 'assistant') render();
  } catch (error) {
    showToast(error.message || 'Could not open that conversation.');
  }
}
function newAssistantChat() {
  assistantConversationId = null;
  assistantMessages = [];
  assistantPendingText = '';
  assistantSending = false;
  if (tab !== 'assistant') tab = 'assistant';
  render();
  setTimeout(() => $('#assistantInput')?.focus(), 0);
}
async function sendAssistantMessage(message) {
  const clean = String(message || '').trim();
  if (!clean || assistantSending) return;
  assistantPendingText = clean;
  assistantSending = true;
  render();
  try {
    const data = await api('/api/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ conversationId: assistantConversationId, message: clean }),
    });
    assistantConversationId = data.conversationId;
    assistantAIReady = Boolean(data.aiReady);
    assistantMessages.push({ role:'user', content:clean, createdAt:new Date().toISOString() }, data.message);
    assistantConversations = await api('/api/assistant/conversations').then((result) => result.conversations || []);
    if (assistantVoiceOutput && data.message?.content) speakAssistant(data.message.content);
  } catch (error) {
    assistantMessages.push({ role:'user', content:clean }, { role:'assistant', content:error.message || 'Something went wrong. Please try again.' });
  } finally {
    assistantPendingText = '';
    assistantSending = false;
    render();
    const box = $('#assistantMessages');
    if (box) box.scrollTop = box.scrollHeight;
  }
}
function speakAssistant(message) {
  if (!('speechSynthesis' in window)) {
    showToast('Speech output is not supported in this browser.');
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(String(message || '').slice(0, 4000));
  utterance.rate = 1;
  window.speechSynthesis.speak(utterance);
}
function startAssistantVoiceInput() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    showToast('Voice input is not supported in this browser. Try Chrome or Safari.');
    return;
  }
  if (assistantSpeechRecognition) {
    assistantSpeechRecognition.stop();
    assistantSpeechRecognition = null;
    return;
  }
  const recognition = new Recognition();
  assistantSpeechRecognition = recognition;
  recognition.lang = 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    const input = $('#assistantInput');
    if (input) {
      input.value = transcript;
      input.focus();
    }
    showToast('Voice captured. Review it, then send.');
  };
  recognition.onerror = () => showToast('Voice input could not start. Check microphone permission.');
  recognition.onend = () => { assistantSpeechRecognition = null; };
  try { recognition.start(); showToast('Listening… speak now.'); }
  catch { assistantSpeechRecognition = null; showToast('Could not start voice input.'); }
}

function upcomingPosts() {
  return posts.filter((p) => p.status === 'scheduled' && p.scheduledAt && new Date(p.scheduledAt) >= new Date()).sort((a,b) => new Date(a.scheduledAt)-new Date(b.scheduledAt));
}
function renderStat(label, value, note, icon, accent = '') {
  return '<div class="stat-card ' + accent + '"><div class="stat-top"><span>' + label + '</span><i>' + icon + '</i></div><div class="stat-value">' + String(value).padStart(2,'0') + '</div><div class="stat-note">' + note + '</div></div>';
}
function renderToday() {
  const hr = new Date().getHours(); const greeting = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const name = user.email.split('@')[0].replace(/[._-]/g, ' ');
  const today = posts.filter((p) => p.scheduledAt && sameDay(p.scheduledAt, new Date())).sort((a,b) => new Date(a.scheduledAt)-new Date(b.scheduledAt));
  const scheduled = posts.filter((p) => p.status === 'scheduled');
  const ready = posts.filter((p) => p.status === 'ready');
  const published = posts.filter((p) => p.status === 'published');
  const unfinished = posts.filter((p) => ['idea','draft'].includes(p.status));
  const next = upcomingPosts()[0];
  return '<div class="welcome-row"><div><div class="eyebrow">' + dateLabel(new Date(), {weekday:'long',month:'long',day:'numeric'}).toUpperCase() + '</div><h1>' + greeting + ', ' + esc(name) + '.</h1><p>Here is what your content practice looks like today.</p></div><button class="primary-button desktop-new" data-action="new">＋ &nbsp; Create content</button></div>' +
    '<div class="stat-grid">' + renderStat('ON THE CALENDAR', scheduled.length, 'Scheduled to go live', '▤', 'lime') + renderStat('READY TO MOVE', ready.length, 'Ready for a time slot', '↗') + renderStat('PUBLISHED', published.length, 'Marked as live', '✓') + renderStat('IN THE WORKS', unfinished.length, 'Ideas and drafts', '✳') + '</div>' +
    '<div class="dashboard-grid"><section class="panel agenda-panel"><div class="panel-heading"><div><div class="section-kicker">YOUR DAY</div><h2>Today’s agenda</h2></div><span class="panel-date">' + dateLabel(new Date()) + '</span></div>' +
    (today.length ? '<div class="agenda-list">' + today.map(renderAgendaItem).join('') + '</div>' : emptyInline('Nothing scheduled for today.','Give an idea a date, or leave the day open.','Plan something')) +
    '</section><section class="panel next-panel"><div class="panel-heading"><div><div class="section-kicker">COMING UP</div><h2>Next in line</h2></div><span class="tiny-arrow">↗</span></div>' +
    (next ? '<div class="next-card"><div class="next-date"><b>' + dateLabel(next.scheduledAt,{day:'2-digit'}) + '</b><span>' + dateLabel(next.scheduledAt,{month:'short'}).toUpperCase() + '</span></div><div class="next-info"><strong>' + esc(next.title) + '</strong><span>' + timeLabel(next.scheduledAt) + ' · ' + esc(next.platforms.join(', ')) + '</span><div class="next-format">' + esc(next.format) + '</div></div><button class="icon-button" data-edit="' + next.id + '">→</button></div>' : emptyInline('Your next slot is open.','Schedule a post to see it here.','Add a post')) +
    '<div class="next-divider"></div><button class="text-link" data-tab="calendar">Open content calendar →</button></section></div>' +
    '<section class="panel upcoming-panel"><div class="panel-heading"><div><div class="section-kicker">THE QUEUE</div><h2>Coming up next</h2></div><button class="text-link" data-tab="library">View library →</button></div>' +
    (upcomingPosts().length ? '<div class="queue-grid">' + upcomingPosts().slice(0,3).map(renderPostCard).join('') + '</div>' : emptyInline('No upcoming posts yet.','Move a ready draft onto the calendar when you’re set.','Create your first post')) + '</section>' +
    '<div class="bottom-note"><span class="note-mark">↗</span><span>Plan here. Publish yourself. <b>Always in control.</b></span><span class="note-right">DUM3 S#!T / 001</span></div>';
}
function emptyInline(title, copy, action) {
  return '<div class="empty-inline"><div class="empty-symbol">＋</div><div><b>' + title + '</b><span>' + copy + '</span></div><button data-action="new">' + action + ' →</button></div>';
}
function renderAgendaItem(post) {
  const actions = post.status === 'scheduled' ? '<div class="post-row-actions"><button data-open-platform="' + post.id + '">Open platform ↗</button><button data-publish="' + post.id + '">Mark live ✓</button></div>' : '';
  return '<div class="post-row"><div class="post-time"><b>' + timeLabel(post.scheduledAt) + '</b><span>' + esc(post.format) + '</span></div><div class="post-row-main"><b>' + esc(post.title) + '</b>' + platformsHTML(post.platforms) + '</div>' + badge(post.status) + actions + '<button class="row-action" data-edit="' + post.id + '">•••</button></div>';
}
function renderPostCard(post) {
  return '<article class="post-card"><div class="post-card-top"><span class="format-chip">' + esc(post.format) + '</span><button class="icon-button subtle" data-edit="' + post.id + '">•••</button></div><h3>' + esc(post.title) + '</h3>' + platformsHTML(post.platforms) + '<div class="post-card-footer"><span>◷ ' + dateLabel(post.scheduledAt,{weekday:'short',month:'short',day:'numeric'}) + ' · ' + timeLabel(post.scheduledAt) + '</span><button data-open-platform="' + post.id + '">Open ↗</button><button data-publish="' + post.id + '">Mark live ✓</button></div></article>';
}
function renderCalendar() {
  const days = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const offset = (new Date(month.getFullYear(),month.getMonth(),1).getDay()+6)%7;
  const count = Math.ceil((offset+days)/7)*7;
  let cells = '';
  for (let i=0;i<count;i++) {
    const num=i-offset+1;
    if (num<1||num>days) { cells += '<button class="calendar-cell blank" disabled></button>'; continue; }
    const d = new Date(month.getFullYear(),month.getMonth(),num);
    const dp = posts.filter((p)=>p.scheduledAt&&sameDay(p.scheduledAt,d));
    cells += '<button class="calendar-cell ' + (sameDay(d,selectedDay)?'selected ':'') + (sameDay(d,new Date())?'today':'') + '" data-day="' + dateInput(d) + '"><span class="cell-day">' + num + '</span><span class="cell-dots">' + dp.slice(0,3).map((p)=>'<i class="' + p.status + '"></i>').join('') + '</span>' + (dp.length?'<small>'+dp.length+' '+(dp.length===1?'post':'posts')+'</small>':'') + '</button>';
  }
  const dayPosts = posts.filter((p)=>p.scheduledAt&&sameDay(p.scheduledAt,selectedDay)).sort((a,b)=>new Date(a.scheduledAt)-new Date(b.scheduledAt));
  return '<div class="page-title-row"><div><div class="eyebrow">PLAN AHEAD</div><h1>Content calendar</h1><p>Give every idea a place to land.</p></div><button class="primary-button desktop-new" data-action="new">＋ &nbsp; Add to calendar</button></div>' +
    '<div class="calendar-layout"><section class="panel month-panel"><div class="month-heading"><div><div class="section-kicker">MONTH VIEW</div><h2>' + dateLabel(month,{month:'long',year:'numeric'}) + '</h2></div><div class="month-controls"><button class="icon-button" data-month="-1">‹</button><button class="today-shortcut" data-month="today">Today</button><button class="icon-button" data-month="1">›</button></div></div>' +
    '<div class="calendar-grid weekday-row">' + ['MON','TUE','WED','THU','FRI','SAT','SUN'].map((d)=>'<span>'+d+'</span>').join('') + '</div><div class="calendar-grid date-grid">' + cells + '</div><div class="calendar-legend"><span><i class="legend-dot scheduled"></i> Scheduled</span><span><i class="legend-dot published"></i> Published</span></div></section>' +
    '<section class="panel selected-day-panel"><div class="section-kicker">SELECTED DAY</div><h2>' + dateLabel(selectedDay,{weekday:'long',month:'long',day:'numeric'}) + '</h2><div class="day-count">' + dayPosts.length + ' ' + (dayPosts.length===1?'item':'items') + ' planned</div>' +
    (dayPosts.length ? '<div class="day-list">' + dayPosts.map((p)=>'<div class="day-item"><div class="day-time">'+timeLabel(p.scheduledAt)+'</div><div class="day-content"><b>'+esc(p.title)+'</b><span>'+esc(p.format)+' · '+esc(p.platforms.join(', '))+'</span>'+badge(p.status)+'</div>'+(p.status==='scheduled'?'<button class="day-publish" data-open-platform="'+p.id+'">Open ↗</button><button class="day-publish" data-publish="'+p.id+'">Live ✓</button>':'')+'<button class="icon-button" data-edit="'+p.id+'">→</button></div>').join('') + '</div>' : '<div class="day-empty"><span class="day-empty-icon">▤</span><b>A clear day.</b><span>Nothing planned here yet.</span><button class="text-link" data-action="new">Add content →</button></div>') +
    '<button class="outline-button full-button" data-action="new">＋ &nbsp; Plan for this day</button></section></div>';
}
function renderLibrary() {
  const q = ($('#librarySearch')?.value || '').toLowerCase();
  const filters = [['all','All'],['idea','Ideas'],['draft','Drafts'],['ready','Ready'],['scheduled','Scheduled'],['published','Published']];
  const list = posts.filter((p)=>(libraryFilter==='all'||p.status===libraryFilter)&&[p.title,p.caption,p.hashtags,(p.platforms||[]).join(' ')].join(' ').toLowerCase().includes(q)).sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt));
  return '<div class="page-title-row"><div><div class="eyebrow">YOUR WORK, IN ONE PLACE</div><h1>Content library</h1><p>Ideas, drafts, ready-to-go and everything you’ve published.</p></div><button class="primary-button desktop-new" data-action="new">＋ &nbsp; Create content</button></div>' +
    '<div class="library-toolbar"><div class="filter-tabs">' + filters.map((f)=>'<button class="'+(libraryFilter===f[0]?'active':'')+'" data-filter="'+f[0]+'">'+f[1]+' <small>'+(f[0]==='all'?posts.length:posts.filter((p)=>p.status===f[0]).length)+'</small></button>').join('') + '</div><label class="search-box">⌕ <input id="librarySearch" placeholder="Search content" value="'+esc(q)+'"><kbd>⌘ K</kbd></label></div>' +
    (list.length ? '<div class="library-list">' + list.map((p)=>'<article class="library-row"><div class="library-date">'+(p.scheduledAt?'<b>'+dateLabel(p.scheduledAt,{day:'2-digit'})+'</b><span>'+dateLabel(p.scheduledAt,{month:'short'}).toUpperCase()+'</span>':'<span>✳</span>')+'</div><div class="library-main"><div class="library-title-line"><h3>'+esc(p.title)+'</h3>'+badge(p.status)+'</div><div class="library-meta"><span>'+esc(p.format)+'</span><span>·</span><span>'+(p.scheduledAt?dateLabel(p.scheduledAt,{weekday:'short',month:'short',day:'numeric'})+' at '+timeLabel(p.scheduledAt):'No publishing date')+'</span></div>'+platformsHTML(p.platforms)+'</div><div class="library-actions">'+(p.status==='scheduled'?'<button class="icon-button" data-open-platform="'+p.id+'" title="Open platform">↗</button><button class="icon-button" data-publish="'+p.id+'" title="Mark published">✓</button>':'')+'<button class="icon-button" data-edit="'+p.id+'">✎</button><button class="icon-button danger" data-delete="'+p.id+'">×</button></div></article>').join('') + '</div>' : '<div class="empty-library"><div class="empty-symbol large">▧</div><h2>'+(q?'No matches found.':'Nothing here yet.')+'</h2><p>'+(q?'Try a different search or status filter.':'Start with an idea. It does not need a publishing date yet.')+'</p>'+(q?'':'<button class="primary-button" data-action="new">＋ &nbsp; Add your first idea</button>')+'</div>');
}
function renderReminders() {
  const pending = posts.filter((p)=>p.status==='scheduled'&&p.scheduledAt).sort((a,b)=>new Date(a.scheduledAt)-new Date(b.scheduledAt));
  const permission = ('Notification' in window) ? Notification.permission : 'unsupported';
  return '<div class="page-title-row"><div><div class="eyebrow">DON’T LET IT SLIP</div><h1>Reminder centre</h1><p>Stay close to the plan without handing over the publish button.</p></div>'+(permission==='granted'?'':'<button class="primary-button desktop-new" data-action="enable-notifications">◷ &nbsp; Enable notifications</button>')+'</div>' +
    '<div class="permission-banner '+(permission==='granted'?'enabled':'')+'"><div class="permission-icon">◷</div><div><b>'+(permission==='granted'?'Notifications are enabled on this device.':'Turn on notifications for your reminders.')+'</b><span>'+(permission==='granted'?'Reminders can appear while DUM3 S#!T is open. Background delivery is not yet configured.':'Allow notifications in your browser, then keep this app open for scheduled reminder checks.')+'</span></div>'+(permission==='granted'?'':'<button class="outline-button" data-action="enable-notifications">Enable</button>')+'</div>' +
    '<div class="reminder-grid"><section class="panel reminder-how"><div class="section-kicker">YOUR REMINDER RHYTHM</div><h2>Four gentle nudges.</h2><p>Each scheduled item can use all four reminders. Switch any of them off while editing a post.</p><div class="reminder-steps">' + [['24H','The day before','A heads-up for tomorrow.'],['01H','One hour out','Time to get ready.'],['NOW','At publishing time','Open the platform and publish.'],['+30M','A follow-up','Check in if it is still unpublished.']].map((r)=>'<div class="reminder-step"><span>'+r[0]+'</span><div><b>'+r[1]+'</b><small>'+r[2]+'</small></div><i>✓</i></div>').join('') + '</div></section>' +
    '<section class="panel reminder-upcoming"><div class="section-kicker">SCHEDULED CONTENT</div><h2>Upcoming reminders</h2>' + (pending.length?'<div class="upcoming-reminder-list">'+pending.slice(0,8).map((p)=>'<button class="upcoming-reminder" data-edit="'+p.id+'"><span class="mini-date"><b>'+dateLabel(p.scheduledAt,{day:'2-digit'})+'</b><small>'+dateLabel(p.scheduledAt,{month:'short'}).toUpperCase()+'</small></span><span><b>'+esc(p.title)+'</b><small>'+timeLabel(p.scheduledAt)+' · '+esc(p.platforms.join(', '))+'</small></span><i>›</i></button>').join('')+'</div>':'<div class="day-empty"><span class="day-empty-icon">◷</span><b>No reminders queued.</b><span>Schedule a post and it will appear here.</span><button class="text-link" data-tab="library">Go to your library →</button></div>') + '</section></div>' +
    '<div class="reminder-footnote">ⓘ On iPhone, install DUM3 S#!T using Safari → Share → Add to Home Screen, then allow notifications. Scheduled reminders currently require the app to be open; server-backed push delivery is a follow-on integration.</div>';
}
function applyTheme(theme) {
  const allowed = ['obsidian', 'silver', 'paper'];
  const selected = allowed.includes(theme) ? theme : 'obsidian';
  document.documentElement.dataset.theme = selected;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = selected === 'paper' ? '#f1eee6' : selected === 'silver' ? '#090a0b' : '#111310';
  try { localStorage.setItem('dums-theme', selected); } catch {}
  $('.theme-option').forEach((button) => {
    const active = button.dataset.themeChoice === selected;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}
function renderSettings() {
  const permission = ('Notification' in window) ? Notification.permission : 'unsupported';
  const currentTheme = document.documentElement.dataset.theme || 'obsidian';
  const themeChoices = [
    { id:'obsidian', name:'Obsidian', note:'Graphite · electric lime' },
    { id:'silver', name:'Silver', note:'Black · silver' },
    { id:'paper', name:'Paper', note:'Warm light · ink' },
  ];
  return '<div class="page-title-row"><div><div class="eyebrow">YOUR SPACE</div><h1>Settings</h1><p>Make the workspace feel like yours.</p></div></div>' +
    '<div class="settings-grid"><section class="panel settings-panel"><div class="section-kicker">ACCOUNT</div><h2>Your workspace</h2><div class="account-card"><div class="avatar large-avatar">'+initials(user.email)+'</div><div><b>'+esc(user.email)+'</b><small>Personal account · Cloud saved</small></div><i>✓</i></div><div class="settings-row"><div><b>Account storage</b><span>Your content is stored against this account.</span></div><em>Cloudflare D1</em></div><div class="settings-row"><div><b>Sign out</b><span>Sign out of DUM3 S#!T on this device.</span></div><button class="outline-button" data-action="signout">↗ &nbsp; Sign out</button></div></section>' +
    '<section class="panel settings-panel"><div class="section-kicker">DEVICE & NOTIFICATIONS</div><h2>Keep in the loop.</h2><div class="settings-row"><div><b>Browser notifications</b><span>'+(permission==='granted'?'Permission granted on this device.':permission==='denied'?'Blocked in browser settings.':'Not enabled yet.')+'</span></div><em class="permission-state '+permission+'">'+(permission==='granted'?'Enabled':permission==='denied'?'Blocked':'Off')+'</em></div>'+(permission==='granted'?'':'<button class="outline-button" data-action="enable-notifications">◷ &nbsp; Enable notifications</button>')+'<div class="settings-row"><div><b>Install on iPhone</b><span>Add DUM3 S#!T to your Home Screen for an app-like experience.</span></div><button class="outline-button" data-action="install-help">How to install →</button></div><div id="installHelp" class="install-instructions" hidden><b>On your iPhone</b><ol><li>Open this site in Safari.</li><li>Tap the Share icon.</li><li>Choose “Add to Home Screen”.</li><li>Open DUM3 S#!T from your Home Screen and enable notifications.</li></ol></div></section>' +
    '<section class="panel theme-panel"><div class="section-kicker">APPEARANCE</div><h2>Choose your atmosphere.</h2><p class="theme-intro">Switch the look of DUM3 S#!T. Your preference is remembered on this device.</p><div class="theme-options">' +
    themeChoices.map((theme)=>'<button class="theme-option '+(currentTheme===theme.id?'active':'')+'" data-theme-choice="'+theme.id+'" aria-pressed="'+(currentTheme===theme.id)+'"><span class="theme-preview '+theme.id+'"><i></i><i></i><i></i><b></b></span><span class="theme-option-copy"><strong>'+theme.name+'</strong><small>'+theme.note+'</small></span><span class="theme-check">✓</span></button>').join('') +
    '</div></section></div>' +
    '<div class="settings-disclaimer">◈ DUM3 S#!T never publishes automatically. Your reminders prompt you to open each platform and post yourself.</div>';
}

async function signOut(){
  try { if (clerk) await clerk.signOut(); } catch (error) { console.error('Clerk sign-out failed', error); }
  user=null; posts=[]; clearInterval(reminderTimer); showAuth();
}

// Authentication — Clerk owns credentials, verification and sessions.
$('#authSwitch').addEventListener('click',()=>{
  authMode=authMode==='register'?'login':'register';
  authStep='credentials';
  $('#authKicker').textContent=authMode==='register'?'START YOUR WORKSPACE':'GOOD TO HAVE YOU BACK';
  $('#authTitle').textContent=authMode==='register'?'Create your account.':'Sign in.';
  $('#authSubtitle').textContent=authMode==='register'?'Your ideas, drafts and publishing calendar in one place.':'Pick up where you left off.';
  $('#authSwitchText').textContent=authMode==='register'?'Already have an account?':'New to DUM3 S#!T?';
  $('#authSwitch').textContent=authMode==='register'?'Sign in':'Create an account';
  $('#confirmPasswordWrap').hidden=authMode!=='register';
  $('#authPassword').minLength=authMode==='register'?12:1;
  $('#authPassword').autocomplete=authMode==='register'?'new-password':'current-password';
  $('#authPassword').placeholder=authMode==='register'?'At least 12 characters':'Your password';
  $('#authPassword').value='';
  $('#authConfirmPassword').value='';
  $('#authForm').hidden=false;
  $('#authCodeForm').hidden=true;
  $('#authDivider').hidden=false;
  $('#authSocial').hidden=false;
  $('#authSubmit').disabled=false;
  $('#authSubmit').innerHTML=(authMode==='register'?'Create workspace':'Sign in')+' <span>↗</span>';
  setAuthError('');
  setAuthError('', '#authCodeError');
});
$('[data-password-toggle]').forEach((button)=>{
  button.addEventListener('click',()=>{
    const input=$('#'+button.dataset.passwordToggle);
    const showing=input.type==='text';
    input.type=showing?'password':'text';
    button.textContent=showing?'Show':'Hide';
    button.setAttribute('aria-label',showing?'Show password':'Hide password');
  });
});
$('#authForm').addEventListener('submit',async(event)=>{
  event.preventDefault();
  setAuthError('');
  const emailAddress=$('#authEmail').value.trim();
  const password=$('#authPassword').value;
  const button=$('#authSubmit');
  button.disabled=true;
  button.textContent=authMode==='register'?'Creating account…':'Signing in…';
  try{
    await loadClerk();
    if(authMode==='register'){
      const confirmPassword=$('#authConfirmPassword').value;
      if(password.length<12) throw new Error('Use a password with at least 12 characters.');
      if(password!==confirmPassword) throw new Error('Your passwords do not match. Re-enter your password.');
      await clerk.client.signUp.create({emailAddress,password});
      await clerk.client.signUp.prepareEmailAddressVerification({strategy:'email_code'});
      authStep='verify-signup';
      $('#authForm').hidden=true;
      $('#authCodeForm').hidden=false;
      $('#authDivider').hidden=true;
      $('#authSocial').hidden=true;
      $('#authTitle').textContent='Verify your email.';
      $('#authSubtitle').textContent='A one-time verification code is on its way to '+emailAddress+'.';
      $('#authVerify').textContent='Verify email ↗';
      $('#authCode').focus();
      return;
    }
    const attempt=await clerk.client.signIn.create({identifier:emailAddress,password});
    if(attempt.status==='complete'){
      await setClerkSession(attempt.createdSessionId);
    }else if(attempt.status==='needs_second_factor'){
      const emailFactor=attempt.supportedSecondFactors?.find((factor)=>factor.strategy==='email_code');
      if(!emailFactor) throw new Error('This account requires another verification method. Enable an available second factor in Clerk.');
      await clerk.client.signIn.prepareSecondFactor({strategy:'email_code',emailAddressId:emailFactor.emailAddressId});
      authStep='verify-signin';
      $('#authForm').hidden=true;
      $('#authCodeForm').hidden=false;
      $('#authDivider').hidden=true;
      $('#authSocial').hidden=true;
      $('#authTitle').textContent='Check your email.';
      $('#authSubtitle').textContent='Enter the verification code sent to '+emailAddress+'.';
      $('#authVerify').textContent='Confirm sign in ↗';
      $('#authCode').focus();
    }else{
      throw new Error('Your sign-in needs an additional step. Check your Clerk authentication settings.');
    }
  }catch(error){setAuthError(clerkError(error));}
  finally{
    button.disabled=false;
    if(!$('#authForm').hidden) button.innerHTML=(authMode==='register'?'Create workspace':'Sign in')+' <span>↗</span>';
  }
});
$('#authCodeForm').addEventListener('submit',async(event)=>{
  event.preventDefault();
  setAuthError('', '#authCodeError');
  const button=$('#authVerify');
  button.disabled=true;button.textContent='Verifying…';
  try{
    await loadClerk();
    const code=$('#authCode').value.trim();
    const attempt=authStep==='verify-signup'
      ? await clerk.client.signUp.attemptEmailAddressVerification({code})
      : await clerk.client.signIn.attemptSecondFactor({strategy:'email_code',code});
    if(attempt.status!=='complete') throw new Error('Verification is not complete yet. Check the code and try again.');
    await setClerkSession(attempt.createdSessionId);
  }catch(error){setAuthError(clerkError(error),'#authCodeError');}
  finally{button.disabled=false;button.textContent=authStep==='verify-signup'?'Verify email ↗':'Confirm sign in ↗';}
});
$('#authResend').addEventListener('click',async()=>{
  try{
    await loadClerk();
    if(authStep==='verify-signup') await clerk.client.signUp.prepareEmailAddressVerification({strategy:'email_code'});
    else if(authStep==='verify-signin'){
      const factor=clerk.client.signIn.supportedSecondFactors?.find((item)=>item.strategy==='email_code');
      if(factor) await clerk.client.signIn.prepareSecondFactor({strategy:'email_code',emailAddressId:factor.emailAddressId});
    }
    setAuthError('A new code has been sent.','#authCodeError');
  }catch(error){setAuthError(clerkError(error),'#authCodeError');}
});
$('[data-oauth]').forEach((button)=>{
  button.addEventListener('click',async()=>{
    setAuthError('');
    try{
      await loadClerk();
      await clerk.client.signIn.authenticateWithRedirect({
        strategy:button.dataset.oauth,
        redirectUrl:window.location.origin+'/sso-callback',
        redirectUrlComplete:window.location.origin+'/',
      });
    }catch(error){setAuthError(clerkError(error));}
  });
});

// Global app interactions
$('#appShell').addEventListener('click',async(event)=>{
  const themeButton=event.target.closest('[data-theme-choice]');
  if(themeButton){applyTheme(themeButton.dataset.themeChoice);showToast('Theme changed to '+themeButton.querySelector('strong').textContent+'.');render();return;}
  const tabButton=event.target.closest('[data-tab]');
  if(tabButton){tab=tabButton.dataset.tab;render();if(tab==='assistant'&&!assistantAIReady&&assistantConversations.length===0)loadAssistantConversations();return;}
  const conversationButton=event.target.closest('[data-assistant-conversation]');
  if(conversationButton){loadAssistantConversation(conversationButton.dataset.assistantConversation);return;}
  const promptButton=event.target.closest('[data-assistant-prompt]');
  if(promptButton){const input=$('#assistantInput');if(input){input.value=promptButton.dataset.assistantPrompt;input.focus();}return;}
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(action==='new'){openComposer();return;}
  if(action==='assistant-new'){newAssistantChat();return;}
  if(action==='assistant-voice'){startAssistantVoiceInput();return;}
  if(action==='assistant-voice-output'){assistantVoiceOutput=!assistantVoiceOutput;render();return;}
  if(action==='assistant-read'){speakAssistant(event.target.closest('[data-message]')?.dataset.message || '');return;}
  if(action==='signout'){signOut();return;}
  if(action==='profile'){$('#profileMenu').hidden=!$('#profileMenu').hidden;$('#mobileProfileMenu').hidden=!$('#mobileProfileMenu').hidden;return;}
  if(action==='enable-notifications'){enableNotifications();return;}
  if(action==='install-help'){const help=$('#installHelp');if(help)help.hidden=!help.hidden;return;}
  if(action==='close-modal'){closeModal();return;}
  if(action==='dismiss-modal'&&event.target.classList.contains('modal-backdrop')){closeModal();return;}
  const edit=event.target.closest('[data-edit]');if(edit){editPost(edit.dataset.edit);return;}
  const del=event.target.closest('[data-delete]');if(del){deletePost(del.dataset.delete);return;}
  const publish=event.target.closest('[data-publish]');if(publish){markPublished(publish.dataset.publish);return;}
  const open=event.target.closest('[data-open-platform]');if(open){openPlatform(open.dataset.openPlatform);return;}
  const day=event.target.closest('[data-day]');if(day){selectedDay=new Date(day.dataset.day+'T12:00:00');render();return;}
  const m=event.target.closest('[data-month]');if(m){if(m.dataset.month==='today'){month=new Date(new Date().getFullYear(),new Date().getMonth(),1);selectedDay=new Date();}else month=new Date(month.getFullYear(),month.getMonth()+Number(m.dataset.month),1);render();return;}
  const filter=event.target.closest('[data-filter]');if(filter){libraryFilter=filter.dataset.filter;render();return;}
});
$('#appShell').addEventListener('submit',(event)=>{
  if(event.target?.id!=='assistantForm') return;
  event.preventDefault();
  const input=$('#assistantInput');
  const message=input?.value || '';
  if(input) input.value='';
  sendAssistantMessage(message);
});
$('#appShell').addEventListener('input',(event)=>{
  if(event.target.id==='librarySearch'){
    const cursor=event.target.selectionStart;const value=event.target.value;const page=$('#pageContent');
    const old=value.toLowerCase();
    const items=posts.filter((p)=>(libraryFilter==='all'||p.status===libraryFilter)&&[p.title,p.caption,p.hashtags,p.platforms.join(' ')].join(' ').toLowerCase().includes(old)).sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt));
    const container=$('.library-list',page);
    if(container){container.innerHTML=items.map((p)=>'<article class="library-row"><div class="library-date">'+(p.scheduledAt?'<b>'+dateLabel(p.scheduledAt,{day:'2-digit'})+'</b><span>'+dateLabel(p.scheduledAt,{month:'short'}).toUpperCase()+'</span>':'<span>✳</span>')+'</div><div class="library-main"><div class="library-title-line"><h3>'+esc(p.title)+'</h3>'+badge(p.status)+'</div><div class="library-meta"><span>'+esc(p.format)+'</span><span>·</span><span>'+(p.scheduledAt?dateLabel(p.scheduledAt,{weekday:'short',month:'short',day:'numeric'})+' at '+timeLabel(p.scheduledAt):'No publishing date')+'</span></div>'+platformsHTML(p.platforms)+'</div><div class="library-actions">'+(p.status==='scheduled'?'<button class="icon-button" data-open-platform="'+p.id+'" title="Open platform">↗</button><button class="icon-button" data-publish="'+p.id+'" title="Mark published">✓</button>':'')+'<button class="icon-button" data-edit="'+p.id+'">✎</button><button class="icon-button danger" data-delete="'+p.id+'">×</button></div></article>').join('');}
    else if(!items.length){const empty=$('.empty-library',page);if(empty){empty.querySelector('h2').textContent='No matches found.';empty.querySelector('p').textContent='Try a different search or status filter.';}}
    event.target.setSelectionRange(cursor,cursor);
  }
});
$('#modalRoot').addEventListener('change',(event)=>{
  if(event.target.name==='status'){
    const show=event.target.value==='scheduled';$('#scheduleFields').hidden=!show;$('#reminderFields').hidden=!show;
  }
  if(event.target.name==='platforms')event.target.closest('.choice-chip').classList.toggle('selected',event.target.checked);
});
window.addEventListener('keydown',(event)=>{if((event.key==='n'||event.key==='N')&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!event.target.matches('input,textarea,select')){event.preventDefault();if(user)openComposer();}});
applyTheme((()=>{try{return localStorage.getItem('dums-theme')||'obsidian';}catch{return 'obsidian';}})());
if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{});}
(async()=>{
  try{
    await loadClerk();
    if(window.location.pathname==='/sso-callback'){
      await clerk.handleRedirectCallback();
      return;
    }
    if(clerk.isSignedIn){
      await finishAuthentication();
    }else{
      showAuth();
    }
  }catch(error){
    showAuth();
    setAuthError(error.message || 'Authentication could not be initialised.');
  }
})();
