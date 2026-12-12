const profileDetails = {};
function profileKey(person) {
  return person.uid ? 'member-' + encodeURIComponent(person.uid) : person.handle.slice(1);
}
function profileLink(person,tab='posts') {
  return '#profile/'+profileKey(person)+(tab==='posts'?'':'/'+tab);
}
function followingList() {
  return me.uid ? storeRead('following', []) : [];
}
function isFollowing(person) {
  const key = profileKey(person);
  return followingList().some(item => item.key === key);
}
function profileTabs(person) {
  return person===me?['posts','replies','photos','following']:['posts','replies','photos'];
}
function readProfileRoute(slug) {
  const [route,handle,tab='posts']=slug.split('/');
  if(route!=='profile')return null;
  const member=handle?.startsWith('member-') && (
    window.Square?.posts().find(post=>post.uid && 'member-'+encodeURIComponent(post.uid)===handle) ||
    followingList().find(item=>item.key===handle)
  );
  const person=me.uid&&(!handle||handle==='member-'+encodeURIComponent(me.uid))?me:member||people.find(p=>p.handle.slice(1)===handle);
  if(!person)return null;
  const normalizedTab=tab==='friends'?'following':tab;
  return {person,tab:profileTabs(person).includes(normalizedTab)?normalizedTab:'posts'};
}
function profileInfo(person) {
  const defaults=person.uid?{role:'Community member',location:'',bio:'',interests:[]}:(profileDetails[person.handle.slice(1)]||{role:'',location:'',bio:'',interests:[]});
  return person===me ? {...defaults,...storeRead('profile-details',{}),interests:defaults.interests} : defaults;
}
function renderProfile({person,tab}) {
  const info=profileInfo(person);
  const own=person===me;
  const followed=!own && isFollowing(person);
  const following=followingList();
  const all=window.Square.posts();
  const byPerson=item=>person.uid?item.uid===person.uid:!item.uid&&item.name===person.name;
  const posts=all.filter(byPerson);
  const replies=all.flatMap(post=>post.comments.filter(byPerson).map(c=>({post,text:c.text})));
  const postUrl=p=>'#post-'+encodeURIComponent(p.id);
  const link=profileLink(person);
  const interestIds = own ? joinedCommunities() : info.interests;
  const interests=interestIds.map(id=>getCommunities().find(c=>c.id===id)).filter(Boolean);
  let content='';
  if(tab==='posts') {
    content=posts.map(post=>`<a class="pv-post" href="${postUrl(post)}">${post.photos[0]?`<img src="${escapeUI(post.photos[0])}" alt="">`:''}<span><small>${escapeUI(post.time)}</small><span>${escapeUI(post.text||'Photo post')}</span></span>${uiIcon('chevron-right')}</a>`).join('');
  }else if(tab==='photos') {
    const photos=posts.flatMap(post=>post.photos.map((src,i)=>`<a href="${postUrl(post)}" aria-label="Open post for photo ${i+1} by ${escapeUI(person.name)}"><img src="${escapeUI(src)}" alt="${escapeUI(post.alt?.[i]||'Photo by '+person.name)}"></a>`));
    if(photos.length)content='<div class="pv-gallery">'+photos.join('')+'</div>';
  }else if(tab==='replies') {
    content=replies.map(({post,text})=>`<a class="pv-post" href="${postUrl(post)}"><span><small>Reply to ${escapeUI(post.name)}</small><span>${escapeUI(text)}</span></span>${uiIcon('chevron-right')}</a>`).join('');
  }else content=[...following,...people.filter(p=>!following.some(f=>f.key===profileKey(p)))].map(p=>personButton(p)).join('');
  if(!content)content=`<div class="pv-empty"><strong>${tab==='following'?'Not following anyone yet':'No '+tab+' yet'}</strong>${own&&tab==='posts'?'<button class="pv-btn" data-compose="text">Create a post</button>':''}</div>`;
  const actionMarkup = own
    ? '<button class="pv-btn" data-profile-edit>Edit profile</button>'
    : `<button type="button" class="${followed?'pv-btn is-following':'primary-button'} pv-follow" data-profile-follow aria-pressed="${followed}">${uiIcon(followed?'check':'plus')}${followed?'Following':'Follow'}</button>${person.uid?'':`<button class="pv-btn" data-contact="${escapeUI(person.name)}">${uiIcon('message')}Message</button>`}`;
  $el('#alternate-view').innerHTML=`<article class="card pv-card">
    <div class="pv-cover"></div><div class="pv-sheet">
    <img class="pv-avatar" src="${escapeUI(person.avatar)}" alt="${escapeUI(person.name)}">
    <div class="pv-handle">${escapeUI(person.handle)}</div><h2>${escapeUI(person.name)}</h2>
    <p class="pv-meta">${[info.role,info.location].filter(Boolean).map(escapeUI).join(' <span>·</span> ')}</p>
    <div class="pv-tags">${interests.map(c=>`<a href="#community-${c.id}" class="pv-tag pv-${c.id}">${escapeUI(c.type)}</a>`).join('')}</div>
    <div class="pv-counts"><a href="${link}"><b>${posts.length}</b> ${posts.length===1?'post':'posts'}</a>${own?`<a href="${profileLink(person,'following')}"><b>${following.length}</b> following</a>`:`<a href="${profileLink(person,'replies')}"><b>${replies.length}</b> ${replies.length===1?'reply':'replies'}</a>`}</div>
    <div class="pv-about"><h3>About</h3><p>${escapeUI(info.bio)}</p></div>
    <div class="pv-actions">${actionMarkup}<button class="pv-btn pv-share" data-profile-share aria-label="Share profile" title="Share profile">${uiIcon('arrow-up-right')}</button></div>
    <nav class="pv-tabs" aria-label="Profile sections">${profileTabs(person).map(t=>`<a href="${profileLink(person,t)}" ${t===tab?'aria-current="page"':''}>${t[0].toUpperCase()+t.slice(1)}</a>`).join('')}</nav>
    <section class="pv-content" aria-label="${escapeUI(tab)}">${content}</section></div></article>`;
}
document.addEventListener('click',async event=>{
  const route=readProfileRoute(location.hash.slice(1));
  if(!route)return;
  if(event.target.closest('[data-profile-follow]')&&route.person!==me){
    if(!me.uid){window.velloreAccount.prompt('Sign in or create an account to follow members.');return}
    const key=profileKey(route.person);
    const list=followingList();
    const exists=list.some(item=>item.key===key);
    const next=exists
      ? list.filter(item=>item.key!==key)
      : [{key,uid:route.person.uid||'',name:route.person.name,handle:route.person.handle,avatar:route.person.avatar},...list];
    if(storeWrite('following',next)){
      renderProfile(route);
      window.Square.toast(exists?'Unfollowed '+route.person.name+'.':'Following '+route.person.name+'.');
      if(!exists && route.person.uid && route.person.uid!==me.uid){
        window.Square.notify?.({ id:'follow_'+route.person.uid+'_'+me.uid, recipientUid:route.person.uid, type:'follow', targetId:me.uid, preview:'' });
      }
    }
    return;
  }
  if(event.target.closest('[data-profile-edit]')&&route.person===me){
    const p=profileInfo(me);
    shellDialog('Edit profile',`<form id="pv-form">
      <label>Role<input name="role" maxlength="60" value="${escapeUI(p.role)}"></label>
      <label>Location<input name="location" maxlength="90" value="${escapeUI(p.location)}"></label>
      <label>About<textarea name="bio" rows="4" maxlength="350">${escapeUI(p.bio)}</textarea></label>
      <button class="primary-button">Save changes</button></form>`);
  }
  if(event.target.closest('[data-profile-share]')){
    const url=new URL(location.href);url.hash=profileLink(route.person);
    try{await navigator.clipboard.writeText(url.href);window.Square.toast('Profile link copied.')}
    catch{shellDialog('Share profile',`<label class="form-field">Profile link<input id="pv-link" readonly value="${escapeUI(url.href)}"></label>`);$el('#pv-link').select()}
  }
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='pv-form')return;
  event.preventDefault();
  const data=new FormData(event.target);
  const details=Object.fromEntries(['role','location','bio'].map(key=>[key,data.get(key).trim()]));
  if(storeWrite('profile-details',details)){openDialogClose();showRoute();window.Square.toast('Profile updated.')}
});
document.addEventListener('square:posts',()=>{
  const profile=readProfileRoute(location.hash.slice(1));
  if(profile){if(currentView==='profile')renderProfile(profile);else showRoute()}
});
