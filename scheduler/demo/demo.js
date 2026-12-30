const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const DAY = 86400000;
const THEMES = [
  {id:"mettle-ink",name:"Mettle Ink",layout:"industrial",paper:"#0d0d0e",ink:"#f4f0e9",muted:"#b0a9a0",line:"#49433f",accent:"#e24b2c",dark:"#060607",card:"#191817",font:"'Archivo',Arial,sans-serif",display:"'Bebas Neue','Arial Narrow',sans-serif",mono:"'Space Mono',monospace",radius:"0px",shadow:"none"},
  {id:"beige-studio",name:"Beige Studio",layout:"soft",paper:"#eee8dc",ink:"#28231d",muted:"#786f63",line:"#d4cabc",accent:"#8f684b",dark:"#dcd1c1",card:"#f8f4ed",font:"'DM Sans',Arial,sans-serif",display:"'Cormorant Garamond',Georgia,serif",mono:"'DM Mono',monospace",radius:"16px",shadow:"0 12px 36px rgba(67,48,31,.08)"},
  {id:"finox-mono",name:"Finox Mono",layout:"portrait",paper:"#f5f5f3",ink:"#151515",muted:"#777773",line:"#ddddda",accent:"#55585a",dark:"#111111",card:"#ffffff",font:"'Archivo',Arial,sans-serif",display:"'Space Grotesk',Arial,sans-serif",mono:"'DM Mono',monospace",radius:"6px",shadow:"0 18px 45px rgba(0,0,0,.06)"},
  {id:"swiss-grid",name:"Swiss Grid",layout:"swiss",paper:"#ffffff",ink:"#101010",muted:"#626262",line:"#d8d8d8",accent:"#e6352b",dark:"#101010",card:"#fafafa",font:"'Archivo',Arial,sans-serif",display:"'Space Grotesk',Arial,sans-serif",mono:"'Space Mono',monospace",radius:"0px",shadow:"none"},
  {id:"brutalist-signal",name:"Brutalist Signal",layout:"brutalist",paper:"#f5f4ee",ink:"#0d0d0d",muted:"#48483f",line:"#101010",accent:"#b8f32b",dark:"#101010",card:"#b8f32b",font:"'Archivo',Arial,sans-serif",display:"'Space Grotesk',Arial,sans-serif",mono:"'Space Mono',monospace",radius:"0px",shadow:"6px 6px 0 #101010"},
  {id:"terracotta-editorial",name:"Terracotta Editorial",layout:"literary",paper:"#f3e9dc",ink:"#38231c",muted:"#806657",line:"#d7c1b2",accent:"#b64f35",dark:"#552f25",card:"#faf4ec",font:"'Lora',Georgia,serif",display:"'Playfair Display',Georgia,serif",mono:"'DM Mono',monospace",radius:"2px",shadow:"0 18px 40px rgba(91,44,27,.1)"},
  {id:"forest-chalk",name:"Forest & Chalk",layout:"organic",paper:"#edf0e6",ink:"#18392d",muted:"#60796b",line:"#c5d1c4",accent:"#b56c3b",dark:"#17382b",card:"#f8f8f1",font:"'DM Sans',Arial,sans-serif",display:"'Fraunces',Georgia,serif",mono:"'DM Mono',monospace",radius:"22px",shadow:"0 16px 42px rgba(28,65,48,.1)"},
  {id:"violet-circuit",name:"Violet Circuit",layout:"digital",paper:"#171329",ink:"#f2efff",muted:"#b7aed8",line:"#443b66",accent:"#8b79ff",dark:"#100d1d",card:"#221c3c",font:"'Space Grotesk',Arial,sans-serif",display:"'Space Grotesk',Arial,sans-serif",mono:"'Space Mono',monospace",radius:"12px",shadow:"0 0 34px rgba(139,121,255,.12)"},
  {id:"coral-pop",name:"Coral Pop",layout:"playful",paper:"#fff0e9",ink:"#35201f",muted:"#886663",line:"#f0c6bb",accent:"#f05e52",dark:"#f05e52",card:"#ffffff",font:"'DM Sans',Arial,sans-serif",display:"'Fraunces',Georgia,serif",mono:"'DM Mono',monospace",radius:"26px",shadow:"0 18px 36px rgba(190,83,74,.12)"},
  {id:"solar-club",name:"Solar Club",layout:"poster",paper:"#ffdf55",ink:"#241d19",muted:"#65523c",line:"#2b251e",accent:"#1649cd",dark:"#ed6a2e",card:"#fff0a0",font:"'Archivo',Arial,sans-serif",display:"'Bebas Neue','Arial Narrow',sans-serif",mono:"'Space Mono',monospace",radius:"0px",shadow:"7px 7px 0 #241d19"},
  {id:"bordeaux",name:"Bordeaux",layout:"luxury",paper:"#2a121d",ink:"#f4e9df",muted:"#c9afa8",line:"#68414b",accent:"#d6a66b",dark:"#190b12",card:"#3a1c2b",font:"'Cormorant Garamond',Georgia,serif",display:"'Cormorant Garamond',Georgia,serif",mono:"'DM Mono',monospace",radius:"2px",shadow:"0 18px 45px rgba(0,0,0,.2)"},
  {id:"atlantic-blue",name:"Atlantic Blue",layout:"corporate",paper:"#edf3f7",ink:"#172d42",muted:"#5f7487",line:"#cbd9e4",accent:"#2879ab",dark:"#173b59",card:"#ffffff",font:"'Archivo',Arial,sans-serif",display:"'Space Grotesk',Arial,sans-serif",mono:"'DM Mono',monospace",radius:"8px",shadow:"0 10px 30px rgba(22,56,82,.07)"},
  {id:"copperline",name:"Copperline",layout:"architectural",paper:"#e8e2d7",ink:"#292622",muted:"#746b5e",line:"#c8bba7",accent:"#a45d36",dark:"#302d28",card:"#f4efe7",font:"'Archivo',Arial,sans-serif",display:"'Playfair Display',Georgia,serif",mono:"'DM Mono',monospace",radius:"0px",shadow:"0 12px 30px rgba(44,33,25,.08)"},
  {id:"memphis-90",name:"Memphis 90",layout:"memphis",paper:"#fff4e9",ink:"#24233d",muted:"#615e7c",line:"#262440",accent:"#ff5ca8",dark:"#4b4bc4",card:"#f7edff",font:"'DM Sans',Arial,sans-serif",display:"'Space Grotesk',Arial,sans-serif",mono:"'Space Mono',monospace",radius:"18px",shadow:"5px 5px 0 #282641"},
  {id:"cyber-lime",name:"Cyber Lime",layout:"cyber",paper:"#090d0b",ink:"#d8f4d9",muted:"#91aa95",line:"#314735",accent:"#c5ff40",dark:"#050806",card:"#111a13",font:"'Space Grotesk',Arial,sans-serif",display:"'Space Grotesk',Arial,sans-serif",mono:"'Space Mono',monospace",radius:"0px",shadow:"0 0 26px rgba(197,255,64,.08)"},
  {id:"sunday-journal",name:"Sunday Journal",layout:"newspaper",paper:"#f7f4ed",ink:"#24221e",muted:"#6d6960",line:"#c8c2b7",accent:"#b33a30",dark:"#24221e",card:"#fffdf8",font:"'Lora',Georgia,serif",display:"'Playfair Display',Georgia,serif",mono:"'DM Mono',monospace",radius:"0px",shadow:"none"},
  {id:"rosewood",name:"Rosewood",layout:"romantic",paper:"#f1e5e3",ink:"#38262b",muted:"#816a70",line:"#d6c1c2",accent:"#9c5364",dark:"#593742",card:"#fbf4f1",font:"'DM Sans',Arial,sans-serif",display:"'Cormorant Garamond',Georgia,serif",mono:"'DM Mono',monospace",radius:"18px",shadow:"0 14px 38px rgba(96,49,61,.1)"},
  {id:"jade-modern",name:"Jade Modern",layout:"sculptural",paper:"#e7eee7",ink:"#18372e",muted:"#607c71",line:"#c4d3c8",accent:"#d18a48",dark:"#164133",card:"#f7faf6",font:"'Archivo',Arial,sans-serif",display:"'Fraunces',Georgia,serif",mono:"'DM Mono',monospace",radius:"4px",shadow:"0 18px 42px rgba(19,61,45,.08)"}
];
const dateFrom=(offset,hour=18,minute=30)=>{const d=new Date();d.setHours(hour,minute,0,0);d.setDate(d.getDate()+offset);return d.toISOString()};
const dayOnly=(offset=0)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return d};
const isoDay=d=>{const x=new Date(d);return new Date(x.getTime()-x.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const fmt=(value,opts={weekday:"short",month:"short",day:"numeric"})=>new Intl.DateTimeFormat("en-IN",opts).format(new Date(value));
const timeFmt=value=>new Intl.DateTimeFormat("en-IN",{hour:"numeric",minute:"2-digit"}).format(new Date(value));
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const seedPosts=()=>[
  {id:"p1",title:"The brand is not your logo. It is the decision behind it.",caption:"A useful thought on positioning, consistency and what people actually remember.",hashtags:"#branding #strategy #marketing",platforms:["Instagram","LinkedIn"],format:"Reel",scheduledAt:dateFrom(0,18,30),status:"scheduled"},
  {id:"p2",title:"A better way to build a weekly content habit",caption:"Make a repeatable practice, not a stressful content treadmill.",hashtags:"#creatorworkflow #content",platforms:["Instagram","YouTube"],format:"Short",scheduledAt:dateFrom(1,19,0),status:"scheduled"},
  {id:"p3",title:"Three questions that make positioning clearer",caption:"Who is this for? What changes for them? Why should they believe you?",hashtags:"#positioning #brandstrategy",platforms:["LinkedIn"],format:"Story",scheduledAt:dateFrom(3,10,30),status:"ready"},
  {id:"p4",title:"The messy middle of making something",caption:"A behind-the-scenes note about creative work and momentum.",hashtags:"#creativeprocess",platforms:["Instagram"],format:"Reel",scheduledAt:dateFrom(5,18,0),status:"scheduled"},
  {id:"p5",title:"What good marketing operations actually looks like",caption:"Systems should make good work easier to repeat.",hashtags:"#marketingops #growth",platforms:["LinkedIn","X"],format:"YouTube video",scheduledAt:dateFrom(8,12,0),status:"scheduled"},
  {id:"p6",title:"Notes from a very long first draft",caption:"A personal note to turn into a carousel when the idea is ready.",hashtags:"#writing #process",platforms:["Instagram"],format:"Story",scheduledAt:null,status:"draft"},
  {id:"p7",title:"One idea, six angles",caption:"Repurposing is not copy-paste. It is context.",hashtags:"#contentstrategy",platforms:["Instagram","LinkedIn"],format:"Reel",scheduledAt:null,status:"idea"},
  {id:"p8",title:"A small reminder about consistency",caption:"Build a rhythm that leaves room for being human.",hashtags:"#creatorlife",platforms:["Instagram"],format:"Short",scheduledAt:null,status:"published"}
];
let posts=seedPosts();
let activeTab="today";
let currentMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);
let selectedDay=dayOnly(0);
let libraryFilter="all";
let chat=[{role:"assistant",text:"Hey, I’m BLAZE. Think of me as a creative co-pilot for the work behind your content. I can help shape an idea, find an angle or turn a rough thought into a usable brief."}];
let toastTimer=null;
const statusLabel={idea:"Idea",draft:"Draft",ready:"Ready to schedule",scheduled:"Scheduled",published:"Published"};
function applyTheme(id,save=true){
 const item=THEMES.find(t=>t.id===id)||THEMES[1];
 const root=document.documentElement;
 root.dataset.theme=item.id;root.dataset.layout=item.layout;
 root.style.setProperty("--paper",item.paper);root.style.setProperty("--ink",item.ink);root.style.setProperty("--muted",item.muted);root.style.setProperty("--line",item.line);root.style.setProperty("--accent",item.accent);root.style.setProperty("--dark",item.dark);root.style.setProperty("--card",item.card);root.style.setProperty("--sans",item.font);root.style.setProperty("--display",item.display);root.style.setProperty("--mono",item.mono);root.style.setProperty("--radius",item.radius);root.style.setProperty("--shadow",item.shadow);
 document.querySelector('meta[name="theme-color"]')?.setAttribute("content",item.paper);
 $("#themeTriggerLabel").textContent=item.name;
 $("#themeTrigger").setAttribute("aria-label","Current theme: "+item.name+". Choose a different theme.");
 $$("#themeGrid [data-theme]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.theme===item.id)));
 if(save){try{localStorage.setItem("dum3-demo-theme",item.id)}catch{}}
}
function buildThemeGrid(){
 $("#themeGrid").innerHTML=THEMES.map(t=>'<button class="theme-option" type="button" data-theme="'+t.id+'" aria-pressed="false"><span class="theme-preview" style="--preview-paper:'+t.paper+';--preview-ink:'+t.ink+';--preview-accent:'+t.accent+'"><i></i><b>Aa</b><em></em></span><span class="theme-name">'+t.name+'</span><span class="theme-check">✓</span></button>').join("");
 let saved="beige-studio";try{const x=localStorage.getItem("dum3-demo-theme");if(THEMES.some(t=>t.id===x))saved=x}catch{}
 applyTheme(saved,false);
}
function badge(status){return '<span class="status '+esc(status)+'">'+esc(statusLabel[status]||status)+'</span>'}
function platformTags(items=[]){return '<div class="tags">'+items.map(p=>'<span class="tag">'+esc(p)+'</span>').join("")+'</div>'}
function stats(){
 return {
  scheduled:posts.filter(p=>p.status==="scheduled").length,
  ready:posts.filter(p=>p.status==="ready").length,
  published:posts.filter(p=>p.status==="published").length,
  drafts:posts.filter(p=>["idea","draft"].includes(p.status)).length
 };
}
function head(kicker,title,copy,action='<button class="button primary" data-action="new">＋ Create content</button>'){
 return '<div class="page-head"><div><div class="eyebrow">'+kicker+'</div><h1>'+title+'</h1><p>'+copy+'</p></div>'+action+'</div>';
}
function statCard(label,value,note,icon){return '<article class="stat-card"><div class="stat-top"><span>'+label+'</span><i>'+icon+'</i></div><div class="stat-value">'+String(value).padStart(2,"0")+'</div><div class="stat-note">'+note+'</div></article>'}
function renderToday(){
 const s=stats(),todayPosts=posts.filter(p=>p.scheduledAt&&new Date(p.scheduledAt).toDateString()===new Date().toDateString()).sort((a,b)=>new Date(a.scheduledAt)-new Date(b.scheduledAt));
 const next=posts.filter(p=>p.status==="scheduled"&&p.scheduledAt&&new Date(p.scheduledAt)>=new Date()).sort((a,b)=>new Date(a.scheduledAt)-new Date(b.scheduledAt))[0];
 const queue=posts.filter(p=>p.status==="scheduled"&&p.scheduledAt).sort((a,b)=>new Date(a.scheduledAt)-new Date(b.scheduledAt)).slice(0,3);
 return head("YOUR CREATOR WORKSPACE","Make space for <em>the work.</em>","A calmer way to plan what you make, when it goes live, and what needs your attention.")+
 '<section class="stat-grid">'+statCard("ON THE CALENDAR",s.scheduled,"Scheduled to go live","▤")+statCard("READY TO MOVE",s.ready,"Ready for a time slot","↗")+statCard("PUBLISHED",s.published,"Marked as live","✓")+statCard("IN THE WORKS",s.drafts,"Ideas and drafts","✳")+'</section>'+
 '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><div><div class="kicker">YOUR DAY</div><h2>Today’s agenda</h2></div><span class="muted-mini">'+fmt(new Date(),{weekday:"long",month:"long",day:"numeric"})+'</span></div>'+
 (todayPosts.length?'<div class="agenda-list">'+todayPosts.map(p=>'<div class="agenda-row"><div class="agenda-time"><b>'+timeFmt(p.scheduledAt)+'</b><small>'+esc(p.format)+'</small></div><div class="agenda-main"><b>'+esc(p.title)+'</b>'+platformTags(p.platforms)+'</div>'+badge(p.status)+'</div>').join("")+'</div>':'<div class="empty-state">Nothing scheduled for today. A little breathing room is good.</div>')+
 '</section><section class="panel next-panel"><div class="panel-head"><div><div class="kicker">COMING UP</div><h2>Next in line</h2></div><span class="panel-symbol">↗</span></div>'+
 (next?'<div class="next-item"><div class="date-tile"><b>'+fmt(next.scheduledAt,{day:"2-digit"})+'</b><small>'+fmt(next.scheduledAt,{month:"short"}).toUpperCase()+'</small></div><div class="next-copy"><b>'+esc(next.title)+'</b><small>'+timeFmt(next.scheduledAt)+' · '+esc(next.platforms.join(", "))+'</small></div></div>':'<div class="empty-state">Your next slot is open.</div>')+
 '<div class="small-stats"><div class="small-stat"><b>'+s.drafts+'</b><small>IDEAS & DRAFTS</small></div><div class="small-stat"><b>'+s.ready+'</b><small>READY TO MOVE</small></div></div></section></div>'+
 '<section class="panel queue-panel"><div class="panel-head"><div><div class="kicker">THE QUEUE</div><h2>Coming up next</h2></div><button class="text-button" data-tab="calendar">Open calendar ↗</button></div>'+
 '<div class="queue-grid">'+queue.map(p=>'<article class="queue-card"><span class="queue-date">'+fmt(p.scheduledAt,{weekday:"short",month:"short",day:"numeric"}).toUpperCase()+' · '+timeFmt(p.scheduledAt)+'</span><h3>'+esc(p.title)+'</h3>'+platformTags(p.platforms)+'</article>').join("")+'</div></section>'+
 '<div class="demo-callout"><b>Everything here is sample content.</b> Add, edit or mark items live to explore the experience. No social account is connected and nothing will publish.</div>';
}
function renderLibrary(){
 const filtered=posts.filter(p=>(libraryFilter==="all"||p.status===libraryFilter)&&[p.title,p.caption,p.hashtags,p.platforms.join(" ")].join(" ").toLowerCase().includes(($("#librarySearch")?.value||"").toLowerCase())).sort((a,b)=>new Date(b.scheduledAt||0)-new Date(a.scheduledAt||0));
 const filters=[["all","All"],["idea","Ideas"],["draft","Drafts"],["ready","Ready"],["scheduled","Scheduled"],["published","Published"]];
 return head("YOUR WORK, IN ONE PLACE","Content library","Ideas, drafts, ready-to-go and everything you’ve published.")+
 '<div class="toolbar"><div class="filters">'+filters.map(([id,label])=>'<button class="filter '+(libraryFilter===id?"active":"")+'" data-filter="'+id+'">'+label+' <small>'+ (id==="all"?posts.length:posts.filter(p=>p.status===id).length)+'</small></button>').join("")+'</div><label class="search-box">⌕ <input id="librarySearch" placeholder="Search content..." value="'+esc($("#librarySearch")?.value||"")+'"></label></div>'+
 (filtered.length?'<div class="library-list">'+filtered.map(p=>'<article class="library-row"><div class="library-date">'+(p.scheduledAt?'<b>'+fmt(p.scheduledAt,{day:"2-digit"})+'</b><small>'+fmt(p.scheduledAt,{month:"short"}).toUpperCase()+'</small>':'<small>IDEA</small>')+'</div><div class="library-main"><div class="library-title"><b>'+esc(p.title)+'</b>'+badge(p.status)+'</div><div class="library-meta">'+esc(p.format)+' · '+(p.scheduledAt?fmt(p.scheduledAt,{weekday:"short",month:"short",day:"numeric"})+" at "+timeFmt(p.scheduledAt):"No publishing date")+'</div>'+platformTags(p.platforms)+'</div><div class="library-actions"><button class="icon-button" data-edit="'+p.id+'" aria-label="Edit '+esc(p.title)+'">✎</button>'+(p.status==="scheduled"?'<button class="icon-button" data-publish="'+p.id+'" aria-label="Mark published">✓</button>':'')+'</div></article>').join("")+'</div>':'<div class="empty-state">No content matches that filter.</div>')+
 '<div class="demo-callout">Changes made in this demo are temporary. Reload the page to restore the original sample library.</div>';
}
function renderCalendar(){
 const year=currentMonth.getFullYear(),m=currentMonth.getMonth(),first=new Date(year,m,1),days=new Date(year,m+1,0).getDate(),offset=(first.getDay()+6)%7,rows=Math.ceil((offset+days)/7);
 let daysHtml="";
 for(let i=0;i<rows*7;i++){
  const n=i-offset+1;
  if(n<1||n>days){daysHtml+='<div class="calendar-day blank"></div>';continue;}
  const d=new Date(year,m,n);const items=posts.filter(p=>p.scheduledAt&&new Date(p.scheduledAt).toDateString()===d.toDateString());
  const selected=d.toDateString()===selectedDay.toDateString(),today=d.toDateString()===new Date().toDateString();
  daysHtml+='<button class="calendar-day '+(selected?"selected ":"")+(today?"today":"")+'" data-day="'+isoDay(d)+'"><span class="calendar-number">'+n+'</span><span class="calendar-events">'+items.slice(0,2).map(p=>'<i>'+esc(p.title)+'</i>').join("")+'</span>'+(items.length>2?'<small>+'+(items.length-2)+' more</small>':'')+'</button>';
 }
 const selected=posts.filter(p=>p.scheduledAt&&new Date(p.scheduledAt).toDateString()===selectedDay.toDateString()).sort((a,b)=>new Date(a.scheduledAt)-new Date(b.scheduledAt));
 const monthLabel=fmt(first,{month:"long",year:"numeric"});
 return head("PLAN AHEAD","Content calendar","Give every idea a place to land.")+
 '<section class="panel calendar-panel"><div class="calendar-controls"><div><div class="kicker">MONTH VIEW</div><h2>'+monthLabel+'</h2></div><div class="month-buttons"><button class="icon-button" data-month="-1" aria-label="Previous month">‹</button><button class="button secondary small" data-month="today">Today</button><button class="icon-button" data-month="1" aria-label="Next month">›</button></div></div><div class="calendar-grid">'+["MON","TUE","WED","THU","FRI","SAT","SUN"].map(d=>'<div class="weekday">'+d+'</div>').join("")+daysHtml+'</div></section>'+
 '<section class="panel selected-day-panel"><div class="panel-head"><div><div class="kicker">SELECTED DAY</div><h2>'+fmt(selectedDay,{weekday:"long",month:"long",day:"numeric"})+'</h2></div><button class="button secondary small" data-action="new">＋ Add content</button></div>'+
 (selected.length?'<div class="agenda-list">'+selected.map(p=>'<div class="agenda-row"><div class="agenda-time"><b>'+timeFmt(p.scheduledAt)+'</b><small>'+esc(p.format)+'</small></div><div class="agenda-main"><b>'+esc(p.title)+'</b>'+platformTags(p.platforms)+'</div>'+badge(p.status)+'</div>').join("")+'</div>':'<div class="empty-state">A clear day. No content planned here yet.</div>')+'</section>';
}
function renderReminders(){
 const scheduled=posts.filter(p=>p.status==="scheduled"&&p.scheduledAt).sort((a,b)=>new Date(a.scheduledAt)-new Date(b.scheduledAt));
 const steps=[["24H","The day before","A heads-up for tomorrow."],["01H","One hour out","Time to get ready."],["NOW","At publishing time","Open the platform and publish."],["+30M","A follow-up","Check in if it is still unpublished."]];
 return head("DON’T LET IT SLIP","Reminder centre","Stay close to the plan without handing over the publish button.",'<span class="button secondary">◷ Demo reminders</span>')+
 '<section class="panel reminder-banner"><span class="reminder-large">◷</span><div><b>See how publishing reminders work.</b><p>Each scheduled item can use four gentle reminders. Notifications in this demo are visual examples only.</p></div></section>'+
 '<div class="reminder-columns"><section class="panel"><div class="kicker">YOUR REMINDER RHYTHM</div><h2>Four gentle nudges.</h2><div class="reminder-steps">'+steps.map(([time,title,copy])=>'<div class="reminder-step"><span>'+time+'</span><div><b>'+title+'</b><small>'+copy+'</small></div><i>✓</i></div>').join("")+'</div></section><section class="panel"><div class="kicker">SCHEDULED CONTENT</div><h2>Upcoming reminders</h2><div class="reminder-items">'+scheduled.slice(0,5).map(p=>'<div class="reminder-row"><span class="reminder-date"><b>'+fmt(p.scheduledAt,{day:"2-digit"})+'</b><small>'+fmt(p.scheduledAt,{month:"short"}).toUpperCase()+'</small></span><span><b>'+esc(p.title)+'</b><small>'+timeFmt(p.scheduledAt)+' · '+esc(p.platforms.join(", "))+'</small></span></div>').join("")+'</div></section></div>'+
 '<div class="demo-callout">In the live product, reminders help you return to the social platform and publish manually. DUM3 S#!T does not auto-publish.</div>';
}
function renderAssistant(){
 return head("YOUR CREATIVE CO-PILOT","Meet BLAZE.","A little help with the thinking, planning and writing behind the content.",'<span class="button secondary">✧ Sample assistant</span>')+
 '<div class="assistant-layout"><aside class="assistant-prompts"><div class="kicker">TRY ASKING</div><button data-prompt="Give me five angles for a post about brand positioning.">Five angles for a post about brand positioning</button><button data-prompt="Turn this rough idea into a short reel outline.">Turn an idea into a reel outline</button><button data-prompt="Help me build a simple weekly content rhythm.">Build a weekly content rhythm</button><button data-prompt="Write three stronger hooks for a creator post.">Write stronger hooks</button><div class="assistant-note">BLAZE helps you move from a blank page to a useful starting point.</div></aside><section class="chat-panel"><div class="chat-header"><div class="blaze-lockup"><span class="blaze-mark">B</span><span><b>BLAZE</b><small><i></i> DEMO CONVERSATION</small></span></div><button class="text-button" data-action="chat-reset">New chat ↺</button></div><div class="chat-messages" id="chatMessages">'+chat.map(messageHtml).join("")+'</div><form class="chat-form" id="chatForm"><input id="chatInput" placeholder="Ask BLAZE something..." autocomplete="off"><button class="button primary" type="submit">Send ↗</button></form></section></div>'+
 '<div class="demo-callout">This is a scripted product preview. It does not call an AI model or send your messages to a server.</div>';
}
function messageHtml(m){return '<div class="chat-message '+m.role+'">'+(m.role==="assistant"?'<span class="message-mark">B</span>':'')+'<div class="message-bubble">'+esc(m.text)+'</div></div>'}
function responseFor(text){
 const q=text.toLowerCase();
 if(q.includes("hook"))return "Try opening with a useful tension: **“Your audience doesn’t need more content. They need a clearer reason to care.”** Then add one concrete example and finish with a question.";
 if(q.includes("week")||q.includes("rhythm"))return "A simple weekly rhythm could be:\n\n**Monday:** one point of view.\n**Wednesday:** one practical lesson.\n**Friday:** one behind-the-scenes story.\n\nKeep one flexible slot for an idea worth following.";
 if(q.includes("reel")||q.includes("outline"))return "Here’s a clean 30-second structure:\n\n**0–3 sec:** Start with the tension.\n**3–10 sec:** Explain why it matters.\n**10–23 sec:** Share one example or framework.\n**23–30 sec:** Leave the viewer with one clear takeaway.";
 if(q.includes("position")||q.includes("brand"))return "A few angles worth exploring:\n\n1. Positioning is a decision, not a tagline.\n2. The cost of trying to appeal to everyone.\n3. What a customer should remember after one interaction.\n4. How to make a category feel different.\n5. The promise your product can actually keep.";
 return "Start with the audience, the one idea you want them to remember, and the action you want to make easier. I’d turn that into one strong point of view, then choose the format that lets it land clearly. Want to share the rough idea?";
}
function render(){
 const names={today:"TODAY",calendar:"CALENDAR",library:"CONTENT LIBRARY",assistant:"BLAZE ASSISTANT",reminders:"REMINDERS"};
 $("#breadcrumb").textContent=names[activeTab];
 $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.tab===activeTab));
 $("#pageContent").innerHTML=activeTab==="today"?renderToday():activeTab==="calendar"?renderCalendar():activeTab==="library"?renderLibrary():activeTab==="assistant"?renderAssistant():renderReminders();
}
function showToast(message){const el=$("#toast");el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,2600)}
function openComposer(id=null){
 const p=id?posts.find(x=>x.id===id):null;
 $("#composerTitle").textContent=p?"Edit content.":"Create content.";
 $("#postId").value=p?.id||"";
 $("#postTitle").value=p?.title||"";
 $("#postCaption").value=p?.caption||"";
 $("#postFormat").value=p?.format||"Reel";
 $("#postStatus").value=p?.status||"draft";
 $("#postDate").value=p?.scheduledAt?isoDay(p.scheduledAt):isoDay(dayOnly(1));
 $("#postTime").value=p?.scheduledAt?new Date(p.scheduledAt).toTimeString().slice(0,5):"18:30";
 $$("#platformChoices input").forEach(x=>x.checked=p?p.platforms.includes(x.value):x.value==="Instagram");
 syncScheduleFields();
 $("#modalLayer").hidden=false;document.body.classList.add("modal-open");$("#postTitle").focus();
}
function closeComposer(){ $("#modalLayer").hidden=true;document.body.classList.remove("modal-open");}
function syncScheduleFields(){const show=$("#postStatus").value==="scheduled";$("#dateField").hidden=!show;$("#timeField").hidden=!show;}
function savePost(event){
 event.preventDefault();
 const title=$("#postTitle").value.trim();
 if(!title){showToast("Add a title first.");return}
 const status=$("#postStatus").value;
 const platforms=$$("#platformChoices input:checked").map(x=>x.value);
 if(!platforms.length){showToast("Choose at least one platform.");return}
 const id=$("#postId").value||"demo-"+Math.random().toString(36).slice(2,9);
 let scheduledAt=null;
 if(status==="scheduled"){
  const date=$("#postDate").value,time=$("#postTime").value||"18:30";
  scheduledAt=new Date(date+"T"+time).toISOString();
 }
 const item={id,title,caption:$("#postCaption").value.trim(),hashtags:"",platforms,format:$("#postFormat").value,status,scheduledAt};
 const index=posts.findIndex(p=>p.id===id);
 if(index>=0)posts[index]=item;else posts.unshift(item);
 closeComposer();activeTab="library";render();showToast("Saved to this demo workspace.");
}
function handleChat(event){
 event.preventDefault();const input=$("#chatInput"),text=input.value.trim();if(!text)return;
 chat.push({role:"user",text});chat.push({role:"assistant",text:responseFor(text)});render();$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;
}
function toggleThemeMenu(force){
 const menu=$("#themeMenu"),trigger=$("#themeTrigger"),open=force??menu.hidden;
 menu.hidden=!open;trigger.setAttribute("aria-expanded",String(open));
 if(open)$("#themeGrid [data-theme][aria-pressed='true']")?.focus();
}
function resetDemo(){
 posts=seedPosts();chat=[{role:"assistant",text:"Hey, I’m BLAZE. Think of me as a creative co-pilot for the work behind your content. I can help shape an idea, find an angle or turn a rough thought into a usable brief."}];activeTab="today";libraryFilter="all";currentMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);selectedDay=dayOnly(0);render();showToast("Demo reset to sample content.");
}
$("#themeTrigger").addEventListener("click",()=>toggleThemeMenu());
$("#mobileThemeTrigger").addEventListener("click",()=>toggleThemeMenu(true));
$("#closeTheme").addEventListener("click",()=>toggleThemeMenu(false));
$("#themeGrid").addEventListener("click",e=>{const button=e.target.closest("[data-theme]");if(!button)return;applyTheme(button.dataset.theme);toggleThemeMenu(false);showToast("Theme changed to "+THEMES.find(t=>t.id===button.dataset.theme).name+".")});
document.addEventListener("click",e=>{if(!$("#themeMenu").hidden&&!$("#themeMenu").contains(e.target)&&!$("#themeTrigger").contains(e.target)&&e.target.id!=="mobileThemeTrigger")toggleThemeMenu(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){toggleThemeMenu(false);closeComposer()}if((e.key==="n"||e.key==="N")&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches("input,textarea,select")){e.preventDefault();openComposer()}});
$("#composerForm").addEventListener("submit",savePost);
$("#postStatus").addEventListener("change",syncScheduleFields);
$("#chatForm").addEventListener("submit",handleChat);
$("#pageContent").addEventListener("submit",e=>e.preventDefault());
$("#pageContent").addEventListener("input",e=>{if(e.target.id==="librarySearch"){const pos=e.target.selectionStart;render();const input=$("#librarySearch");if(input){input.focus();input.setSelectionRange(pos,pos)}}});
document.addEventListener("click",e=>{
 const tab=e.target.closest("[data-tab]");if(tab){activeTab=tab.dataset.tab;render();return}
 const action=e.target.closest("[data-action]")?.dataset.action;
 if(action==="new"){openComposer();return}
 if(action==="close-modal"){closeComposer();return}
 if(action==="dismiss-modal"&&e.target.classList.contains("modal-backdrop")){closeComposer();return}
 if(action==="reset"){resetDemo();return}
 if(action==="chat-reset"){chat=[{role:"assistant",text:"A fresh page. What are we thinking through?"}];render();return}
 const edit=e.target.closest("[data-edit]");if(edit){openComposer(edit.dataset.edit);return}
 const publish=e.target.closest("[data-publish]");if(publish){const p=posts.find(x=>x.id===publish.dataset.publish);if(p){p.status="published";p.scheduledAt=null;render();showToast("Marked as published in the demo.")}return}
 const filter=e.target.closest("[data-filter]");if(filter){libraryFilter=filter.dataset.filter;render();return}
 const day=e.target.closest("[data-day]");if(day){selectedDay=new Date(day.dataset.day+"T12:00:00");render();return}
 const month=e.target.closest("[data-month]");if(month){if(month.dataset.month==="today"){currentMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);selectedDay=dayOnly(0)}else currentMonth=new Date(currentMonth.getFullYear(),currentMonth.getMonth()+Number(month.dataset.month),1);render();return}
});
buildThemeGrid();
render();
