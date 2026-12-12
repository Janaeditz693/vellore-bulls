const symbols = {
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  search:'<circle cx="10.8" cy="10.8" r="6.9"/><path d="m16 16 4.7 4.7"/>',
  message:'<path d="M21 11.6a8.7 8.7 0 0 1-9.1 8.7 10.5 10.5 0 0 1-3.8-.8L3 21l1.3-4.6A8.8 8.8 0 1 1 21 11.6Z"/><path d="M8 11.8h.1m3.8 0h.1m3.8 0h.1" stroke-width="2.6"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7.5-3 9h18c0-1.5-3-2-3-9Z"/><path d="M10 20a2.5 2.5 0 0 0 4 0"/>',
  'chevron-down':'<path d="m7.5 9.5 4.5 4.5 4.5-4.5"/>',
  'chevron-right':'<path d="m9 6 6 6-6 6"/>',
  'arrow-up-right':'<path d="M6 18 18 6M6 6h12v12"/>',
  feed:'<rect x="3" y="3" width="7" height="7" rx="2.2"/><rect x="14" y="3" width="7" height="7" rx="2.2"/><rect x="3" y="14" width="7" height="7" rx="2.2"/><rect x="14" y="14" width="7" height="7" rx="2.2"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20v-2c0-3 2.8-5 6.5-5s6.5 2 6.5 5v2m0-15a3.5 3.5 0 0 1 0 6m2 3c2.8.4 4 2.3 4 5"/>',
  groups:'<circle cx="12" cy="6.5" r="3"/><circle cx="5" cy="11.5" r="2.2"/><circle cx="19" cy="11.5" r="2.2"/><path d="M7 20v-2.2a5 5 0 0 1 10 0V20ZM1 20v-1.2c0-2.5 1.7-4 4.3-4m17.7 5.2v-1.2c0-2.5-1.7-4-4.3-4"/>',
  events:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10.5h18"/>',
  saved:'<path d="M6 4.5C6 3.7 6.7 3 7.5 3h9c.8 0 1.5.7 1.5 1.5V21l-6-4-6 4Z"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3.5"/><circle cx="8.1" cy="8.2" r="1.5"/><path d="m4 17 4.2-4.2 3.3 3.2 4.5-5 5 5.1"/>',
  smile:'<circle cx="12" cy="12" r="9"/><path d="M8.1 14c.8 2 2.1 3 3.9 3s3.1-1 3.9-3"/><path d="M8.7 9.1h.1m6.4 0h.1" stroke-width="2.6"/>',
  pin:'<path d="M19 9.5c0 5.1-7 11.5-7 11.5S5 14.6 5 9.5a7 7 0 1 1 14 0Z"/><circle cx="12" cy="9.2" r="2.4"/>',
  sliders:'<path d="M3 7h7m4 0h7M3 17h2m4 0h12"/><circle cx="12" cy="7" r="2.3"/><circle cx="7" cy="17" r="2.3"/>',
  settings:'<path d="m9.4 3-.8 2.1-2 .9-2.1-.4-2 3.4L4 10.7v2.6L2.5 15l2 3.4 2.1-.4 2 .9.8 2.1h5.2l.8-2.1 2-.9 2.1.4 2-3.4-1.5-1.7v-2.6L21.5 9l-2-3.4-2.1.4-2-.9-.8-2.1Z"/><circle cx="12" cy="12" r="3.3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m4.5 12 5 5 10-11"/>',
  send:'<path d="m3 11 18-8-7.3 18-2.5-8.2L3 11Zm8.2 1.8L21 3"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1Z"/>',
  user:'<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c0-3.7 3.4-6 7.5-6s7.5 2.3 7.5 6"/>'
};
const uiIcon = (name) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(symbols[name]||'')+'</svg>';
const asset = name => 'assets/'+name;
const {uid,name,avatar,handle} = window.velloreAccount;
const me = {uid,name,avatar,handle};
const people = [];
const communityList = [];
window.SquareConfig = {me,people,communities:communityList};
const tamilNav = {feed:'ஊர் செய்திகள்', friends:'நண்பர்கள்', communities:'குழுக்கள்', events:'நிகழ்வுகள்', saved:'சேமித்தவை'};
const shortcuts = [['feed','News Feed','feed'],['friends','Friends','users'],['communities','Communities','groups'],['events','Events','events'],['saved','Saved','saved']];
const $el = selector => document.querySelector(selector);
const escapeUI = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const storageKey = k => k==='theme' ? themeStorageKey : 'vellore-ui-'+me.uid+':'+k;
const storeRead = (k,fallback) => {try{return JSON.parse(localStorage.getItem(storageKey(k)))??fallback}catch{return fallback}};
const storeWrite = (k,v) => {try{localStorage.setItem(storageKey(k),JSON.stringify(v));return true}catch{window.Square?.toast('Your browser could not save this change.');return false}};
function joinedCommunities() {
  return me.uid ? storeRead('joined-communities', []) : [];
}
function isJoinedCommunity(id) {
  return joinedCommunities().includes(id);
}
function getCommunities() {
  const dynamic = window.Square?.communities?.() || [];
  const seen = new Set(communityList.map(c => c.id));
  return [...communityList, ...dynamic.filter(c => !seen.has(c.id))];
}
function thumb(target) {
  const c = typeof target === 'string' ? getCommunities().find(item => item.id === target) : target;
  if (c?.photo) return '<img class="community-thumb community-thumb-img" src="'+escapeUI(c.photo)+'" alt="">';
  const name = c?.name || 'C';
  const letter = escapeUI(name.trim().charAt(0).toUpperCase() || 'C');
  const palettes = [['#27187E','#5842c3'],['#C8553D','#e58059'],['#14213D','#2f4b82'],['#2e6f5e','#4d9c87']];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const [a, b] = palettes[hash % palettes.length];
  return '<span class="community-thumb" style="background:linear-gradient(135deg,'+a+','+b+');color:#fff;font-weight:700;font-size:13px;">'+letter+'</span>';
}
function renderCommunityNav() {
  const communityNav=$el('#community-nav');
  if(!communityNav)return;
  const list=getCommunities();
  $el('.community-divider').hidden=false;
  communityNav.closest('nav').hidden=false;
  communityNav.innerHTML=list.map(c=>'<a class="community-item'+(currentView==='community-'+c.id?' selected':'')+'" href="#community-'+encodeURIComponent(c.id)+'" data-view="community-'+escapeUI(c.id)+'">'+thumb(c)+'<span>'+escapeUI(c.name)+'</span></a>').join('')
    +'<button type="button" class="community-item side-create-btn" data-compose="community"><span class="add-community">'+uiIcon('plus')+'</span><span>Create community</span></button>';
}
function buildShell() {
  document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=uiIcon(node.dataset.icon));
  document.querySelectorAll('.me-img').forEach(node=>node.src=me.avatar);
  $el('.side-profile strong').textContent=me.name;
  $el('.side-profile small').textContent=me.handle;
  if (!me.uid) {
    const button=$el('.account-button');
    button.textContent='Sign in';
    button.className='guest-account-button';
    button.setAttribute('aria-label','Sign in or create an account');
    $el('.side-profile small').textContent='Sign in or create an account';
    $el('.side-profile .status-dot').hidden=true;
  }
  $el('#main-nav').innerHTML=shortcuts.map(([id,name,icon])=>'<a class="nav-item" href="#'+id+'" data-view="'+id+'">'+uiIcon(icon)+'<span>'+name+'<small lang="ta">'+tamilNav[id]+'</small></span></a>').join('');
  renderCommunityNav();
  $el('.online-count').hidden=people.length===0;
  $el('#contacts-list').innerHTML=people.length
    ? people.slice(0,3).map(p=>'<button class="person-row contact-row" data-contact="'+escapeUI(p.name)+'"><span class="avatar-wrap"><img class="avatar" src="'+escapeUI(p.avatar)+'" alt=""><i class="status-dot"></i></span><strong>'+escapeUI(p.name)+'</strong>'+uiIcon('message')+'</button>').join('')
    : '<p class="muted">No contacts online yet.</p>';
  renderUpcomingEvent();
  const bottomNav=$el('#bottom-nav');
  if(bottomNav) {
    bottomNav.innerHTML=
      '<a class="bottom-nav-item" href="#feed" data-view="feed" aria-label="News Feed">'+uiIcon('home')+'</a>'+
      '<a class="bottom-nav-item" href="#events" data-view="events" aria-label="Events">'+uiIcon('events')+'</a>'+
      '<button type="button" class="bottom-nav-create" data-compose="text" aria-label="Create post">'+uiIcon('plus')+'</button>'+
      '<a class="bottom-nav-item" href="#saved" data-view="saved" aria-label="Saved">'+uiIcon('saved')+'</a>'+
      '<button type="button" class="bottom-nav-item" data-action="profile" data-view="profile" aria-label="Profile">'+uiIcon('user')+'</button>';
  }
}
function renderUpcomingEvent() {
  const container=$el('#upcoming-event');
  if(!container)return;
  const list=window.Square?.events?.()||[];
  const ev=list[0];
  if(!ev){container.innerHTML='<p class="muted">No upcoming events yet.</p>';return}
  container.innerHTML='<button class="event-preview" data-event-id="'+escapeUI(ev.id)+'">'
    +(ev.photo?'<img class="event-art" src="'+escapeUI(ev.photo)+'" alt="'+escapeUI(ev.title)+'">':'')
    +(ev.date?'<span class="event-date">'+escapeUI(ev.date)+'</span>':'')
    +'<strong>'+escapeUI(ev.title)+'</strong>'
    +(ev.location?'<span class="event-location">'+uiIcon('pin')+escapeUI(ev.location)+'</span>':'')
    +'</button>';
}
function renderStories() {
  const stories=window.Square?.stories?.()||[];
  const visible=stories.slice(0,3);
  $el('#stories-list').innerHTML='<button class="person-row" data-action="create-story"><span class="add-story">'+uiIcon('plus')+'</span><span class="name-pair"><strong>Create a story</strong><small>Share a moment</small></span></button>'+visible.map(story=>'<button class="person-row" data-story="'+escapeUI(story.id)+'"><span class="story-ring '+(story.seen?'seen':'')+'"><img class="avatar" src="'+escapeUI(story.avatar)+'" alt=""></span><span class="name-pair"><strong>'+escapeUI(story.name)+'</strong><small>'+escapeUI(story.time)+'</small></span></button>').join('');
  $el('#mobile-story-list').innerHTML='<button data-action="create-story"><span class="add-story">'+uiIcon('plus')+'</span><small>Your story</small></button>'+visible.map(story=>'<button data-story="'+escapeUI(story.id)+'"><span class="story-ring '+(story.seen?'seen':'')+'"><img class="avatar" src="'+escapeUI(story.avatar)+'" alt=""></span><small>'+escapeUI(story.name.split(' ')[0])+'</small></button>').join('');
}
let currentView='feed', sortMode=storeRead('sort','default'), searchTerm='';
const targetTitles = Object.fromEntries(shortcuts.map(([id,name])=>[id,name]));
function showRoute() {
  const slug=location.hash.slice(1);
  const profile=readProfileRoute(slug);
  const allCommunities=getCommunities();
  if(slug.startsWith('search/')) {try{searchTerm=decodeURIComponent(slug.slice(7))}catch{searchTerm=''}}
  currentView = slug.startsWith('search/')?'search':targetTitles[slug]||allCommunities.some(c=>'community-'+c.id===slug)?slug:'feed';
  const community=allCommunities.find(c=>'community-'+c.id===currentView);
  if(profile) currentView='profile';
  const title=profile ? profile.person.name+'’s profile' : targetTitles[currentView]||community?.name||'Search results';
  document.body.classList.toggle('village-feed',currentView==='feed');
  $el('#view-heading').textContent=currentView==='feed'?'நம்ம ஊர்':profile?'Profile':title;
  $el('#view-heading').lang=currentView==='feed'?'ta':'en';
  document.title='Vellore Bulls · '+title;
  document.querySelectorAll('[data-view]').forEach(el=>{const active=el.dataset.view===currentView;el.classList.toggle('selected',active);if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
  const feed=currentView==='feed', showPosts=feed||currentView==='saved'||Boolean(community);
  $el('#composer').hidden=!feed;
  $el('.mobile-stories').hidden=!feed;
  $el('#sort-wrap').hidden=!feed;
  $el('#post-list').hidden=!showPosts;
  $el('#alternate-view').hidden=feed||currentView==='saved';
  $el('#sort-label').textContent=({'latest':'Most recent','popular':'Most liked'})[sortMode]||'For you';
  $el('#global-search').value=currentView==='search'?searchTerm:'';
  if(feed||currentView==='saved') window.Square?.renderPosts({saved:!feed,sort:sortMode});
  else if(profile) renderProfile(profile);
  else {
    renderAlternate(community);
    if(community) window.Square?.renderPosts({communityId:community.id,sort:sortMode});
  }
  toggleNav(false);
  closeLiveSearch();
  if(slug.startsWith('post-'))requestAnimationFrame(()=>document.getElementById(slug)?.scrollIntoView({block:'center'}));
  else window.scrollTo(0,0);
}
function getKnownUsers() {
  const map=new Map();
  const add=person=>{
    if(!person?.name)return;
    const key=profileKey(person);
    if(!map.has(key))map.set(key,{uid:person.uid||'',name:person.name,handle:person.handle||'',avatar:person.avatar||asset('bulls-logo-48.png')});
  };
  if(me.uid)add(me);
  people.forEach(add);
  if(typeof followingList==='function')followingList().forEach(add);
  for(const post of (window.Square?.posts?.()||[])){
    add(post);
    for(const c of (post.comments||[])){
      if(c.uid&&c.name)add({uid:c.uid,name:c.name,handle:'@'+(c.name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'')||'member'),avatar:asset('bulls-logo-48.png')});
    }
  }
  return [...map.values()];
}
function searchSite(raw) {
  const q=String(raw||'').trim().toLowerCase();
  if(!q)return {users:[],communities:[],events:[],posts:[]};
  const users=getKnownUsers().filter(p=>{
    const info=typeof profileInfo==='function'?profileInfo(p):{};
    return [p.name,p.handle,info.role,info.location,info.bio].some(v=>String(v||'').toLowerCase().includes(q));
  });
  const communities=getCommunities().filter(c=>[c.name,c.type,c.desc,c.author].some(v=>String(v||'').toLowerCase().includes(q)));
  const events=(window.Square?.events?.()||[]).filter(ev=>[ev.title,ev.location,ev.details,ev.date,ev.author].some(v=>String(v||'').toLowerCase().includes(q)));
  const posts=(window.Square?.posts?.()||[]).filter(p=>{
    const commentMatch=(p.comments||[]).some(c=>[c.name,c.text].some(v=>String(v||'').toLowerCase().includes(q)));
    return commentMatch||[p.text,p.name,p.handle].some(v=>String(v||'').toLowerCase().includes(q));
  });
  return {users,communities,events,posts};
}
function closeLiveSearch() {
  const box=$el('#search-live');
  if(box)box.hidden=true;
}
function renderLiveSearch(raw) {
  const box=$el('#search-live');
  if(!box)return;
  const term=String(raw||'').trim();
  if(!term){box.hidden=true;box.innerHTML='';return}
  const {users,communities,events,posts}=searchSite(term);
  const parts=[];
  if(users.length){
    parts.push('<div class="search-live-group"><h3>People</h3>'+users.slice(0,4).map(p=>
      '<a class="search-live-item" href="'+profileLink(p)+'"><img class="avatar" src="'+escapeUI(p.avatar)+'" alt=""><span class="name-pair"><strong>'+escapeUI(p.name)+'</strong><small>'+escapeUI(p.handle)+'</small></span></a>'
    ).join('')+'</div>');
  }
  if(communities.length){
    parts.push('<div class="search-live-group"><h3>Communities</h3>'+communities.slice(0,4).map(c=>
      '<a class="search-live-item" href="#community-'+encodeURIComponent(c.id)+'">'+thumb(c)+'<span class="name-pair"><strong>'+escapeUI(c.name)+'</strong><small>'+escapeUI(c.type)+'</small></span></a>'
    ).join('')+'</div>');
  }
  if(events.length){
    parts.push('<div class="search-live-group"><h3>Events</h3>'+events.slice(0,3).map(ev=>
      '<button type="button" class="search-live-item" data-event-id="'+escapeUI(ev.id)+'"><span class="search-live-icon">'+uiIcon('events')+'</span><span class="name-pair"><strong>'+escapeUI(ev.title)+'</strong><small>'+escapeUI([ev.date,ev.location].filter(Boolean).join(' · ')||'Event')+'</small></span></button>'
    ).join('')+'</div>');
  }
  if(posts.length){
    parts.push('<div class="search-live-group"><h3>Posts</h3>'+posts.slice(0,4).map(p=>{
      const snippet=String(p.text||'Photo post').replace(/\s+/g,' ').trim().slice(0,90);
      return '<a class="search-live-item" href="#post-'+encodeURIComponent(p.id)+'"><img class="avatar" src="'+escapeUI(p.avatar)+'" alt=""><span class="name-pair"><strong>'+escapeUI(p.name)+'</strong><small>'+escapeUI(snippet)+'</small></span></a>';
    }).join('')+'</div>');
  }
  const footer='<a class="search-live-all" href="#search/'+encodeURIComponent(term)+'">'+uiIcon('search')+'<span>'+(parts.length?'See all results for “'+escapeUI(term)+'”':'No matches for “'+escapeUI(term)+'”')+'</span></a>';
  box.innerHTML=parts.join('')+footer;
  box.hidden=false;
}
function toggleNav(open) {
  const on=open??!document.body.classList.contains('nav-open');
  document.body.classList.toggle('nav-open',on);$el('#nav-scrim').hidden=!on;
  $el('.mobile-menu').setAttribute('aria-expanded',String(on));
}
function shellDialog(title,html) {
  const el=$el('#dialog');
  el.className='shell-dialog';
  delete el.dataset.kind;
  el.removeAttribute('aria-labelledby');
  el.setAttribute('aria-label',title);
  $el('#dialog-content').innerHTML='<div class="dialog-head"><h2>'+escapeUI(title)+'</h2><button class="icon-button" data-shell-close aria-label="Close">'+uiIcon('close')+'</button></div><div class="dialog-body">'+html+'</div>';
  if(!el.open)el.showModal();
}
const openDialogClose=()=>{if($el('#dialog').open)$el('#dialog').close()};
function personButton(p,contact=false) {
  if(!contact) return '<a class="directory-person" href="'+profileLink(p)+'"><img class="avatar" src="'+escapeUI(p.avatar)+'" alt=""><span class="name-pair"><strong>'+escapeUI(p.name)+'</strong><small>'+escapeUI(p.handle)+'</small></span>'+uiIcon('chevron-right')+'</a>';
  return '<button class="directory-person" data-contact="'+escapeUI(p.name)+'"><img class="avatar" src="'+escapeUI(p.avatar)+'" alt=""><span class="name-pair"><strong>'+escapeUI(p.name)+'</strong><small>'+escapeUI(p.handle)+'</small></span>'+uiIcon('message')+'</button>';
}
function communityButton(c) {
  const joined=isJoinedCommunity(c.id);
  const meta=[c.type,c.author?'by '+c.author:'',joined?'Joined':''].filter(Boolean).join(' · ');
  return '<a class="directory-person" href="#community-'+encodeURIComponent(c.id)+'">'+thumb(c)+'<span class="name-pair"><strong>'+escapeUI(c.name)+'</strong><small>'+escapeUI(meta)+'</small></span>'+uiIcon('chevron-right')+'</a>';
}
function eventCardMarkup(ev, inDialog=false) {
  const rsvps=storeRead('event-rsvps',{});
  const going=Boolean(rsvps[ev.id]);
  return (ev.photo?'<img src="'+escapeUI(ev.photo)+'" class="large-event-art" alt="'+escapeUI(ev.title)+'">':'')
    +'<div class="event-details">'
    +(ev.date?'<p class="event-date">'+escapeUI(ev.date)+'</p>':'')
    +'<h3>'+escapeUI(ev.title)+'</h3>'
    +(ev.details?'<p>'+escapeUI(ev.details)+'</p>':'')
    +(ev.location?'<div>'+uiIcon('pin')+escapeUI(ev.location)+'</div>':'')
    +'<div>'+uiIcon('users')+'Hosted by '+escapeUI(ev.author)+'</div>'
    +'<div class="event-item-actions">'
    +'<button class="primary-button" type="button" data-rsvp="'+escapeUI(ev.id)+'">'+(going?'✓ Going':'Attend event')+'</button>'
    +'<a class="pv-btn" href="#post-'+encodeURIComponent(ev.id)+'"'+(inDialog?' data-shell-close':'')+'>View in feed</a>'
    +'</div></div>';
}
function renderAlternate(community) {
  const v=$el('#alternate-view');
  if(currentView==='friends') {
    const followed=typeof followingList==='function'?followingList():[];
    const combined=[...followed,...people.filter(p=>!followed.some(f=>f.key===profileKey(p)))];
    v.innerHTML='<div class="card directory"><h2>Following</h2>'+(combined.length?combined.map(p=>personButton(p)).join(''):'<p class="muted">You’re not following anyone yet.</p>')+'</div>';
  }
  if(currentView==='communities') {
    const list=getCommunities();
    const header='<div class="events-head"><h2>Communities &amp; groups</h2><button class="primary-button" type="button" data-compose="community">'+uiIcon('plus')+' Create community</button></div>';
    v.innerHTML='<div class="card directory'+(list.length?'':' events-empty')+'">'+header+(list.length?list.map(communityButton).join(''):'<p class="muted">No communities yet. Create one for your village or interest group!</p>')+'</div>';
  }
  if(community) {
    const joined=isJoinedCommunity(community.id);
    v.innerHTML='<article class="card community-page">'
      +(community.photo?'<img class="community-cover-img" src="'+escapeUI(community.photo)+'" alt="'+escapeUI(community.name)+'">':'')
      +'<div class="community-page-body">'+thumb(community)
      +'<h2>'+escapeUI(community.name)+'</h2>'
      +'<p class="muted">'+escapeUI(community.type)+(community.author?' · Created by '+escapeUI(community.author):'')+'</p>'
      +(community.desc?'<p>'+escapeUI(community.desc)+'</p>':'')
      +'<div class="pv-actions">'
      +'<button type="button" class="'+(joined?'pv-btn is-following':'primary-button')+' pv-follow" data-join-community="'+escapeUI(community.id)+'" aria-pressed="'+joined+'">'+uiIcon(joined?'check':'plus')+(joined?'Joined':'Join community')+'</button>'
      +'<button type="button" class="pv-btn" data-compose-group="'+escapeUI(community.id)+'">'+uiIcon('plus')+' Post in group</button>'
      +'<button type="button" class="pv-btn pv-share" data-share-community="'+escapeUI(community.id)+'" aria-label="Share community" title="Share community">'+uiIcon('arrow-up-right')+'</button>'
      +'</div></div></article>';
  }
  if(currentView==='events') {
    const events=window.Square?.events?.()||[];
    const header='<div class="card directory events-head"><h2>Events</h2><button class="primary-button" type="button" data-compose="event">'+uiIcon('plus')+' Create event</button></div>';
    v.innerHTML=events.length
      ? '<div class="events-list">'+header+events.map(ev=>'<article class="card event-full">'+eventCardMarkup(ev)+'</article>').join('')+'</div>'
      : '<div class="card directory events-empty"><div class="events-head"><h2>Events</h2><button class="primary-button" type="button" data-compose="event">'+uiIcon('plus')+' Create event</button></div><p class="muted">No upcoming events yet.</p></div>';
  }
  if(currentView==='search') {
    const {users,communities,events,posts}=searchSite(searchTerm);
    const sections=[];
    if(users.length) sections.push('<section class="search-section"><h3>People</h3>'+users.map(p=>personButton(p)).join('')+'</section>');
    if(communities.length) sections.push('<section class="search-section"><h3>Communities</h3>'+communities.map(communityButton).join('')+'</section>');
    if(events.length) sections.push('<section class="search-section"><h3>Events</h3>'+events.map(ev=>'<button type="button" class="directory-person" data-event-id="'+escapeUI(ev.id)+'">'+uiIcon('events')+'<span class="name-pair"><strong>'+escapeUI(ev.title)+'</strong><small>'+escapeUI([ev.date,ev.location].filter(Boolean).join(' · ')||'Hosted by '+ev.author)+'</small></span>'+uiIcon('chevron-right')+'</button>').join('')+'</section>');
    if(posts.length) sections.push('<section class="search-section"><h3>Posts</h3>'+posts.map(p=>'<a class="search-post" href="#post-'+encodeURIComponent(p.id)+'"><strong>'+escapeUI(p.name)+'</strong><span>'+escapeUI(p.text||'Photo post')+'</span></a>').join('')+'</section>');
    v.innerHTML='<div class="card directory"><h2>Results for “'+escapeUI(searchTerm)+'”</h2>'+(sections.length?sections.join(''):'<p class="muted">No matches. Try a user name, @handle, community, event, or keyword from a post.</p>')+'</div>';
  }
}
function contactDialog(name) {
  if (!me.uid) { window.velloreAccount.prompt('Sign in to send a message.'); return; }
  const p=people.find(p=>p.name===name);if(!p)return;
  const msgs=storeRead('messages',{})[name]||[];
  shellDialog(p.name,'<div class="chat-contact"><img class="avatar" src="'+p.avatar+'" alt=""><span>'+p.handle+'</span></div><div class="chat-log">'+(msgs.length?msgs.map(m=>'<p>'+escapeUI(m)+'</p>').join(''):'<span class="muted">Start a conversation with '+p.name.split(' ')[0]+'.</span>')+'</div><form id="chat-form" data-name="'+p.name+'"><input required maxlength="2000" aria-label="Message" placeholder="Write a message…"><button class="primary-button" aria-label="Send message">'+uiIcon('send')+'</button></form>');
  const log=$el('.chat-log');log.scrollTop=log.scrollHeight;$el('#chat-form input').focus();
}
function openProfile(name=me.name) {
  const p=[me,...people].find(p=>p.name===name);if(!p)return;
  openDialogClose();
  toggleNav(false);
  location.hash=profileLink(p);
}
function notifAge(ms) {
  if (!ms) return '';
  const m = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (!m) return 'Just now';
  if (m < 60) return m + 'm ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + 'h ago';
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
let cachedNotifications = [];
function buildNotificationsList(remote) {
  const clearedAt = storeRead('notifications-cleared-at', 0);
  const postItems = (window.Square?.posts?.() || [])
    .filter(p => p.uid && p.uid !== me.uid && (p.created || 0) > clearedAt)
    .slice(0, 10)
    .map(p => ({
      id: 'post_' + p.id,
      type: 'post',
      actorUid: p.uid,
      actorName: p.name,
      actorAvatar: p.avatar,
      targetId: p.id,
      preview: p.text || 'Photo post',
      created: p.created || 0,
      remote: false
    }));
  const remoteItems = (remote || []).filter(n => (n.created || 0) >= clearedAt).map(n => ({ ...n, remote: true }));
  return [...remoteItems, ...postItems].sort((a, b) => (b.created || 0) - (a.created || 0));
}
function updateNotificationBadge(items) {
  const btn = $el('#notification-button');
  if (!btn) return;
  if (!me.uid) { btn.classList.remove('unread'); return; }
  const seenAt = storeRead('notifications-seen-at', 0);
  const hasUnread = items.some(n => (n.created || 0) > seenAt);
  btn.classList.toggle('unread', hasUnread);
}
async function refreshNotifications() {
  if (!me.uid) return [];
  const remote = await (window.Square?.loadNotifications?.() || Promise.resolve([]));
  cachedNotifications = buildNotificationsList(remote);
  updateNotificationBadge(cachedNotifications);
  return cachedNotifications;
}
function notificationItemHtml(n) {
  const href = n.type === 'follow'
    ? '#profile/member-' + encodeURIComponent(n.actorUid || n.targetId)
    : '#post-' + encodeURIComponent(n.targetId);
  const actionText = n.type === 'follow' ? 'started following you.'
    : n.type === 'like' ? 'liked your post.'
    : n.type === 'comment' ? 'commented on your post.'
    : 'shared a new post.';
  const snippet = n.preview ? '<small class="notif-preview">' + escapeUI(n.preview) + '</small>' : '';
  const when = notifAge(n.created);
  return '<a class="directory-person notif-row" href="' + href + '" data-shell-close>'
    + '<img class="avatar" src="' + escapeUI(n.actorAvatar || asset('bulls-logo-48.png')) + '" alt="">'
    + '<span class="name-pair"><strong>' + escapeUI(n.actorName) + ' ' + actionText + '</strong>' + snippet + (when ? '<small>' + escapeUI(when) + '</small>' : '') + '</span>'
    + uiIcon('chevron-right') + '</a>';
}
function renderNotificationsDialog(items) {
  const body = items.length
    ? '<div class="notif-head"><span class="muted">' + items.length + (items.length === 1 ? ' update' : ' updates') + '</span><button type="button" class="text-btn" id="clear-notifications">Clear all</button></div>'
      + items.map(notificationItemHtml).join('')
    : '<p class="muted">No notifications yet.</p>';
  shellDialog('Notifications', body);
  const clearBtn = $el('#clear-notifications');
  if (clearBtn) {
    clearBtn.onclick = async () => {
      clearBtn.disabled = true;
      const remoteIds = items.filter(n => n.remote).map(n => n.id);
      if (remoteIds.length) await window.Square?.clearNotifications?.(remoteIds);
      const now = Date.now();
      storeWrite('notifications-cleared-at', now);
      storeWrite('notifications-seen-at', now);
      cachedNotifications = [];
      updateNotificationBadge([]);
      renderNotificationsDialog([]);
    };
  }
}
function act(kind) {
  if(!me.uid && ['profile','messages','notifications'].includes(kind)){window.velloreAccount.prompt();return}
  switch(kind) {
    case 'menu':toggleNav();break;
    case 'profile':openProfile();break;
    case 'create-story':window.Square.createStory();break;
    case 'all-stories':shellDialog('Stories','<button class="directory-person" data-action="create-story"><span class="add-story">'+uiIcon('plus')+'</span><strong>Create a story</strong></button>'+window.Square.stories().map(s=>'<button class="directory-person" data-story="'+escapeUI(s.id)+'"><span class="story-ring"><img class="avatar" src="'+escapeUI(s.avatar)+'" alt=""></span><span class="name-pair"><strong>'+escapeUI(s.name)+'</strong><small>'+escapeUI(s.time)+'</small></span>'+uiIcon('chevron-right')+'</button>').join(''));break;
    case 'messages':shellDialog('Messages',people.length?people.map(p=>personButton(p,true)).join(''):'<p class="muted">No conversations yet.</p>');break;
    case 'notifications':
      storeWrite('notifications-seen-at', Date.now());
      $el('#notification-button').classList.remove('unread');
      renderNotificationsDialog(cachedNotifications.length ? cachedNotifications : buildNotificationsList([]));
      refreshNotifications().then(fresh => {
        if ($el('#dialog').open && $el('#dialog').getAttribute('aria-label') === 'Notifications') renderNotificationsDialog(fresh);
      });
      break;
    case 'settings':
      shellDialog('Settings',`<div class="account-settings"><strong>${escapeUI(me.name)}</strong><button type="button" class="pv-btn" id="account-sign-out">${me.uid?'Sign out':'Sign in'}</button></div>
        <label class="setting-row">Theme<select id="theme-setting">
        <option value="light">Light</option><option value="dark">Dark</option><option value="system">Use device setting</option>
        </select></label>
        <label class="setting-row">Default feed order<select id="sort-setting">
        <option value="default">For you</option><option value="latest">Most recent</option><option value="popular">Most liked</option>
        </select></label>`);
      $el('#theme-setting').value=themePreference;
      $el('#sort-setting').value=sortMode;
      $el('#account-sign-out').onclick=async event=>{
        if(!me.uid){openDialogClose();window.velloreAccount.prompt();return}
        const button=event.currentTarget;
        button.disabled=true;
        try{await window.velloreAccount.signOut()}catch{button.disabled=false;window.Square.toast('Sign-out failed. Please try again.')}
      };
      break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a');
  if(!e.target.closest('#search-form'))closeLiveSearch();
  if(!e.target.closest('#sort-wrap')){$el('#sort-menu').hidden=true;$el('#sort-toggle').setAttribute('aria-expanded','false')}
  if(!b){if(e.target===$el('#dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)openDialogClose()}return}
  if(b.matches('[data-shell-close]'))openDialogClose();
  if(b.dataset.compose)window.Square.compose(b.dataset.compose);
  if(b.dataset.composeGroup){
    const grp=getCommunities().find(c=>c.id===b.dataset.composeGroup);
    if(grp)window.Square.compose('text','',grp);
  }
  if(b.dataset.joinCommunity){
    const cid=b.dataset.joinCommunity;
    if(!me.uid){window.velloreAccount.prompt('Sign in or create an account to join communities.');return}
    const list=joinedCommunities();
    const exists=list.includes(cid);
    const next=exists?list.filter(x=>x!==cid):[cid,...list];
    if(storeWrite('joined-communities',next)){
      const c=getCommunities().find(item=>item.id===cid);
      renderAlternate(c);
      window.Square.toast(exists?'Left '+(c?.name||'community')+'.':'Joined '+(c?.name||'community')+'!');
    }
  }
  if(b.dataset.shareCommunity){
    const url=new URL(location.href);url.hash='community-'+encodeURIComponent(b.dataset.shareCommunity);
    navigator.clipboard.writeText(url.href).then(()=>window.Square.toast('Community link copied.')).catch(()=>{
      shellDialog('Share community','<label class="form-field">Community link<input id="comm-share-link" readonly value="'+escapeUI(url.href)+'"></label>');
      $el('#comm-share-link')?.select();
    });
  }
  if(b.dataset.action){if(b.closest('#dialog')&&b.dataset.action==='create-story')openDialogClose();act(b.dataset.action)}
  if(b.dataset.story){openDialogClose();window.Square.story(b.dataset.story)}
  if(b.dataset.contact)contactDialog(b.dataset.contact);
  if(b.dataset.person)openProfile(b.dataset.person);
  if(b.dataset.eventId){
    const ev=(window.Square?.events?.()||[]).find(item=>item.id===b.dataset.eventId);
    if(ev)shellDialog('Event details',eventCardMarkup(ev,true));
  }
  if(b.hasAttribute('data-rsvp')){
    const eventId=b.dataset.rsvp;
    if(!me.uid){openDialogClose();window.velloreAccount.prompt('Sign in to attend this event.');return}
    const rsvps=storeRead('event-rsvps',{});
    const attending=!rsvps[eventId];
    rsvps[eventId]=attending;
    if(storeWrite('event-rsvps',rsvps)){
      document.querySelectorAll('[data-rsvp]').forEach(btn=>{if(btn.dataset.rsvp===eventId)btn.textContent=attending?'✓ Going':'Attend event'});
      window.Square.toast(attending?'You’re going to this event.':'Attendance updated.');
    }
  }
  if(b.id==='sort-toggle'){$el('#sort-menu').hidden=!$el('#sort-menu').hidden;b.setAttribute('aria-expanded',String(!$el('#sort-menu').hidden))}
  if(b.dataset.sort){sortMode=b.dataset.sort;storeWrite('sort',sortMode);$el('#sort-menu').hidden=true;$el('#sort-toggle').setAttribute('aria-expanded','false');showRoute()}
  if(b.matches('.sidebar a,.brand,.search-live a,.search-live button')) {
    toggleNav(false);
    closeLiveSearch();
  }
});
document.addEventListener('input',e=>{
  if(e.target.id!=='global-search')return;
  const val=e.target.value;
  renderLiveSearch(val);
  if(currentView==='search') {
    searchTerm=val.trim();
    renderAlternate();
  }
});
document.addEventListener('focusin',e=>{
  if(e.target.id==='global-search'&&e.target.value.trim())renderLiveSearch(e.target.value);
});
document.addEventListener('submit',e=>{
  if(e.target.id==='search-form'){e.preventDefault();closeLiveSearch();const q=$el('#global-search').value.trim();if(q){location.hash='search/'+encodeURIComponent(q);$el('#global-search').blur()}else location.hash='feed'}
  if(e.target.id==='chat-form'){e.preventDefault();const name=e.target.dataset.name,text=e.target.querySelector('input').value.trim();if(!text)return;const all=storeRead('messages',{});all[name]=[...(all[name]||[]),text];if(storeWrite('messages',all))contactDialog(name)}
});
document.addEventListener('change',e=>{
  if(e.target.id==='theme-setting'){
    applyTheme(e.target.value);
    storeWrite('theme',themePreference);
  }
  if(e.target.id==='sort-setting'){sortMode=e.target.value;storeWrite('sort',sortMode);showRoute();window.Square.toast('Feed order saved.')}
});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,select,[contenteditable=true]')&&!$el('#dialog').open){e.preventDefault();$el('#global-search').focus()}
  if(e.key==='Escape'){toggleNav(false);closeLiveSearch();$el('#sort-menu').hidden=true;$el('#sort-toggle').setAttribute('aria-expanded','false')}
});
window.addEventListener('hashchange',showRoute);
window.addEventListener('square:stories',renderStories);
document.addEventListener('square:stories',renderStories);
document.addEventListener('square:posts',()=>{
  renderCommunityNav();
  renderUpcomingEvent();
  refreshNotifications();
  if($el('#global-search')?.value.trim()&&!$el('#search-live')?.hidden)renderLiveSearch($el('#global-search').value);
  if(location.hash.startsWith('#community-')||['communities','events','search'].includes(currentView))showRoute();
});
function initializeVillage(){
  buildShell();renderStories();showRoute();
  refreshNotifications();
  if(me.uid) setInterval(()=>{ if(!document.hidden) refreshNotifications(); }, 30000);
}
