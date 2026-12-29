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

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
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
  if (tab === 'calendar') page.innerHTML = renderCalendar();
  if (tab === 'library') page.innerHTML = renderLibrary();
  if (tab === 'reminders') page.innerHTML = renderReminders();
  if (tab === 'settings') page.innerHTML = renderSettings();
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
    '<div class="bottom-note"><span class="note-mark">↗</span><span>Plan here. Publish yourself. <b>Always in control.</b></span><span class="note-right">THODS / 001</span></div>';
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
    '<div class="permission-banner '+(permission==='granted'?'enabled':'')+'"><div class="permission-icon">◷</div><div><b>'+(permission==='granted'?'Notifications are enabled on this device.':'Turn on notifications for your reminders.')+'</b><span>'+(permission==='granted'?'Reminders can appear while The House of DUM3 S#!T is open. Background delivery is not yet configured.':'Allow notifications in your browser, then keep this app open for scheduled reminder checks.')+'</span></div>'+(permission==='granted'?'':'<button class="outline-button" data-action="enable-notifications">Enable</button>')+'</div>' +
    '<div class="reminder-grid"><section class="panel reminder-how"><div class="section-kicker">YOUR REMINDER RHYTHM</div><h2>Four gentle nudges.</h2><p>Each scheduled item can use all four reminders. Switch any of them off while editing a post.</p><div class="reminder-steps">' + [['24H','The day before','A heads-up for tomorrow.'],['01H','One hour out','Time to get ready.'],['NOW','At publishing time','Open the platform and publish.'],['+30M','A follow-up','Check in if it is still unpublished.']].map((r)=>'<div class="reminder-step"><span>'+r[0]+'</span><div><b>'+r[1]+'</b><small>'+r[2]+'</small></div><i>✓</i></div>').join('') + '</div></section>' +
    '<section class="panel reminder-upcoming"><div class="section-kicker">SCHEDULED CONTENT</div><h2>Upcoming reminders</h2>' + (pending.length?'<div class="upcoming-reminder-list">'+pending.slice(0,8).map((p)=>'<button class="upcoming-reminder" data-edit="'+p.id+'"><span class="mini-date"><b>'+dateLabel(p.scheduledAt,{day:'2-digit'})+'</b><small>'+dateLabel(p.scheduledAt,{month:'short'}).toUpperCase()+'</small></span><span><b>'+esc(p.title)+'</b><small>'+timeLabel(p.scheduledAt)+' · '+esc(p.platforms.join(', '))+'</small></span><i>›</i></button>').join('')+'</div>':'<div class="day-empty"><span class="day-empty-icon">◷</span><b>No reminders queued.</b><span>Schedule a post and it will appear here.</span><button class="text-link" data-tab="library">Go to your library →</button></div>') + '</section></div>' +
    '<div class="reminder-footnote">ⓘ On iPhone, install The House of DUM3 S#!T using Safari → Share → Add to Home Screen, then allow notifications. Scheduled reminders currently require the app to be open; server-backed push delivery is a follow-on integration.</div>';
}
function renderSettings() {
  const permission = ('Notification' in window) ? Notification.permission : 'unsupported';
  return '<div class="page-title-row"><div><div class="eyebrow">YOUR SPACE</div><h1>Settings</h1><p>Manage your account, device and publishing preferences.</p></div></div>' +
    '<div class="settings-grid"><section class="panel settings-panel"><div class="section-kicker">ACCOUNT</div><h2>Your workspace</h2><div class="account-card"><div class="avatar large-avatar">'+initials(user.email)+'</div><div><b>'+esc(user.email)+'</b><small>Personal account · Cloud saved</small></div><i>✓</i></div><div class="settings-row"><div><b>Account storage</b><span>Your content is stored against this account.</span></div><em>Cloudflare D1</em></div><div class="settings-row"><div><b>Sign out</b><span>Sign out of The House of DUM3 S#!T on this device.</span></div><button class="outline-button" data-action="signout">↗ &nbsp; Sign out</button></div></section>' +
    '<section class="panel settings-panel"><div class="section-kicker">DEVICE & NOTIFICATIONS</div><h2>Keep in the loop.</h2><div class="settings-row"><div><b>Browser notifications</b><span>'+(permission==='granted'?'Permission granted on this device.':permission==='denied'?'Blocked in browser settings.':'Not enabled yet.')+'</span></div><em class="permission-state '+permission+'">'+(permission==='granted'?'Enabled':permission==='denied'?'Blocked':'Off')+'</em></div>'+(permission==='granted'?'':'<button class="outline-button" data-action="enable-notifications">◷ &nbsp; Enable notifications</button>')+'<div class="settings-row"><div><b>Install on iPhone</b><span>Add The House of DUM3 S#!T to your Home Screen for an app-like experience.</span></div><button class="outline-button" data-action="install-help">How to install →</button></div><div id="installHelp" class="install-instructions" hidden><b>On your iPhone</b><ol><li>Open this site in Safari.</li><li>Tap the Share icon.</li><li>Choose “Add to Home Screen”.</li><li>Open The House of DUM3 S#!T from your Home Screen and enable notifications.</li></ol></div></section></div>' +
    '<div class="settings-disclaimer">◈ The House of DUM3 S#!T never publishes automatically. Your reminders prompt you to open each platform and post yourself.</div>';
}
function openComposer(post = null) {
  const p = post || { title:'', platforms:['Instagram'], format:'Reel', status:'idea', scheduledAt:null, caption:'', hashtags:'', reminders:DEFAULT_REMINDERS };
  const isScheduled = p.status === 'scheduled';
  const root = $('#modalRoot');
  root.innerHTML = '<div class="modal-backdrop" data-action="dismiss-modal"><div class="composer-modal" role="dialog" aria-modal="true"><header class="composer-header"><div><div class="section-kicker">'+(post?'EDIT CONTENT':'NEW CONTENT')+'</div><h2>'+(post?'Refine the plan.':'Put an idea in motion.')+'</h2></div><button class="icon-button" type="button" data-action="close-modal">×</button></header>' +
    '<form id="contentForm" class="composer-form"><div class="form-section"><label class="field-label">WORKING TITLE <span>Required</span></label><input class="field-input title-input" name="title" value="'+esc(p.title)+'" placeholder="Give this one a name…" maxlength="120" required autofocus></div>' +
    '<div class="form-section"><label class="field-label">PLATFORM</label><div class="choice-chips">'+PLATFORMS.map((name)=>'<label class="choice-chip '+(p.platforms.includes(name)?'selected':'')+'"><input type="checkbox" name="platforms" value="'+name+'" '+(p.platforms.includes(name)?'checked':'')+'>'+name+(name==='TikTok'?'<small class="vpn-dot">VPN</small>':'')+'</label>').join('')+'</div></div>' +
    '<div class="form-row two-col"><div class="form-section"><label class="field-label">FORMAT</label><select class="field-input" name="format">'+FORMATS.map((f)=>'<option '+(p.format===f?'selected':'')+'>'+f+'</option>').join('')+'</select></div><div class="form-section"><label class="field-label">STATUS</label><select class="field-input" name="status">'+STATUSES.map((s)=>'<option value="'+s[0]+'" '+(p.status===s[0]?'selected':'')+'>'+s[1]+'</option>').join('')+'</select></div></div>' +
    '<div id="scheduleFields" class="form-section schedule-section" '+(isScheduled?'':'hidden')+'><label class="field-label">PUBLISHING DATE & TIME</label><div class="form-row two-col"><input class="field-input" name="date" type="date" value="'+dateInput(p.scheduledAt||new Date(Date.now()+3600000))+'"><input class="field-input" name="time" type="time" value="'+timeInput(p.scheduledAt)+'"></div><div class="timezone-note">◷ Uses your device’s local time zone.</div></div>' +
    '<div class="form-section"><label class="field-label">CAPTION <span>Optional</span></label><textarea class="field-input caption-input" name="caption" rows="4" placeholder="Write the opening line, the thought, the story…">'+esc(p.caption)+'</textarea></div>' +
    '<div class="form-section"><label class="field-label">HASHTAGS <span>Optional</span></label><textarea class="field-input hashtags-input" name="hashtags" rows="2" placeholder="#lifeofshivankur  #creator">'+esc(p.hashtags)+'</textarea></div>' +
    '<div id="reminderFields" class="form-section reminders-section" '+(isScheduled?'':'hidden')+'><div class="field-label">REMINDER RHYTHM <span>All on by default</span></div><div class="reminder-toggle-grid">'+[['day','24 hours before','A day-ahead heads-up'],['hour','1 hour before','Get ready to publish'],['now','At scheduled time','Open the platform'],['followup','30 min follow-up','Check if it went live']].map((r)=>'<label class="toggle-row"><span><b>'+r[1]+'</b><small>'+r[2]+'</small></span><input type="checkbox" name="reminder_'+r[0]+'" '+(p.reminders&&p.reminders[r[0]]!==false?'checked':'')+'><i></i></label>').join('')+'</div><p class="reminder-warning">Reminder delivery works while the app is open in this first build. Background push is not configured yet.</p></div>' +
    '<div id="composerError" class="form-error" hidden></div><footer class="composer-footer"><button type="button" class="outline-button" data-action="close-modal">Cancel</button><button type="submit" class="primary-button">'+(post?'Save changes':'Add to content desk')+' →</button></footer></form></div></div>';
  const form = $('#contentForm');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const fd = new FormData(form);
    const platforms = fd.getAll('platforms');
    const status = fd.get('status');
    const scheduledAt = status === 'scheduled' ? new Date(String(fd.get('date'))+'T'+String(fd.get('time'))+':00').toISOString() : (post?.scheduledAt || null);
    const errorBox = $('#composerError');
    if (!platforms.length) { errorBox.textContent = 'Choose at least one platform.'; errorBox.hidden = false; return; }
    if (status === 'scheduled' && (!fd.get('date') || !fd.get('time'))) { errorBox.textContent = 'Choose a publishing date and time.'; errorBox.hidden = false; return; }
    const payload = {
      title: String(fd.get('title')||'').trim(), platforms, format: fd.get('format'), status, scheduledAt,
      caption: String(fd.get('caption')||''), hashtags: String(fd.get('hashtags')||''),
      reminders: { day: fd.get('reminder_day')==='on', hour: fd.get('reminder_hour')==='on', now: fd.get('reminder_now')==='on', followup: fd.get('reminder_followup')==='on' },
    };
    const saveButton = $('button[type="submit"]', form); saveButton.disabled = true; saveButton.textContent = 'Saving…';
    try {
      if (post) {
        const data = await api('/api/posts/'+post.id, {method:'PUT',body:JSON.stringify(payload)});
        posts = posts.map((item)=>item.id===post.id?data.post:item); showToast('Content updated.');
      } else {
        const data = await api('/api/posts', {method:'POST',body:JSON.stringify(payload)});
        posts.unshift(data.post); showToast('Added to your content desk.');
      }
      closeModal(); render();
    } catch (error) { errorBox.textContent = error.message; errorBox.hidden = false; saveButton.disabled = false; saveButton.textContent = post?'Save changes':'Add to content desk →'; }
  });
}
function closeModal() { $('#modalRoot').innerHTML = ''; }
async function editPost(id) { const post=posts.find((p)=>p.id===id); if(post) openComposer(post); }
async function deletePost(id) {
  const post=posts.find((p)=>p.id===id); if(!post||!confirm('Delete “'+post.title+'”? This cannot be undone.')) return;
  try { await api('/api/posts/'+id,{method:'DELETE'}); posts=posts.filter((p)=>p.id!==id); render(); showToast('Content deleted.'); }
  catch(error){showToast(error.message);}
}
async function markPublished(id) {
  const post=posts.find((p)=>p.id===id); if(!post) return;
  try { const data=await api('/api/posts/'+id,{method:'PUT',body:JSON.stringify({...post,status:'published'})}); posts=posts.map((p)=>p.id===id?data.post:p); render(); showToast('Marked as published.'); }
  catch(error){showToast(error.message);}
}
function openPlatform(id) {
  const post=posts.find((p)=>p.id===id); if(!post) return;
  const urls={Instagram:'https://www.instagram.com/',YouTube:'https://studio.youtube.com/',LinkedIn:'https://www.linkedin.com/feed/',X:'https://x.com/compose/post',Facebook:'https://www.facebook.com/',TikTok:'https://www.tiktok.com/upload'};
  const platform=post.platforms[0]; const target=urls[platform]||'https://www.instagram.com/';
  window.open(target,'_blank','noopener,noreferrer');
  showToast(platform==='TikTok'?'Opening TikTok. Connect your VPN before publishing.':'Opening '+platform+'. Publish manually, then mark it live here.');
}
async function enableNotifications() {
  if (!('Notification' in window)) { showToast('Notifications are not supported in this browser.'); return; }
  const permission=await Notification.requestPermission(); render();
  showToast(permission==='granted'?'Notifications enabled on this device.':'Notification permission was not granted.');
}
function reminderTargets(post) {
  const base=new Date(post.scheduledAt).getTime(); const r=post.reminders||DEFAULT_REMINDERS;
  return [
    {key:'day',offset:-86400000,title:'Tomorrow is content day',body:'“'+post.title+'” is scheduled for tomorrow.'},
    {key:'hour',offset:-3600000,title:'One hour to go',body:'“'+post.title+'” is coming up in one hour.'},
    {key:'now',offset:0,title:'Time to publish',body:'“'+post.title+'” is ready. Open your platform and publish manually.'},
    {key:'followup',offset:1800000,title:'Did this go live?',body:'“'+post.title+'” is still marked as scheduled. Update its status when you can.'},
  ].filter((x)=>r[x.key]).map((x)=>({...x,at:base+x.offset}));
}
async function checkReminders() {
  if (!user || !('Notification' in window) || Notification.permission!=='granted') return;
  const key='thods-fired-'+user.id; let fired={};
  try{fired=JSON.parse(localStorage.getItem(key)||'{}');}catch{}
  const now=Date.now(); let changed=false;
  for(const post of posts){
    if(post.status!=='scheduled'||!post.scheduledAt) continue;
    for(const reminder of reminderTargets(post)){
      const identity=post.id+':'+reminder.key;
      const grace=reminder.key==='followup'?8*3600000:180000;
      if(!fired[identity]&&now>=reminder.at&&now-reminder.at<grace){
        try{
          const registration=await navigator.serviceWorker.ready;
          await registration.showNotification(reminder.title,{body:reminder.body,icon:'/icon.svg',badge:'/icon.svg',tag:identity,data:{url:'/'}});
          fired[identity]=now;changed=true;
        }catch{}
      }
    }
  }
  if(changed)localStorage.setItem(key,JSON.stringify(fired));
}
function startReminderChecks(){clearInterval(reminderTimer);checkReminders();reminderTimer=setInterval(checkReminders,20000);}
async function signOut(){try{await api('/api/auth/logout',{method:'POST',body:'{}'});}catch{}user=null;posts=[];clearInterval(reminderTimer);showAuth();}

