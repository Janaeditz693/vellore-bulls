const profileDetails = {};
const coverPresets = {
  default: '',
  persian: 'linear-gradient(135deg, #27187E, #5842c3)',
  saffron: 'linear-gradient(135deg, #C8553D, #FCA311)',
  forest: 'linear-gradient(135deg, #1b4332, #40916c)',
  navy: 'linear-gradient(135deg, #000F08, #14213D)'
};
const interestChoices = ['Farming', 'Markets', 'Sports', 'Photography', 'Tech', 'Education', 'Music', 'Cooking'];
function normalizeHandle(raw, fallbackName) {
  const clean = String(raw || '').trim().replace(/^@+/, '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}_]/gu, '');
  if (clean) return '@' + clean.slice(0, 32);
  return '@' + (String(fallbackName || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '') || 'member');
}
function socialUrl(kind, raw) {
  const v = String(raw || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  const clean = v.replace(/^@+/, '').replace(/\s+/g, '');
  if (!clean) return '';
  if (kind === 'instagram') return 'https://instagram.com/' + encodeURIComponent(clean);
  if (kind === 'youtube') return 'https://youtube.com/@' + encodeURIComponent(clean);
  if (v.includes('.')) return 'https://' + v;
  return '';
}
function socialLabel(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    if (host.includes('instagram')) return 'Instagram';
    if (host.includes('youtube') || host === 'youtu.be') return 'YouTube';
    if (host === 'x.com' || host.includes('twitter')) return 'X';
    if (host.includes('facebook') || host === 'fb.com') return 'Facebook';
    if (host.includes('threads')) return 'Threads';
    if (host.includes('whatsapp') || host === 'wa.me') return 'WhatsApp';
    if (host.includes('linkedin')) return 'LinkedIn';
    return host;
  } catch { return 'Link'; }
}
function socialIconSvg(label) {
  if (label === 'Instagram') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
  if (label === 'YouTube') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9.5 5 2.5-5 2.5Z" fill="currentColor" stroke="none"/></svg>';
  return uiIcon('arrow-up-right');
}
async function resizeProfilePhoto(file, maxW, maxH, square = false) {
  if (!file?.type.startsWith('image/')) throw new Error('Choose an image file.');
  const address = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = address;
    await img.decode();
    const canvas = document.createElement('canvas');
    if (square) {
      const size = Math.min(maxW, maxH);
      canvas.width = size;
      canvas.height = size;
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    } else {
      const factor = Math.min(1, maxW / img.width, maxH / img.height);
      canvas.width = Math.max(1, Math.round(img.width * factor));
      canvas.height = Math.max(1, Math.round(img.height * factor));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    return canvas.toDataURL('image/jpeg', .82);
  } finally {
    URL.revokeObjectURL(address);
  }
}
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
  const defaults=person.uid?{role:'Community member',location:'',bio:'',instagram:'',youtube:'',socialLink:'',website:'',skills:[],cover:'',coverStyle:'default',interests:[]}:(profileDetails[person.handle.slice(1)]||{role:'',location:'',bio:'',instagram:'',youtube:'',socialLink:'',website:'',skills:[],cover:'',coverStyle:'default',interests:[]});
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
  const coverStyleAttr = info.cover
    ? ` style="background-image:url('${escapeUI(info.cover)}');background-size:cover;background-position:center;"`
    : (info.coverStyle && coverPresets[info.coverStyle] ? ` style="background:${coverPresets[info.coverStyle]};"` : '');
  const socialLinks = [
    ['instagram', info.instagram],
    ['youtube', info.youtube],
    ['other', info.socialLink || info.website]
  ].map(([k, val]) => socialUrl(k, val)).filter(Boolean);
  const socialMarkup = socialLinks.length
    ? `<div class="pv-socials">${socialLinks.map(u => {
        const lbl = socialLabel(u);
        return `<a class="pv-social-pill" href="${escapeUI(u)}" target="_blank" rel="noopener noreferrer">${socialIconSvg(lbl)}<span>${escapeUI(lbl)}</span></a>`;
      }).join('')}</div>`
    : '';
  const skillTags = (Array.isArray(info.skills) ? info.skills : []).map(s => `<span class="pv-tag pv-skill">${escapeUI(s)}</span>`).join('');
  $el('#alternate-view').innerHTML=`<article class="card pv-card">
    <div class="pv-cover"${coverStyleAttr}></div><div class="pv-sheet">
    <img class="pv-avatar" src="${escapeUI(person.avatar)}" alt="${escapeUI(person.name)}">
    <div class="pv-handle">${escapeUI(person.handle)}</div><h2>${escapeUI(person.name)}</h2>
    <p class="pv-meta">${[info.role,info.location].filter(Boolean).map(escapeUI).join(' <span>·</span> ')}</p>
    ${socialMarkup}
    <div class="pv-tags">${interests.map(c=>`<a href="#community-${c.id}" class="pv-tag pv-${c.id}">${escapeUI(c.type)}</a>`).join('')}${skillTags}</div>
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
    const chosenSkills = new Set(Array.isArray(p.skills) ? p.skills : []);
    const activeCoverStyle = p.coverStyle || 'default';
    shellDialog('Edit profile',`<form id="pv-form">
      <div class="pv-edit-media">
        <div class="pv-edit-avatar-row">
          <img id="pv-edit-avatar-img" src="${escapeUI(me.avatar)}" alt="">
          <div class="pv-edit-media-btns">
            <label class="pv-btn">Change photo<input type="file" id="pv-avatar-file" accept="image/*" hidden></label>
            <button type="button" class="text-btn" id="pv-avatar-reset">Reset</button>
          </div>
        </div>
        <div class="pv-edit-cover-row">
          <div class="pv-cover-swatches" role="group" aria-label="Cover theme">
            ${Object.entries(coverPresets).map(([key, grad]) =>
              `<button type="button" class="pv-swatch${!p.cover && activeCoverStyle===key?' is-active':''}" data-cover-style="${key}" style="${grad?`background:${grad}`:''}" aria-label="${key} cover"></button>`).join('')}
          </div>
          <label class="pv-btn">Cover photo<input type="file" id="pv-cover-file" accept="image/*" hidden></label>
          <button type="button" class="text-btn" id="pv-cover-clear" ${p.cover?'':'hidden'}>Remove cover</button>
        </div>
      </div>
      <div class="pv-edit-grid">
        <label>Display name<input name="displayName" required maxlength="80" value="${escapeUI(me.name)}"></label>
        <label>Handle<input name="handle" maxlength="33" value="${escapeUI(me.handle)}"></label>
      </div>
      <div class="pv-edit-grid">
        <label>Role<input name="role" maxlength="60" placeholder="e.g. Farmer, Designer" value="${escapeUI(p.role)}"></label>
        <label>Location<input name="location" maxlength="90" placeholder="e.g. Vellore, Tamil Nadu" value="${escapeUI(p.location)}"></label>
      </div>
      <div class="pv-edit-field">
        <span>Social media links</span>
        <div class="pv-edit-grid">
          <input name="instagram" maxlength="160" aria-label="Instagram" placeholder="Instagram (@username or link)" value="${escapeUI(p.instagram||'')}">
          <input name="youtube" maxlength="160" aria-label="YouTube" placeholder="YouTube (@channel or link)" value="${escapeUI(p.youtube||'')}">
        </div>
        <input name="socialLink" maxlength="200" aria-label="Facebook, X, or other social link" placeholder="Facebook / X / WhatsApp / other link (https://...)" value="${escapeUI(p.socialLink||p.website||'')}">
      </div>
      <div class="pv-edit-field">
        <span>Interests</span>
        <div class="pv-chip-group">
          ${interestChoices.map(item => `<button type="button" class="pv-chip${chosenSkills.has(item)?' is-active':''}" data-skill="${escapeUI(item)}" aria-pressed="${chosenSkills.has(item)}">${escapeUI(item)}</button>`).join('')}
        </div>
      </div>
      <label>About<textarea name="bio" rows="3" maxlength="350" placeholder="Tell neighbours a little about yourself…">${escapeUI(p.bio)}</textarea></label>
      <input type="hidden" name="avatarData" value="${escapeUI(p.avatar || '')}">
      <input type="hidden" name="coverData" value="${escapeUI(p.cover || '')}">
      <input type="hidden" name="coverStyle" value="${escapeUI(activeCoverStyle)}">
      <button class="primary-button">Save changes</button></form>`);
    const pvForm = $el('#pv-form');
    $el('#pv-avatar-file').onchange = async ev => {
      const f = ev.target.files?.[0];
      if (!f) return;
      try {
        const data = await resizeProfilePhoto(f, 256, 256, true);
        pvForm.elements.avatarData.value = data;
        $el('#pv-edit-avatar-img').src = data;
      } catch { window.Square.toast('Could not open that photo.'); }
    };
    $el('#pv-avatar-reset').onclick = () => {
      pvForm.elements.avatarData.value = '';
      $el('#pv-edit-avatar-img').src = window.velloreAccount.defaultAvatar || 'assets/bulls-logo-48.png';
    };
    $el('#pv-cover-file').onchange = async ev => {
      const f = ev.target.files?.[0];
      if (!f) return;
      try {
        const data = await resizeProfilePhoto(f, 1100, 420, false);
        pvForm.elements.coverData.value = data;
        $el('#pv-cover-clear').hidden = false;
        pvForm.querySelectorAll('.pv-swatch').forEach(s => s.classList.remove('is-active'));
        window.Square.toast('Cover photo ready.');
      } catch { window.Square.toast('Could not open that cover photo.'); }
    };
    $el('#pv-cover-clear').onclick = () => {
      pvForm.elements.coverData.value = '';
      $el('#pv-cover-clear').hidden = true;
      const cur = pvForm.elements.coverStyle.value || 'default';
      pvForm.querySelector(`.pv-swatch[data-cover-style="${cur}"]`)?.classList.add('is-active');
    };
    pvForm.addEventListener('click', ev => {
      const sw = ev.target.closest('.pv-swatch');
      if (sw) {
        pvForm.elements.coverStyle.value = sw.dataset.coverStyle;
        pvForm.elements.coverData.value = '';
        $el('#pv-cover-clear').hidden = true;
        pvForm.querySelectorAll('.pv-swatch').forEach(s => s.classList.toggle('is-active', s === sw));
      }
      const chip = ev.target.closest('.pv-chip');
      if (chip) {
        const next = !chip.classList.contains('is-active');
        chip.classList.toggle('is-active', next);
        chip.setAttribute('aria-pressed', String(next));
      }
    });
  }
  if(event.target.closest('[data-profile-share]')){
    const url=new URL(location.href);url.hash=profileLink(route.person);
    try{await navigator.clipboard.writeText(url.href);window.Square.toast('Profile link copied.')}
    catch{shellDialog('Share profile',`<label class="form-field">Profile link<input id="pv-link" readonly value="${escapeUI(url.href)}"></label>`);$el('#pv-link').select()}
  }
});
document.addEventListener('submit',async event=>{
  if(event.target.id!=='pv-form')return;
  event.preventDefault();
  const pvForm=event.target;
  const data=new FormData(pvForm);
  const nextName=String(data.get('displayName')||'').trim()||me.name;
  const nextHandle=normalizeHandle(data.get('handle'),nextName);
  const nextAvatar=String(data.get('avatarData')||'').trim();
  const nextCover=String(data.get('coverData')||'').trim();
  const nextCoverStyle=String(data.get('coverStyle')||'default');
  const nextSkills=Array.from(pvForm.querySelectorAll('.pv-chip.is-active')).map(el=>el.dataset.skill);
  const details={
    handle:nextHandle,
    avatar:nextAvatar,
    cover:nextCover,
    coverStyle:nextCoverStyle,
    role:String(data.get('role')||'').trim(),
    location:String(data.get('location')||'').trim(),
    instagram:String(data.get('instagram')||'').trim(),
    youtube:String(data.get('youtube')||'').trim(),
    socialLink:String(data.get('socialLink')||'').trim(),
    website:'',
    bio:String(data.get('bio')||'').trim(),
    skills:nextSkills
  };
  if(storeWrite('profile-details',details)){
    me.name=nextName;
    me.handle=nextHandle;
    me.avatar=nextAvatar||window.velloreAccount.defaultAvatar||'assets/bulls-logo-48.png';
    window.velloreAccount.name=me.name;
    window.velloreAccount.handle=me.handle;
    window.velloreAccount.avatar=me.avatar;
    document.querySelectorAll('.me-img').forEach(node=>node.src=me.avatar);
    const sideName=$el('.side-profile strong');if(sideName)sideName.textContent=me.name;
    const sideHandle=$el('.side-profile small');if(sideHandle)sideHandle.textContent=me.handle;
    openDialogClose();
    showRoute();
    window.Square.toast('Profile updated.');
    window.velloreAccount.updateName?.(nextName).catch(()=>{});
  }
});
document.addEventListener('square:posts',()=>{
  const profile=readProfileRoute(location.hash.slice(1));
  if(profile){if(currentView==='profile')renderProfile(profile);else showRoute()}
});
