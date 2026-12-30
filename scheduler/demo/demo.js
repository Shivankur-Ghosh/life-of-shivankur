const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const DAY = 86400000;
const THEMES = [
  {
    "id": "mettle-ink",
    "name": "Mettle Ink",
    "layout": "industrial",
    "paper": "#0d0d0e",
    "ink": "#f4f0e9",
    "muted": "#b0a9a0",
    "line": "#49433f",
    "accent": "#e24b2c",
    "dark": "#060607",
    "card": "#191817",
    "font": "'Archivo',Arial,sans-serif",
    "display": "'Bebas Neue','Arial Narrow',sans-serif",
    "mono": "'Space Mono',monospace",
    "radius": "0px",
    "shadow": "none",
    "vibe": "Masculine · industrial"
  },
  {
    "id": "finox-mono",
    "name": "Finox Mono",
    "layout": "portrait",
    "paper": "#f5f5f3",
    "ink": "#151515",
    "muted": "#777773",
    "line": "#ddddda",
    "accent": "#55585a",
    "dark": "#111111",
    "card": "#ffffff",
    "font": "'Archivo',Arial,sans-serif",
    "display": "'Space Grotesk',Arial,sans-serif",
    "mono": "'DM Mono',monospace",
    "radius": "6px",
    "shadow": "0 18px 45px rgba(0,0,0,.06)",
    "vibe": "Masculine · minimal"
  },
  {
    "id": "cyber-lime",
    "name": "Cyber Lime",
    "layout": "cyber",
    "paper": "#090d0b",
    "ink": "#d8f4d9",
    "muted": "#91aa95",
    "line": "#314735",
    "accent": "#c5ff40",
    "dark": "#050806",
    "card": "#111a13",
    "font": "'Space Grotesk',Arial,sans-serif",
    "display": "'Space Grotesk',Arial,sans-serif",
    "mono": "'Space Mono',monospace",
    "radius": "0px",
    "shadow": "0 0 26px rgba(197,255,64,.08)",
    "vibe": "Masculine · digital"
  },
  {
    "id": "rosewood",
    "name": "Rosewood",
    "layout": "romantic",
    "paper": "#f1e5e3",
    "ink": "#38262b",
    "muted": "#816a70",
    "line": "#d6c1c2",
    "accent": "#9c5364",
    "dark": "#593742",
    "card": "#fbf4f1",
    "font": "'DM Sans',Arial,sans-serif",
    "display": "'Cormorant Garamond',Georgia,serif",
    "mono": "'DM Mono',monospace",
    "radius": "18px",
    "shadow": "0 14px 38px rgba(96,49,61,.1)",
    "vibe": "Feminine · romantic"
  },
  {
    "id": "coral-pop",
    "name": "Coral Pop",
    "layout": "playful",
    "paper": "#fff0e9",
    "ink": "#35201f",
    "muted": "#886663",
    "line": "#f0c6bb",
    "accent": "#f05e52",
    "dark": "#f05e52",
    "card": "#ffffff",
    "font": "'DM Sans',Arial,sans-serif",
    "display": "'Fraunces',Georgia,serif",
    "mono": "'DM Mono',monospace",
    "radius": "26px",
    "shadow": "0 18px 36px rgba(190,83,74,.12)",
    "vibe": "Feminine · playful"
  },
  {
    "id": "terracotta-editorial",
    "name": "Terracotta Editorial",
    "layout": "literary",
    "paper": "#f3e9dc",
    "ink": "#38231c",
    "muted": "#806657",
    "line": "#d7c1b2",
    "accent": "#b64f35",
    "dark": "#552f25",
    "card": "#faf4ec",
    "font": "'Lora',Georgia,serif",
    "display": "'Playfair Display',Georgia,serif",
    "mono": "'DM Mono',monospace",
    "radius": "2px",
    "shadow": "0 18px 40px rgba(91,44,27,.1)",
    "vibe": "Feminine · editorial"
  }
];
const dateFrom=(offset,hour=18,minute=30)=>{const d=new Date();d.setHours(hour,minute,0,0);d.setDate(d.getDate()+offset);return d.toISOString()};
const dayOnly=(offset=0)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return d};
const isoDay=d=>{const x=new Date(d);return new Date(x.getTime()-x.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const fmt=(value,opts={weekday:"short",month:"short",day:"numeric"})=>new Intl.DateTimeFormat("en-IN",opts).format(new Date(value));
const timeFmt=value=>new Intl.DateTimeFormat("en-IN",{hour:"numeric",minute:"2-digit"}).format(new Date(value));
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const seedPosts=()=>[
  {id:"p1",title:"The brand is not your logo. It is the decision behind it.",caption:"A useful thought on positioning, consistency and what people actually remember.",hashtags:"#branding #strategy #marketing",platforms:["Instagram","LinkedIn"],format:"Reel",scheduledAt:dateFrom(0,18,30),status:"scheduled"},
  {id:"p2",title:"A week without content chaos",caption:"A repeatable creator workflow beats a last-minute posting sprint.",hashtags:"#creatorworkflow #contentplanning",platforms:["Instagram","YouTube"],format:"Short",scheduledAt:dateFrom(0,20,0),status:"scheduled"},
  {id:"p3",title:"Three questions that make positioning clearer",caption:"Who is this for? What changes for them? Why should they believe you?",hashtags:"#positioning #brandstrategy",platforms:["LinkedIn"],format:"Carousel",scheduledAt:dateFrom(2,10,30),status:"ready"},
  {id:"p4",title:"The messy middle of making something",caption:"A behind-the-scenes note about creative work, uncertainty and momentum.",hashtags:"#creativeprocess #behindthescenes",platforms:["Instagram"],format:"Reel",scheduledAt:dateFrom(3,18,0),status:"scheduled"},
  {id:"p5",title:"What good marketing operations actually looks like",caption:"Systems should make good work easier to repeat, not harder to start.",hashtags:"#marketingops #growth",platforms:["LinkedIn","X"],format:"YouTube video",scheduledAt:dateFrom(5,12,0),status:"scheduled"},
  {id:"p6",title:"One idea, six angles",caption:"Repurposing is not copy-paste. It is context, format and audience.",hashtags:"#contentstrategy #repurposing",platforms:["Instagram","LinkedIn"],format:"Carousel",scheduledAt:dateFrom(7,19,0),status:"scheduled"},
  {id:"p7",title:"A small reminder about consistency",caption:"Build a rhythm that leaves room for being human.",hashtags:"#creatorlife #consistency",platforms:["Instagram"],format:"Story",scheduledAt:dateFrom(9,9,0),status:"scheduled"},
  {id:"p8",title:"The three-second opening test",caption:"Would someone stop scrolling? Would they understand the promise? Would they stay?",hashtags:"#hooks #shortformvideo",platforms:["Instagram","TikTok"],format:"Reel",scheduledAt:dateFrom(12,18,30),status:"scheduled"},
  {id:"p9",title:"Notes from a very long first draft",caption:"A personal note to turn into a carousel when the idea is ready.",hashtags:"#writing #process",platforms:["Instagram"],format:"Carousel",scheduledAt:null,status:"draft"},
  {id:"p10",title:"What I wish I knew before planning a month of content",caption:"A loose outline about batching, energy and keeping space for spontaneity.",hashtags:"#planning #creatorworkflow",platforms:["YouTube"],format:"YouTube video",scheduledAt:null,status:"draft"},
  {id:"p11",title:"A better brief makes better creative",caption:"The audience, tension, promise and proof belong in the brief.",hashtags:"#creativebrief #marketing",platforms:["LinkedIn"],format:"Text post",scheduledAt:null,status:"idea"},
  {id:"p12",title:"Why reach is not the whole story",caption:"A short take on attention, relevance and the action after the view.",hashtags:"#socialmedia #metrics",platforms:["LinkedIn","Instagram"],format:"Reel",scheduledAt:null,status:"idea"},
  {id:"p13",title:"Five tiny ways to make a reel more watchable",caption:"Pacing, framing, captions, one clear idea and a satisfying ending.",hashtags:"#reels #video",platforms:["Instagram","TikTok"],format:"Reel",scheduledAt:dateFrom(-1,17,0),status:"published"},
  {id:"p14",title:"The best content calendar is the one you use",caption:"A quick reflection on keeping a planning system light enough to maintain.",hashtags:"#contentcalendar #systems",platforms:["LinkedIn"],format:"Text post",scheduledAt:dateFrom(-3,11,0),status:"published"},
  {id:"p15",title:"A field note from a week of making",caption:"A photo-led post about small observations and creative momentum.",hashtags:"#fieldnotes #creativity",platforms:["Instagram"],format:"Story",scheduledAt:null,status:"draft"}
];
let posts=seedPosts();
let activeTab="today";
let currentMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);
let selectedDay=dayOnly(0);
let libraryFilter="all";
let chat=[{role:"assistant",text:"Hey, I’m BLAZE. Think of me as a creative co-pilot for the work behind your content. I can help shape an idea, find an angle or turn a rough thought into a usable brief."}];
let toastTimer=null;
const statusLabel={idea:"Idea",draft:"Draft",ready:"Ready to schedule",scheduled:"Scheduled",published:"Published"};
const THEME_LOGOS={"mettle-ink":"./assets/logo-mettle-ink.svg","finox-mono":"./assets/logo-finox-mono.svg","cyber-lime":"./assets/logo-cyber-lime.svg","rosewood":"./assets/logo-rosewood.svg","coral-pop":"./assets/logo-coral-pop.svg","terracotta-editorial":"./assets/logo-terracotta-editorial.svg"};
function applyTheme(id,save=true){
 const item=THEMES.find(t=>t.id===id)||THEMES[1];
 const root=document.documentElement;
 root.dataset.theme=item.id;root.dataset.layout=item.layout;root.style.colorScheme=["mettle-ink","cyber-lime"].includes(item.id)?"dark":"light";
 root.style.setProperty("--paper",item.paper);root.style.setProperty("--ink",item.ink);root.style.setProperty("--muted",item.muted);root.style.setProperty("--line",item.line);root.style.setProperty("--accent",item.accent);root.style.setProperty("--dark",item.dark);root.style.setProperty("--card",item.card);root.style.setProperty("--sans",item.font);root.style.setProperty("--display",item.display);root.style.setProperty("--mono",item.mono);root.style.setProperty("--radius",item.radius);root.style.setProperty("--shadow",item.shadow);
 document.querySelector('meta[name="theme-color"]')?.setAttribute("content",item.paper);
 $("#themeTriggerLabel").textContent=item.name;
 const logo=THEME_LOGOS[item.id];
 ["#brandLogo","#mobileBrandLogo","#themeTriggerLogo"].forEach(selector=>{const image=$(selector);if(image){image.src=logo;image.alt=item.name+" DUM3 S#!T badge";}});

 $("#themeTrigger").setAttribute("aria-label","Current theme: "+item.name+". Choose a different theme.");
 $$("#themeGrid [data-theme]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.theme===item.id)));
 if(save){try{localStorage.setItem("dum3-demo-theme",item.id)}catch{}}
}
function buildThemeGrid(){
 $("#themeGrid").innerHTML=THEMES.map(t=>'<button class="theme-option" type="button" data-theme="'+t.id+'" aria-pressed="false"><span class="theme-preview"><img src="'+THEME_LOGOS[t.id]+'" alt=""></span><span class="theme-name">'+t.name+'</span><span class="theme-check">✓</span><small class="theme-vibe">'+t.vibe+'</small></button>').join("");
 let saved="finox-mono";try{const x=localStorage.getItem("dum3-demo-theme");if(THEMES.some(t=>t.id===x))saved=x}catch{}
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
$("#pageContent").addEventListener("submit",e=>{if(e.target.id==="chatForm")handleChat(e);else e.preventDefault();});
$("#pageContent").addEventListener("input",e=>{if(e.target.id==="librarySearch"){const pos=e.target.selectionStart;render();const input=$("#librarySearch");if(input){input.focus();input.setSelectionRange(pos,pos)}}});
document.addEventListener("click",e=>{
 const prompt=e.target.closest("[data-prompt]");if(prompt){const input=$("#chatInput");if(input){input.value=prompt.dataset.prompt;input.focus();}return;}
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
