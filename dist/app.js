(() => {
  'use strict';

  const config = window.SquareConfig || {};
  const me = config.me;
  const key = 'vellore.social.v1:'+me.uid;
  const storiesSeen = new Set();
  const openComments = new Set();
  const publicPosts = new Map();
  const publicFeed = import('./public-feed.js');
  let filter = {};
  let toastTimer;
  let dialogVersion = 0;
  let state;
  try {
    state = me.uid ? JSON.parse(localStorage.getItem(key) || '{}') || {} : {};
  } catch {
    state = {};
  }
  state = { localPosts: [], changes: {}, stories: [], seen: [], ...state };
  state.seen.forEach(id => storiesSeen.add(id));

  function h(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  const iconPaths = {
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a16 16 0 0 1 0 18 16 16 0 0 1 0-18Z"/>',
    more: '<circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="20" cy="12" r="1" fill="currentColor"/>',
    heart: '<path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.5a5.5 5.5 0 0 0 0-7.8Z"/>',
    thumb: '<path d="M7 10h-4v11h4zM7 11c2-1 4-5 4.5-8 2-1 3.7.6 3.5 3l-.5 4H20a2 2 0 0 1 2 2.4l-1.5 6.8A2 2 0 0 1 18.5 21H10l-3-1.3Z"/>',
    comment: '<path d="M21 11.4a8.7 8.7 0 0 1-9.1 8.5 10 10 0 0 1-3.9-.8l-5 1.3 1.3-4.2A8.3 8.3 0 0 1 3 11.4a9 9 0 0 1 18 0Z"/>',
    share: '<path d="m14 3 8 7-8 7v-4C8 13 4.8 15.7 2 20c.4-6.5 3.2-12 12-13Z"/>',
    bookmark: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    left: '<path d="m14.5 5-7 7 7 7"/>',
    right: '<path d="m9.5 5 7 7-7 7"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    send: '<path d="m22 2-6.5 20-4.3-9.2L2 8.5 22 2Zm0 0L11.2 12.8"/>',
    link: '<path d="m10 13.8 4-4M8.5 16l-1 1A3.7 3.7 0 0 1 2 12l4.2-4.2a3.7 3.7 0 0 1 5.3 0m1 8.5a3.7 3.7 0 0 0 5.3 0l4.2-4.2a3.7 3.7 0 0 0-5.5-5l-1 1"/>',
    hide: '<path d="M3 3l18 18M10 5.5 12 5c6 0 10 7 10 7l-2.2 3M6.2 6.5A22 22 0 0 0 2 12s4 7 10 7a11 11 0 0 0 5-1.3"/><path d="M10 10a3 3 0 0 0 4.3 4.2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    pin: '<path d="M19 9.5c0 5.1-7 11.5-7 11.5S5 14.6 5 9.5a7 7 0 1 1 14 0Z"/><circle cx="12" cy="9.2" r="2.4"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  };
  function icon(name, size = 20) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;
  }
  function toast(message) {
    const node = document.getElementById('toast');
    if (!node) return;
    clearTimeout(toastTimer);
    node.textContent = message;
    node.hidden = false;
    node.setAttribute('role', 'status');
    node.classList.add('show', 'visible');
    toastTimer = setTimeout(() => {
      node.classList.remove('show', 'visible');
      node.hidden = true;
    }, 2800);
  }
  function persist(next) {
    if (!me.uid) return false;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      state = next;
      return true;
    } catch {
      toast('Your browser could not save this change. Try freeing some storage.');
      return false;
    }
  }
  function age(date) {
    const minutes = Math.max(0, Math.floor((Date.now() - date) / 60000));
    if (!minutes) return 'Just now';
    if (minutes < 60) return minutes + (minutes === 1 ? ' minute ago' : ' minutes ago');
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
    return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  const pendingLikes = new Set();
  function posts() {
    const memberPosts=[...publicPosts.values(), ...state.localPosts.filter(post=>!publicPosts.has(post.id))];
    memberPosts.sort((a,b)=>b.created-a.created);
    return memberPosts.map(post => {
      const change = state.changes[post.id] || {};
      const hasRemoteLikes = post.remoteSynced === true && !pendingLikes.has(post.id);
      const liked = hasRemoteLikes ? Boolean(post.likedByMe) : (change.liked !== undefined ? Boolean(change.liked) : Boolean(post.likedByMe));
      const remoteOtherLikes = Math.max(0, post.likes - Number(Boolean(post.likedByMe)));
      const seenCommentIds = new Set(post.comments.map(c => c.id).filter(Boolean));
      const localComments = (change.addedComments || []).filter(c => !c.id || !seenCommentIds.has(c.id));
      return {
        ...post, ...change,
        liked,
        likes: remoteOtherLikes + Number(liked),
        comments: [...post.comments, ...localComments],
        time: post.created ? age(post.created) : post.time,
      };
    }).filter(post => !post.hidden);
  }
  function notifyPosts() {
    renderPosts();
    document.dispatchEvent(new CustomEvent('square:posts'));
  }
  async function loadInteractionsForPosts(list) {
    if (!list.length) return;
    try {
      const feedMod = await publicFeed;
      const { likesByPost, commentsByPost } = await feedMod.fetchInteractions(list.map(p => p.id));
      for (const post of list) {
        const likeSet = likesByPost.get(post.id);
        const remoteComments = commentsByPost.get(post.id);
        const target = publicPosts.get(post.id);
        if (!target) continue;
        target.remoteSynced = true;
        target.likes = likeSet ? likeSet.size : 0;
        target.likedByMe = Boolean(me.uid && likeSet?.has(me.uid));
        target.comments = remoteComments || [];
      }
      notifyPosts();
    } catch {}
  }
  async function loadSharedLink() {
    if (!location.hash.startsWith('#post-')) return;
    const id=location.hash.slice(6);
    if (!posts().some(post=>post.id===id)) {
      try {
        const post=await (await publicFeed).find(id);
        if (!post) { toast('This post is unavailable.'); return; }
        publicPosts.set(id,post);
        await loadInteractionsForPosts([post]);
      } catch { toast('This post could not load. Please refresh to try again.'); }
    }
    followLink();
  }
  let liveSyncTimer = null;
  async function refreshPublicFeed(quiet = false) {
    try {
      const loaded = await (await publicFeed).latest();
      const loadedIds = new Set(loaded.map(p => p.id));
      for (const id of publicPosts.keys()) {
        if (!loadedIds.has(id) && !location.hash.endsWith('#' + id) && location.hash !== '#post-' + id) {
          publicPosts.delete(id);
        }
      }
      for (const post of loaded) {
        const prev = publicPosts.get(post.id);
        publicPosts.set(post.id, prev ? { ...post, likes: prev.likes, likedByMe: prev.likedByMe, comments: prev.comments, remoteSynced: prev.remoteSynced } : post);
      }
      notifyPosts();
      await loadInteractionsForPosts(loaded);
    } catch {
      if (!quiet) toast('Community posts could not load. Refresh to try again.');
    }
  }
  async function loadPublicFeed() {
    await refreshPublicFeed(false);
    await loadSharedLink();
    if (!liveSyncTimer) {
      liveSyncTimer = setInterval(() => {
        if (!document.hidden && !document.querySelector('#dialog[open]') && !document.activeElement?.closest('.comment-form')) refreshPublicFeed(true);
      }, 15000);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) refreshPublicFeed(true);
      });
    }
  }
  async function sendNotification(payload) {
    if (!me.uid || !payload?.recipientUid || payload.recipientUid === me.uid) return;
    try {
      await (await publicFeed).notify({ ...payload, actorName: me.name, actorAvatar: me.avatar });
    } catch {}
  }
  async function loadNotifications() {
    if (!me.uid) return [];
    try { return await (await publicFeed).fetchNotifications(me.uid); }
    catch { return []; }
  }
  async function clearNotifications(ids) {
    if (!me.uid || !ids?.length) return;
    try { await (await publicFeed).clearNotifications(ids); } catch {}
  }
  function changePost(id, delta) {
    if (!window.velloreAccount.prompt('Sign in or create an account to interact with this post.')) return false;
    const changes = { ...state.changes, [id]: { ...state.changes[id], ...delta } };
    if (!persist({ ...state, changes })) return false;
    notifyPosts();
    return true;
  }
  function avatar(person, extra = '') {
    return `<img class="avatar ${extra}" src="${h(person.avatar)}" alt="" width="42" height="42">`;
  }
  function parseEventPost(post) {
    const raw = String(post?.text || '');
    if (!raw.startsWith('📅 Event: ')) return null;
    const lines = raw.split('\n');
    const title = lines[0].slice('📅 Event: '.length).trim();
    if (!title) return null;
    let i = 1;
    let date = '';
    let location = '';
    if (lines[i]?.startsWith('Date: ')) { date = lines[i].slice(6).trim(); i++; }
    if (lines[i]?.startsWith('Location: ')) { location = lines[i].slice(10).trim(); i++; }
    const details = lines.slice(i).join('\n').trim();
    return {
      id: post.id,
      title,
      date,
      location,
      details,
      photo: post.photos?.[0] || '',
      author: post.name,
      time: post.time,
      created: post.created || 0
    };
  }
  function parseCommunityPost(post) {
    const raw = String(post?.text || '');
    if (!raw.startsWith('🏘️ Community: ')) return null;
    const lines = raw.split('\n');
    const name = lines[0].slice('🏘️ Community: '.length).trim();
    if (!name) return null;
    let i = 1;
    let type = 'Community';
    if (lines[i]?.startsWith('Category: ')) { type = lines[i].slice(10).trim() || 'Community'; i++; }
    const desc = lines.slice(i).join('\n').trim();
    return {
      id: post.id,
      name,
      type,
      desc,
      photo: post.photos?.[0] || '',
      author: post.name,
      uid: post.uid || '',
      created: post.created || 0
    };
  }
  function parseGroupTag(post) {
    const raw = String(post?.text || '');
    const m = raw.match(/^🏷️ Group: (.+?) \[#([a-zA-Z0-9-]{8,64})\](?:\n([\s\S]*))?$/);
    if (!m) return null;
    return { name: m[1].trim(), id: m[2], body: (m[3] || '').trim() };
  }
  function formatEventWhen(dateStr, timeStr) {
    if (!dateStr && !timeStr) return '';
    if (!dateStr) return timeStr;
    const parts = dateStr.split('-').map(Number);
    let label = dateStr;
    if (parts.length === 3 && parts.every(Number.isFinite)) {
      const dt = new Date(parts[0], parts[1] - 1, parts[2]);
      label = dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
    if (!timeStr) return label;
    const [hh, mm] = timeStr.split(':').map(Number);
    if (Number.isFinite(hh) && Number.isFinite(mm)) {
      const period = hh >= 12 ? 'PM' : 'AM';
      const hour12 = (hh % 12) || 12;
      return `${label} · ${hour12}:${String(mm).padStart(2, '0')} ${period}`;
    }
    return `${label} · ${timeStr}`;
  }
  function postMarkup(post) {
    const author = post.handle ? post : config.people.find(person => person.name === post.name) || me;
    const photoList = post.photos || [];
    const pictures = photoList.map((src, i) =>
      `<button class="post-photo" type="button" data-act="photo" data-index="${i}" aria-label="View photo ${i + 1}"><img src="${h(src)}" alt="${h(post.alt?.[i] || 'Photo shared by ' + post.name)}"></button>`).join('');
    const panel = openComments.has(post.id);
    const commentList = post.comments.map(c => `<li><strong>${h(c.name)}</strong><span>${h(c.text)}</span></li>`).join('');
    const eventData = parseEventPost(post);
    const communityData = eventData ? null : parseCommunityPost(post);
    const groupTag = (!eventData && !communityData) ? parseGroupTag(post) : null;
    const bodyMarkup = eventData
      ? `<div class="post-event-card">
          <span class="event-badge">Event</span>
          <h3 class="post-event-title">${h(eventData.title)}</h3>
          ${eventData.date ? `<div class="post-event-meta">${icon('clock', 14)}<span>${h(eventData.date)}</span></div>` : ''}
          ${eventData.location ? `<div class="post-event-meta">${icon('pin', 14)}<span>${h(eventData.location)}</span></div>` : ''}
          ${eventData.details ? `<p class="post-text">${h(eventData.details).replace(/\n/g, '<br>')}</p>` : ''}
        </div>`
      : communityData
      ? `<div class="post-community-card">
          <span class="community-badge">Community</span>
          <h3 class="post-event-title">${h(communityData.name)}</h3>
          <div class="post-event-meta"><span>${h(communityData.type)}</span></div>
          ${communityData.desc ? `<p class="post-text">${h(communityData.desc).replace(/\n/g, '<br>')}</p>` : ''}
          <a class="pv-btn post-community-link" href="#community-${encodeURIComponent(communityData.id)}">Open community</a>
        </div>`
      : `${groupTag ? `<a class="post-group-tag" href="#community-${encodeURIComponent(groupTag.id)}">${h(groupTag.name)}</a>` : ''}${(groupTag ? groupTag.body : post.text) ? `<p class="post-text">${h(groupTag ? groupTag.body : post.text).replace(/\n/g, '<br>')}</p>` : ''}`;
    return `<article class="post-card" id="post-${h(post.id)}" data-post="${h(post.id)}">
      <div class="post-head"><a class="post-profile-link" href="${h(profileLink(author))}" aria-label="View ${h(post.name)}’s profile">
        ${avatar(post)}<span class="post-author"><strong>${h(post.name)}</strong><span class="post-meta">${h(post.time)} <span aria-hidden="true">·</span> ${icon('globe', 13)}<span class="sr-only" hidden>Public post</span></span></span>
      </a>
      <div class="post-menu-wrap"><button class="post-more icon-button" type="button" data-act="menu" aria-label="Post options" aria-expanded="false">${icon('more')}</button>
      <div class="post-menu" hidden><button type="button" data-act="save">${icon('bookmark',16)} ${post.saved ? 'Unsave post' : 'Save post'}</button><button type="button" data-act="share">${icon('link',16)} Copy post link</button><button type="button" data-act="hide">${icon('hide',16)} Hide post</button>${me.uid && post.uid === me.uid ? `<button type="button" class="danger-item" data-act="delete">${icon('trash',16)} Delete post</button>` : ''}</div></div></div>
      ${bodyMarkup}
      ${pictures ? `<div class="post-gallery gallery-${photoList.length}">${pictures}</div>` : ''}
      <div class="post-stats"><span class="like-summary">${post.likes ? `<span class="reaction-stack"><i class="reaction-like">${icon('thumb', 11)}</i><i class="reaction-heart">${icon('heart', 10)}</i></span>` : ''}<span>${post.likes}</span></span>
      <button type="button" class="comment-count" data-act="comment">${post.comments.length} comment${post.comments.length === 1 ? '' : 's'}</button><span class="share-count">${post.shares} share${post.shares === 1 ? '' : 's'}</span></div>
      <div class="post-actions">
      <button type="button" class="post-action${post.liked ? ' is-active liked' : ''}" data-act="like" aria-pressed="${!!post.liked}">${icon('thumb')}<span>${post.liked ? 'Liked' : 'Like'}</span></button>
      <button type="button" class="post-action" data-act="comment" aria-expanded="${panel}">${icon('comment')}<span>Comment</span></button>
      <button type="button" class="post-action" data-act="share">${icon('share')}<span>Share</span></button>
      <button type="button" class="post-action save-action${post.saved ? ' is-active saved' : ''}" data-act="save" aria-pressed="${!!post.saved}" aria-label="${post.saved ? 'Unsave' : 'Save'} post">${icon('bookmark')}<span>${post.saved ? 'Saved' : 'Save'}</span></button></div>
      ${panel ? `<div class="post-comments"><ul>${commentList}</ul>${me.uid?`<form class="comment-form">${avatar(me)}<input aria-label="Your comment" placeholder="Write a comment…" required maxlength="1000"><button class="icon-button" aria-label="Post comment">${icon('send',17)}</button></form>`:'<button class="text-btn" data-act="comment">Sign in to comment</button>'}</div>` : ''}
    </article>`;
  }
  function renderPosts(options) {
    if (options) filter = { ...options };
    const node = document.getElementById('post-list');
    if (!node) return;
    const query = String(filter.query || '').trim().toLowerCase();
    const list = posts().filter(p => {
      if (filter.saved && !p.saved) return false;
      if (filter.author && filter.author !== p.name) return false;
      if (filter.communityId) {
        const tag = parseGroupTag(p);
        if (!tag || tag.id !== filter.communityId) return false;
      }
      if (query && !(p.name + ' ' + p.text).toLowerCase().includes(query)) return false;
      return true;
    });
    if (filter.sort === 'popular' || filter.sort === 'top') list.sort((a, b) => b.likes - a.likes);
    if (typeof filter.predicate === 'function') {
      node.innerHTML = list.filter(filter.predicate).map(postMarkup).join('');
    } else {
      node.innerHTML = list.map(postMarkup).join('');
    }
    syncGalleryRatios(node);
    if (!node.children.length) {
      const empty = filter.communityId ? 'No posts in this community yet.' : filter.saved ? 'Your saved posts will appear here.' : query ? 'No posts match your search.' : 'No posts to show yet.';
      node.innerHTML = `<div class="feed-empty post-card"><p>${h(empty)}</p></div>`;
    }
  }
  function syncGalleryRatios(root) {
    root.querySelectorAll('.post-gallery.gallery-1 img').forEach(img => {
      const applyRatio = () => {
        if (!img.naturalWidth || !img.naturalHeight) return;
        const clamped = Math.max(0.65, Math.min(1.91, img.naturalWidth / img.naturalHeight));
        const gallery = img.closest('.post-gallery');
        if (gallery) gallery.style.aspectRatio = String(Number(clamped.toFixed(4)));
      };
      if (img.complete) applyRatio();
      else img.addEventListener('load', applyRatio, { once: true });
    });
  }
  function closeMenus() {
    document.querySelectorAll('.post-menu:not([hidden])').forEach(el => {
      el.hidden = true;
      el.previousElementSibling?.setAttribute('aria-expanded', 'false');
    });
  }
  function closeDialog() {
    document.getElementById('dialog')?.close();
  }
  function showDialog(title, body, kind) {
    const dialog = document.getElementById('dialog');
    const content = document.getElementById('dialog-content');
    if (!dialog || !content) return;
    dialogVersion++;
    dialog.classList.remove('shell-dialog');
    dialog.dataset.kind = kind;
    dialog.removeAttribute('aria-label');
    dialog.setAttribute('aria-labelledby', 'square-modal-title');
    content.innerHTML = `<div class="dialog-head"><h2 id="square-modal-title">${h(title)}</h2><button type="button" class="icon-button dialog-close" aria-label="Close" data-modal-close>${icon('x')}</button></div>${body}`;
    if (!dialog.open) dialog.showModal();
  }
  function ratioLabel(w, h) {
    if (!w || !h) return '';
    const r = w / h;
    const known = [[1, 1, '1:1'], [4, 5, '4:5'], [5, 4, '5:4'], [3, 4, '3:4'], [4, 3, '4:3'], [2, 3, '2:3'], [3, 2, '3:2'], [9, 16, '9:16'], [16, 9, '16:9']];
    for (const [a, b, label] of known) {
      if (Math.abs(r - a / b) < 0.03) return label;
    }
    return r >= 1 ? `${Number(r.toFixed(2))}:1` : `1:${Number((1 / r).toFixed(2))}`;
  }
  async function loadSourceImage(file) {
    if (!file?.type.startsWith('image/')) throw new Error('Choose an image file.');
    const address = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = address;
      await img.decode();
      const maxSource = 2200;
      const factor = Math.min(1, maxSource / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * factor));
      canvas.height = Math.max(1, Math.round(img.height * factor));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(address);
    }
  }
  function exportCroppedImage(sourceCanvas, crop) {
    const sx = Math.max(0, Math.round(crop.x));
    const sy = Math.max(0, Math.round(crop.y));
    const sw = Math.max(1, Math.min(sourceCanvas.width - sx, Math.round(crop.w)));
    const sh = Math.max(1, Math.min(sourceCanvas.height - sy, Math.round(crop.h)));
    const factor = Math.min(1, 1100 / Math.max(sw, sh));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(sw * factor));
    out.height = Math.max(1, Math.round(sh * factor));
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
    return { data: out.toDataURL('image/jpeg', .82), width: out.width, height: out.height };
  }
  function rotateCanvas90(sourceCanvas) {
    const rotated = document.createElement('canvas');
    rotated.width = sourceCanvas.height;
    rotated.height = sourceCanvas.width;
    const ctx = rotated.getContext('2d');
    ctx.translate(rotated.width / 2, rotated.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(sourceCanvas, -sourceCanvas.width / 2, -sourceCanvas.height / 2);
    return rotated;
  }
  function centeredCropForRatio(w, h, ratio) {
    if (!ratio) return { x: 0, y: 0, w, h };
    let cw, ch;
    if (w / h > ratio) { ch = h; cw = ch * ratio; }
    else { cw = w; ch = cw / ratio; }
    return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch };
  }
  function compose(mode = 'text', initialText = '', targetGroup = null) {
    if (!window.velloreAccount.prompt('Sign in or create an account to post in the village feed.')) return;
    const isStory = mode === 'story';
    const isEvent = mode === 'event';
    const isCommunity = mode === 'community';
    const extra = isEvent
      ? `<label class="form-field">Event title<input name="eventTitle" placeholder="Name your event" maxlength="100" required></label>
        <div class="event-form-row">
          <label class="form-field">Date<input type="date" name="eventDate"></label>
          <label class="form-field">Time<input type="time" name="eventTime"></label>
        </div>
        <label class="form-field">Location<input name="eventLocation" placeholder="Where is it happening?" maxlength="100"></label>`
      : isCommunity
      ? `<label class="form-field">Community name<input name="communityName" placeholder="e.g. Vellore Farmers, Katpadi Cricket" maxlength="80" required></label>
        <label class="form-field">Category<select name="communityCategory">
          <option value="Community">Community</option>
          <option value="Farming">Farming</option>
          <option value="Village markets">Village markets</option>
          <option value="Sports">Sports</option>
          <option value="Education">Education</option>
          <option value="Culture">Culture</option>
          <option value="Local help">Local help</option>
        </select></label>`
      : mode === 'checkin' ? '<label class="form-field">Location<input name="detail" placeholder="Where are you?" maxlength="100"></label>'
      : mode === 'tag' ? '<label class="form-field">With<input name="detail" placeholder="Friend’s name" maxlength="80"></label>' : '';
    const dialogTitle = isStory ? 'Create a story' : isEvent ? 'Create an event' : isCommunity ? 'Create a community' : targetGroup ? `Post in ${targetGroup.name}` : 'Create a post';
    const submitLabel = isStory ? 'Share story' : isEvent ? 'Post event' : isCommunity ? 'Create community' : 'Post';
    const placeholder = isStory ? 'Share a moment…' : isEvent ? 'Share event details…' : isCommunity ? 'Describe what this community or group is about…' : 'What’s on your mind?';
    const subtitle = isStory ? 'Your story · 24 hours' : isEvent ? 'Feed & Events' : isCommunity ? 'Community group' : targetGroup ? targetGroup.name : 'Your feed';
    showDialog(dialogTitle, `<form class="compose-form dialog-body">
      <div class="compose-person">${avatar(me)}<div><strong>${h(me.name)}</strong><span>${h(subtitle)}</span></div></div>
      ${extra}
      <textarea name="message" aria-label="${isStory ? 'Story text' : isEvent ? 'Event details' : isCommunity ? 'Community description' : 'Post text'}" placeholder="${placeholder}" maxlength="${isStory ? 300 : 3800}" rows="${isEvent || isCommunity ? 3 : 4}">${h(initialText)}</textarea>
      <div class="upload-preview" hidden></div>
      <div class="dialog-actions"><label class="photo-label" tabindex="0" role="button">${icon('image',19)} ${isCommunity ? 'Cover photo' : 'Add photo'}<input name="photo" type="file" accept="image/*" hidden></label>
      <button class="primary-button" type="submit" disabled>${submitLabel}</button></div></form>`, isStory ? 'compose-story' : 'compose');
    const form = document.querySelector('#dialog-content .compose-form');
    if (!form) return;
    const edit = form.elements.message;
    const upload = form.elements.photo;
    const preview = form.querySelector('.upload-preview');
    const submit = form.querySelector('[type=submit]');
    const version = dialogVersion;
    let photo = '';
    let photoWidth = 0;
    let photoHeight = 0;
    let sourceCanvas = null;
    let currentPreset = 'original';
    let currentCrop = null;
    let editingPhoto = false;
    let loading = false;
    let loadId = 0;
    const update = () => {
      const hasContent = isEvent
        ? Boolean(form.elements.eventTitle?.value.trim())
        : isCommunity
        ? Boolean(form.elements.communityName?.value.trim())
        : Boolean(edit.value.trim() || photo || form.elements.detail?.value.trim());
      submit.disabled = loading || editingPhoto || !hasContent;
    };
    const showPreview = () => {
      editingPhoto = false;
      preview.innerHTML = `<img src="${photo}" alt="Selected photo">
        <div class="upload-actions">
          <button class="upload-edit-btn" type="button" data-photo-edit>Crop / ratio</button>
          <button class="icon-button" type="button" data-photo-remove aria-label="Remove selected photo">${icon('x',16)}</button>
        </div>
        <div class="upload-meta">${photoWidth} × ${photoHeight} px · ${ratioLabel(photoWidth, photoHeight)}</div>`;
      preview.hidden = false;
      update();
    };
    const openCropEditor = () => {
      if (!sourceCanvas) return;
      editingPhoto = true;
      update();
      let workCanvas = sourceCanvas;
      let preset = currentPreset;
      const getRatio = key => {
        if (key === 'original') return workCanvas.width / workCanvas.height;
        if (key === '4:5') return 4 / 5;
        if (key === '1:1') return 1;
        if (key === '4:3') return 4 / 3;
        if (key === '16:9') return 16 / 9;
        return null;
      };
      let crop = currentCrop ? { ...currentCrop } : centeredCropForRatio(workCanvas.width, workCanvas.height, getRatio(preset));
      const presets = () => [
        ['original', `Original (${ratioLabel(workCanvas.width, workCanvas.height)})`],
        ['4:5', '4:5'],
        ['1:1', '1:1'],
        ['4:3', '4:3'],
        ['16:9', '16:9'],
        ['free', 'Free']
      ];
      preview.innerHTML = `<div class="crop-editor">
        <div class="crop-ratios" role="group" aria-label="Aspect ratio"></div>
        <div class="crop-stage">
          <img class="crop-stage-img" alt="Crop preview">
          <div class="crop-box" tabindex="0" aria-label="Crop area">
            <div class="crop-grid"></div>
            <button type="button" class="crop-handle" data-handle="nw" aria-label="Resize top left"></button>
            <button type="button" class="crop-handle" data-handle="ne" aria-label="Resize top right"></button>
            <button type="button" class="crop-handle" data-handle="sw" aria-label="Resize bottom left"></button>
            <button type="button" class="crop-handle" data-handle="se" aria-label="Resize bottom right"></button>
          </div>
        </div>
        <div class="crop-toolbar">
          <div class="crop-tools">
            <button type="button" class="crop-tool-btn" data-crop-rotate>Rotate 90°</button>
            <button type="button" class="crop-tool-btn" data-crop-reset>Reset</button>
          </div>
          <span class="crop-info"></span>
        </div>
        <div class="crop-footer">
          <button type="button" class="crop-tool-btn" data-crop-cancel>Cancel</button>
          <button type="button" class="primary-button" data-crop-apply>Apply</button>
        </div>
      </div>`;
      preview.hidden = false;
      const ratiosEl = preview.querySelector('.crop-ratios');
      const stage = preview.querySelector('.crop-stage');
      const stageImg = preview.querySelector('.crop-stage-img');
      const box = preview.querySelector('.crop-box');
      const infoEl = preview.querySelector('.crop-info');
      let layout = { scale: 1, ox: 0, oy: 0 };

      const drawRatios = () => {
        ratiosEl.innerHTML = presets().map(([key, label]) =>
          `<button type="button" class="crop-ratio-btn${preset === key ? ' is-active' : ''}" data-ratio="${key}">${label}</button>`).join('');
      };
      const syncStageImage = () => { stageImg.src = workCanvas.toDataURL('image/jpeg', .9); };
      const drawStage = () => {
        const sw = stage.clientWidth || 380;
        const sh = stage.clientHeight || 260;
        const scale = Math.min(sw / workCanvas.width, sh / workCanvas.height);
        const iw = workCanvas.width * scale;
        const ih = workCanvas.height * scale;
        const ox = (sw - iw) / 2;
        const oy = (sh - ih) / 2;
        layout = { scale, ox, oy };
        stageImg.style.left = ox + 'px';
        stageImg.style.top = oy + 'px';
        stageImg.style.width = iw + 'px';
        stageImg.style.height = ih + 'px';
        box.style.left = (ox + crop.x * scale) + 'px';
        box.style.top = (oy + crop.y * scale) + 'px';
        box.style.width = Math.max(10, crop.w * scale) + 'px';
        box.style.height = Math.max(10, crop.h * scale) + 'px';
        const factor = Math.min(1, 1100 / Math.max(crop.w, crop.h));
        const outW = Math.max(1, Math.round(crop.w * factor));
        const outH = Math.max(1, Math.round(crop.h * factor));
        infoEl.textContent = `${outW} × ${outH} px (${ratioLabel(outW, outH)})`;
      };

      drawRatios();
      syncStageImage();
      requestAnimationFrame(drawStage);

      let drag = null;
      stage.addEventListener('pointerdown', ev => {
        const handle = ev.target.closest('.crop-handle')?.dataset.handle;
        if (!handle && !ev.target.closest('.crop-box')) return;
        ev.preventDefault();
        drag = { mode: handle || 'move', sx: ev.clientX, sy: ev.clientY, start: { ...crop } };
        stage.setPointerCapture?.(ev.pointerId);
      });
      stage.addEventListener('pointermove', ev => {
        if (!drag) return;
        const dx = (ev.clientX - drag.sx) / layout.scale;
        const dy = (ev.clientY - drag.sy) / layout.scale;
        const { start } = drag;
        const maxX = workCanvas.width;
        const maxY = workCanvas.height;
        const minSize = Math.min(80, Math.min(maxX, maxY) * 0.25);
        if (drag.mode === 'move') {
          crop.x = Math.max(0, Math.min(maxX - start.w, start.x + dx));
          crop.y = Math.max(0, Math.min(maxY - start.h, start.y + dy));
          drawStage();
          return;
        }
        const west = drag.mode.includes('w');
        const north = drag.mode.includes('n');
        const ax = west ? start.x + start.w : start.x;
        const ay = north ? start.y + start.h : start.y;
        const px = Math.max(0, Math.min(maxX, (west ? start.x : start.x + start.w) + dx));
        const py = Math.max(0, Math.min(maxY, (north ? start.y : start.y + start.h) + dy));
        const ratio = getRatio(preset);
        if (!ratio) {
          const nx1 = west ? Math.min(px, ax - minSize) : ax;
          const nx2 = west ? ax : Math.max(px, ax + minSize);
          const ny1 = north ? Math.min(py, ay - minSize) : ay;
          const ny2 = north ? ay : Math.max(py, ay + minSize);
          crop = { x: nx1, y: ny1, w: nx2 - nx1, h: ny2 - ny1 };
        } else {
          const maxW = west ? ax : maxX - ax;
          const maxH = north ? ay : maxY - ay;
          const capW = Math.min(maxW, maxH * ratio);
          const minW = Math.min(capW, Math.max(minSize, minSize * ratio));
          const rawW = Math.max(Math.abs(px - ax), Math.abs(py - ay) * ratio);
          const w = Math.max(minW, Math.min(capW, rawW));
          const h = w / ratio;
          crop = { x: west ? ax - w : ax, y: north ? ay - h : ay, w, h };
        }
        drawStage();
      });
      const endDrag = () => { drag = null; };
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);

      ratiosEl.addEventListener('click', ev => {
        const btn = ev.target.closest('[data-ratio]');
        if (!btn) return;
        preset = btn.dataset.ratio;
        crop = centeredCropForRatio(workCanvas.width, workCanvas.height, getRatio(preset));
        drawRatios();
        drawStage();
      });
      preview.querySelector('[data-crop-rotate]').addEventListener('click', () => {
        workCanvas = rotateCanvas90(workCanvas);
        crop = centeredCropForRatio(workCanvas.width, workCanvas.height, getRatio(preset));
        syncStageImage();
        drawRatios();
        drawStage();
      });
      preview.querySelector('[data-crop-reset]').addEventListener('click', () => {
        crop = centeredCropForRatio(workCanvas.width, workCanvas.height, getRatio(preset));
        drawStage();
      });
      preview.querySelector('[data-crop-cancel]').addEventListener('click', showPreview);
      preview.querySelector('[data-crop-apply]').addEventListener('click', () => {
        sourceCanvas = workCanvas;
        currentPreset = preset;
        currentCrop = { ...crop };
        const result = exportCroppedImage(sourceCanvas, currentCrop);
        photo = result.data;
        photoWidth = result.width;
        photoHeight = result.height;
        showPreview();
      });
    };
    form.addEventListener('input', update);
    form.querySelector('.photo-label').addEventListener('keydown', ev => {
      if (['Enter', ' '].includes(ev.key)) { ev.preventDefault(); upload.click(); }
    });
    upload.addEventListener('change', async () => {
      if (!upload.files.length) return;
      const current = ++loadId;
      loading = true;
      update();
      try {
        const canvas = await loadSourceImage(upload.files[0]);
        if (version !== dialogVersion || current !== loadId) return;
        sourceCanvas = canvas;
        currentPreset = 'original';
        currentCrop = { x: 0, y: 0, w: canvas.width, h: canvas.height };
        const result = exportCroppedImage(sourceCanvas, currentCrop);
        photo = result.data;
        photoWidth = result.width;
        photoHeight = result.height;
        showPreview();
      } catch {
        toast('This image could not be opened. Try a JPG, PNG, or WebP photo.');
      } finally {
        upload.value = '';
        if (current === loadId) { loading = false; update(); }
      }
    });
    preview.addEventListener('click', ev => {
      if (ev.target.closest('[data-photo-edit]')) { openCropEditor(); return; }
      if (!ev.target.closest('[data-photo-remove]')) return;
      loadId++;
      photo = ''; photoWidth = 0; photoHeight = 0; sourceCanvas = null; currentCrop = null; editingPhoto = false;
      upload.value = ''; loading = false;
      preview.hidden = true; preview.replaceChildren(); update();
    });
    const id = crypto.randomUUID?.() || Math.random().toString(36).slice(2);
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      if (loading) return;
      const detail = form.elements.detail?.value.trim();
      let text = edit.value.trim();
      if (isEvent) {
        const title = form.elements.eventTitle?.value.trim();
        if (!title) return;
        const when = formatEventWhen(form.elements.eventDate?.value, form.elements.eventTime?.value);
        const loc = form.elements.eventLocation?.value.trim();
        const lines = ['📅 Event: ' + title];
        if (when) lines.push('Date: ' + when);
        if (loc) lines.push('Location: ' + loc);
        if (text) lines.push(text);
        text = lines.join('\n');
      } else if (isCommunity) {
        const cname = form.elements.communityName?.value.trim();
        if (!cname) return;
        const category = form.elements.communityCategory?.value || 'Community';
        const lines = ['🏘️ Community: ' + cname, 'Category: ' + category];
        if (text) lines.push(text);
        text = lines.join('\n');
      } else if (detail) {
        const descriptor = mode === 'tag' ? 'With ' + detail : 'At ' + detail;
        text = text ? text + '\n' + descriptor : descriptor;
      }
      if (!isCommunity && !isEvent && targetGroup) {
        text = `🏷️ Group: ${targetGroup.name} [#${targetGroup.id}]` + (text ? '\n' + text : '');
      }
      if (!text && !photo) return;
      if (isStory) {
        const story = { id, ...me, image: photo, text, created: Date.now(), own: true };
        const fresh = state.stories.filter(s => Date.now() - s.created < 86400000);
        if (!persist({ ...state, stories: [story, ...fresh] })) return;
        document.dispatchEvent(new CustomEvent('square:stories'));
      } else {
        const post = { id, ...me, text, created: Date.now(), photos: photo ? [photo] : [], likes: 0, shares: 0, comments: [] };
        loading=true; update();
        try { publicPosts.set(post.id,await (await publicFeed).publish(post)); }
        catch(error) {
          toast(error.code ? 'Your post could not be published. Please try again.' : error.message);
          loading=false; update(); return;
        }
        if (isCommunity && me.uid) {
          try {
            const jkey = 'vellore-ui-' + me.uid + ':joined-communities';
            const joined = JSON.parse(localStorage.getItem(jkey) || '[]');
            if (!joined.includes(post.id)) localStorage.setItem(jkey, JSON.stringify([post.id, ...joined]));
          } catch {}
        }
        notifyPosts();
      }
      closeDialog();
      toast(isStory ? 'Your story is live.' : isEvent ? 'Your event is live.' : isCommunity ? 'Your community is live.' : 'Your post is live.');
    });
    update();
    (isEvent ? form.elements.eventTitle : isCommunity ? form.elements.communityName : edit).focus();
    if (mode === 'photo') upload.click();
  }
  function stories() {
    const own = state.stories.filter(s => Date.now() - s.created < 86400000);
    return own.map((story, i) => {
      const id = String(story.id ?? i);
      return { ...story, id, seen: storiesSeen.has(id), time: story.created ? age(story.created) : story.time };
    });
  }
  function story(target = 0) {
    const list = stories();
    const index = typeof target === 'number' ? target : list.findIndex(s => s.id === target || s.name === target);
    const current = list[index];
    if (!current) return;
    if (!storiesSeen.has(current.id)) {
      storiesSeen.add(current.id);
      persist({ ...state, seen: [...storiesSeen] });
      document.dispatchEvent(new CustomEvent('square:stories'));
    }
    const previous = index > 0 ? `<button class="viewer-prev" type="button" aria-label="Previous story" data-story-index="${index - 1}">${icon('left')}</button>` : '';
    const next = index < list.length - 1 ? `<button class="viewer-next" type="button" aria-label="Next story" data-story-index="${index + 1}">${icon('right')}</button>` : '';
    showDialog(current.name + '’s story', `<div class="story-viewer"><div class="story-progress" aria-hidden="true">${list.map((_, i) => `<span class="${i <= index ? 'seen' : ''}"></span>`).join('')}</div>
      <div class="story-person">${avatar(current)}<div><strong>${h(current.name)}</strong><span>${h(current.time)}</span></div></div>
      <div class="story-canvas${current.image ? '' : ' text-story'}">${current.image ? `<img src="${h(current.image)}" alt="A moment shared by ${h(current.name)}">` : ''}${current.text ? `<p>${h(current.text)}</p>` : ''}</div>${previous}${next}</div>`, 'story');
  }
  function showPhoto(p, i) {
    const previous = i > 0 ? `<button class="viewer-prev" type="button" data-photo-index="${i - 1}" aria-label="Previous photo">${icon('left')}</button>` : '';
    const next = i < p.photos.length - 1 ? `<button class="viewer-next" type="button" data-photo-index="${i + 1}" aria-label="Next photo">${icon('right')}</button>` : '';
    showDialog(`Photo ${i + 1} of ${p.photos.length}`, `<div class="photo-viewer" data-photo-post="${h(p.id)}"><img src="${h(p.photos[i])}" alt="${h(p.alt?.[i] || 'Photo shared by ' + p.name)}">${previous}${next}</div>`, 'photo');
  }
  function shareAppIcon(kind) {
    if (kind === 'whatsapp') return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.6 14.1c-.2.7-1.3 1.2-1.9 1.3-.5.1-1.1.1-1.8-.1a14 14 0 0 1-5.8-4.9c-1.1-1.4-1.5-2.6-1.5-3.4 0-.8.4-1.3.7-1.6.3-.3.6-.4.9-.4h.6c.2 0 .5 0 .7.6l.9 2.1c.1.2.1.4 0 .6l-.5.7c-.2.2-.3.4-.1.7.3.5 1 1.6 2.1 2.5 1.1.9 2 1.2 2.4 1.4.3.1.5.1.7-.1l.9-1.1c.2-.2.4-.2.7-.1l2 .9c.2.1.5.2.5.4.1.3.1.9-.1 1.5Z"/></svg>';
    if (kind === 'facebook') return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.2-1.5 1.5-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5Z"/></svg>';
    if (kind === 'instagram') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
    if (kind === 'x') return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.2 3H21l-6.5 7.4L22 21h-5.9l-4.6-6-5.3 6H3.4l6.9-7.9L2 3h6l4.2 5.5L18.2 3Zm-1 16.2h1.6L7.1 4.7H5.4l11.8 14.5Z"/></svg>';
    if (kind === 'telegram') return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 4.3 2.9 11.4c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.1.8.8.8.5 0 .8-.2 1.1-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.5-1.9ZM8.5 14.1l8.7-5.5c.4-.2.8-.1.5.2l-7.1 6.4-.3 3.1-1.8-4.2Z"/></svg>';
    if (kind === 'threads') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 10.5c-.4-4.2-3.4-6.5-7-6.5-4.3 0-7.5 3.3-7.5 8s3.2 8 7.5 8c3.1 0 5.5-1.4 6.5-3.6"/><path d="M15.4 12.2c0-2.1-1.2-3.4-3.3-3.4-1.8 0-3 1.1-3 2.6 0 1.4 1.1 2.4 2.7 2.4 1.6 0 3.6-.8 3.6-3.1 0-2.2-1.4-3.7-3.4-3.7"/></svg>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  }
  function openShareSheet({ title = 'Share', text = '', url = window.location.href } = {}) {
    const snippet = String(text || title).replace(/\s+/g, ' ').trim().slice(0, 160);
    const combined = snippet ? `${snippet} ${url}` : url;
    const apps = [
      { id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(combined)}` },
      { id: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
      { id: 'instagram', label: 'Instagram', action: 'instagram' },
      { id: 'x', label: 'X', href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(snippet)}&url=${encodeURIComponent(url)}` },
      { id: 'telegram', label: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(snippet)}` },
      { id: 'threads', label: 'Threads', href: `https://www.threads.net/intent/post?text=${encodeURIComponent(combined)}` }
    ];
    const hasNative = typeof navigator.share === 'function';
    const appButtons = apps.map(app => app.href
      ? `<a class="share-app-btn" href="${h(app.href)}" target="_blank" rel="noopener noreferrer"><span class="share-app-icon share-${app.id}">${shareAppIcon(app.id)}</span><span>${app.label}</span></a>`
      : `<button type="button" class="share-app-btn" data-share-app="${app.id}"><span class="share-app-icon share-${app.id}">${shareAppIcon(app.id)}</span><span>${app.label}</span></button>`
    ).join('') + (hasNative ? `<button type="button" class="share-app-btn" data-share-app="native"><span class="share-app-icon share-more">${shareAppIcon('more')}</span><span>More apps</span></button>` : '');
    showDialog('Share', `<div class="dialog-body">
      <div class="share-grid">${appButtons}</div>
      <div class="share-copy-row">
        <input class="share-link" aria-label="Share link" readonly value="${h(url)}">
        <button type="button" class="primary-button" id="share-copy-btn">Copy link</button>
      </div>
    </div>`, 'share');
    const copyBtn = document.getElementById('share-copy-btn');
    const field = document.querySelector('#dialog-content .share-link');
    const copyLink = async msg => {
      try {
        await navigator.clipboard.writeText(url);
        toast(msg);
        return true;
      } catch {
        field?.focus();
        field?.select();
        toast('Press Ctrl+C to copy the link.');
        return false;
      }
    };
    copyBtn.onclick = () => copyLink('Link copied.');
    document.querySelector('[data-share-app="instagram"]')?.addEventListener('click', async () => {
      await copyLink('Link copied! Paste it in Instagram.');
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    });
    document.querySelector('[data-share-app="native"]')?.addEventListener('click', async () => {
      try { await navigator.share({ title, text: snippet, url }); }
      catch (err) { if (err?.name !== 'AbortError') toast('Could not open device share menu.'); }
    });
  }
  async function copyPost(p) {
    const url = new URL(window.location.href);
    url.hash = 'post-' + p.id;
    if(p.uid===me.uid && !publicPosts.has(p.id)) {
      if (!window.velloreAccount.prompt('Sign in to publish and share this post.',url.href)) return;
      showDialog('Share this post publicly?', '<div class="dialog-body"><p>This older post is saved on this device. Publish it so anyone with the link can read it.</p><button class="primary-button" id="publish-share">Publish and share</button></div>', 'share');
      document.getElementById('publish-share').onclick=async event=>{
        const button=event.currentTarget;button.disabled=true;
        try{publicPosts.set(p.id,await (await publicFeed).publish(p));closeDialog();await copyPost(p)}
        catch{button.disabled=false;toast('The post could not be shared. Please try again.')}
      };
      return;
    }
    openShareSheet({ title: `${p.name} on Vellore Bulls`, text: p.text || `Post by ${p.name}`, url: url.href });
  }
  function confirmDeletePost(p) {
    if (!me.uid || p.uid !== me.uid) return;
    showDialog('Delete post?', `<div class="dialog-body"><p class="muted">This post will be removed from the feed.</p><div class="delete-actions"><button type="button" class="pv-btn" data-modal-close>Cancel</button><button type="button" class="primary-button danger-button" id="confirm-delete-post">Delete</button></div></div>`, 'delete');
    document.getElementById('confirm-delete-post').onclick = async event => {
      const btn = event.currentTarget;
      btn.disabled = true;
      try {
        if (publicPosts.has(p.id)) {
          await (await publicFeed).remove(p.id);
          publicPosts.delete(p.id);
        }
        const changes = { ...state.changes };
        delete changes[p.id];
        persist({ ...state, localPosts: state.localPosts.filter(item => item.id !== p.id), changes });
        closeDialog();
        notifyPosts();
        toast('Post deleted.');
      } catch (error) {
        btn.disabled = false;
        toast(error.code === 'permission-denied'
          ? 'Publish the updated Firestore rules in Firebase Console to delete live posts.'
          : (error.code ? 'Your post could not be deleted. Please try again.' : error.message));
      }
    };
  }
  document.addEventListener('click', ev => {
    const button = ev.target.closest?.('button');
    if (button?.hasAttribute('data-modal-close')) { closeDialog(); return; }
    if (ev.target.id === 'dialog') {
      const rect = ev.target.getBoundingClientRect();
      if (ev.clientX < rect.left || ev.clientX > rect.right || ev.clientY < rect.top || ev.clientY > rect.bottom) closeDialog();
      return;
    }
    if (button?.hasAttribute('data-story-index')) { story(Number(button.dataset.storyIndex)); return; }
    if (button?.hasAttribute('data-photo-index')) {
      const p = posts().find(item => item.id === button.closest('[data-photo-post]')?.dataset.photoPost);
      if (p) showPhoto(p, Number(button.dataset.photoIndex));
      return;
    }
    if (!button?.matches('[data-act="menu"]')) closeMenus();
    if (!button?.dataset.act) return;
    const card = button.closest('[data-post]');
    const p = posts().find(item => item.id === card?.dataset.post);
    if (!p) return;
    switch (button.dataset.act) {
      case 'menu': {
        const menu = button.nextElementSibling;
        const open = menu.hidden;
        closeMenus(); menu.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
        if (open) menu.querySelector('button')?.focus();
        break;
      }
      case 'comment': {
        if (!me.uid && !button.classList.contains('comment-count')) {window.velloreAccount.prompt('Sign in or create an account to comment.');return}
        const opening = !openComments.has(p.id);
        if (opening) openComments.add(p.id);
        else openComments.delete(p.id);
        renderPosts();
        const nextCard = document.getElementById('post-' + p.id);
        (nextCard?.querySelector('.comment-form input') || nextCard?.querySelector('.post-action[data-act="comment"]'))?.focus();
        if (opening && publicPosts.has(p.id)) loadInteractionsForPosts([publicPosts.get(p.id)]);
        break;
      }
      case 'like': {
        const nextLiked = !p.liked;
        pendingLikes.add(p.id);
        if (changePost(p.id, { liked: nextLiked })) {
          document.getElementById('post-' + p.id)?.querySelector('[data-act="like"]')?.focus({ preventScroll: true });
          if (publicPosts.has(p.id)) {
            const target = publicPosts.get(p.id);
            target.likes = Math.max(0, target.likes + (nextLiked ? 1 : -1));
            target.likedByMe = nextLiked;
            publicFeed.then(mod => mod.toggleLike(p.id, nextLiked)).then(() => {
              pendingLikes.delete(p.id);
              if (nextLiked && p.uid && p.uid !== me.uid) {
                sendNotification({ id: `like_${p.id}_${me.uid}`, recipientUid: p.uid, type: 'like', targetId: p.id, preview: p.text });
              }
            }).catch(() => {
              pendingLikes.delete(p.id);
              toast('Could not save your like. Please try again.');
            });
          } else {
            pendingLikes.delete(p.id);
          }
        } else {
          pendingLikes.delete(p.id);
        }
        break;
      }
      case 'save':
        if (changePost(p.id, { saved: !p.saved })) toast(p.saved ? 'Post removed from saved.' : 'Post saved.');
        break;
      case 'share': copyPost(p); break;
      case 'hide': if (changePost(p.id, { hidden: true })) toast('Post hidden from your feed.'); break;
      case 'delete': confirmDeletePost(p); break;
      case 'photo': showPhoto(p, Number(button.dataset.index)); break;
    }
  });
  document.addEventListener('submit', async ev => {
    if (!ev.target.matches('.comment-form')) return;
    ev.preventDefault();
    const id = ev.target.closest('[data-post]').dataset.post;
    const p = posts().find(item => item.id === id);
    const text = ev.target.querySelector('input').value.trim();
    if (!text) return;
    const commentId = crypto.randomUUID?.() || Math.random().toString(36).slice(2);
    const addedComments = [...(state.changes[id]?.addedComments || []), { id: commentId, name: me.name, uid: me.uid, text }];
    if (changePost(id, { addedComments })) {
      document.getElementById('post-' + id)?.querySelector('.comment-form input')?.focus();
      if (p && publicPosts.has(id)) {
        try {
          await (await publicFeed).addComment(id, commentId, me.name, text);
          const target = publicPosts.get(id);
          if (target) target.comments = [...target.comments, { id: commentId, uid: me.uid, name: me.name, text, created: Date.now() }];
          if (p.uid && p.uid !== me.uid) {
            sendNotification({ id: `cmt_${commentId}`, recipientUid: p.uid, type: 'comment', targetId: id, preview: text });
          }
        } catch {
          toast('Could not publish your comment. Please try again.');
        }
      }
    }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') {
      const trigger = document.querySelector('.post-more[aria-expanded="true"]');
      closeMenus(); trigger?.focus();
    }
    if (!document.querySelector('#dialog[open] .story-viewer, #dialog[open] .photo-viewer')) return;
    if (ev.key === 'ArrowLeft') document.querySelector('#dialog .viewer-prev')?.click();
    if (ev.key === 'ArrowRight') document.querySelector('#dialog .viewer-next')?.click();
  });
  function followLink() {
    if (!location.hash.startsWith('#post-')) return;
    const card = document.getElementById(location.hash.slice(1));
    card?.scrollIntoView({ block: 'start' });
  }
  function events() {
    return posts().map(parseEventPost).filter(Boolean);
  }
  function communities() {
    return posts().map(parseCommunityPost).filter(Boolean);
  }
  window.Square = { compose, story, createStory: () => compose('story'), stories, events, communities, renderPosts, posts, closeDialog, toast, share: openShareSheet, loadPublicFeed, refreshFeed: refreshPublicFeed, notify: sendNotification, loadNotifications, clearNotifications };
  function init() {
    renderPosts();
    if (location.hash.startsWith('#post-')) requestAnimationFrame(followLink);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('hashchange', loadSharedLink);
})();