// Authentication
$('#authSwitch').addEventListener('click',()=>{
  authMode=authMode==='register'?'login':'register';
  $('#authKicker').textContent=authMode==='register'?'START YOUR WORKSPACE':'GOOD TO HAVE YOU BACK';
  $('#authTitle').textContent=authMode==='register'?'Create your account.':'Sign in.';
  $('#authSubtitle').textContent=authMode==='register'?'Your ideas, drafts and publishing calendar in one place.':'Pick up where you left off.';
  $('#authSwitchText').textContent=authMode==='register'?'Already have an account?':'New to The House of DUM3 S#!T?';
  $('#authSwitch').textContent=authMode==='register'?'Sign in':'Create an account';
  $('#authPassword').minLength=authMode==='register'?12:1;
  $('#authPassword').autocomplete=authMode==='register'?'new-password':'current-password';
  $('#authPassword').placeholder=authMode==='register'?'At least 12 characters':'Your password';
  $('#authSubmit').innerHTML=(authMode==='register'?'Create workspace':'Sign in')+' <span>↗</span>';
  $('#authError').hidden=true;
});
$('#authForm').addEventListener('submit',async(event)=>{
  event.preventDefault();$('#authError').hidden=true;
  const button=$('#authSubmit');button.disabled=true;button.textContent=authMode==='register'?'Creating…':'Signing in…';
  try{
    const data=await api('/api/auth/'+authMode,{method:'POST',body:JSON.stringify({email:$('#authEmail').value,password:$('#authPassword').value})});
    user=data.user;await loadPosts();showApp();startReminderChecks();
  }catch(error){$('#authError').textContent=error.message;$('#authError').hidden=false;}
  finally{button.disabled=false;button.innerHTML=(authMode==='register'?'Create workspace':'Sign in')+' <span>↗</span>';}
});

// Global app interactions
$('#appShell').addEventListener('click',async(event)=>{
  const tabButton=event.target.closest('[data-tab]');
  if(tabButton){tab=tabButton.dataset.tab;render();return;}
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(action==='new'){openComposer();return;}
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
if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{});}
(async()=>{
  try{const data=await api('/api/auth/me');user=data.user;if(user){await loadPosts();showApp();startReminderChecks();}else showAuth();}
  catch{showAuth();}
})();
