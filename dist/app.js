(() => {
  'use strict';

  const config = window.SquareConfig || {};
  const me = config.me;
  const maya = { name: 'Maya Chen', avatar: 'assets/avatar-maya.jpg', ...config.authors?.maya };
  const second = { name: 'Noah Williams', avatar: 'assets/avatar-noah.jpg', ...config.authors?.second };
  const photos = config.photos || ['assets/studio-main.jpg', 'assets/studio-meeting.jpg', 'assets/studio-detail.jpg'];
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

  const firstPost = {
    id: 'studio-morning', ...maya, time: '2 hours ago', likes: 128, shares: 6,
    text: 'A slow morning at the studio. We finally moved into our new space, and the light here is something else. ☀️',
    photos, alt: ['A sunlit creative studio', 'Inside the studio meeting room', 'A quiet corner of the studio'],
    comments: [
      { name: 'Olivia Brooks', text: 'That natural light! What a beautiful place to work.' },
      { name: 'Jamie Park', text: 'So happy for you and the team!' },
      { name: 'Leo Carter', text: 'Love the new space, Maya.' },
    ],
  };
  const nextPost = {
    id: 'outside', ...second, time: '4 hours ago', likes: 64, shares: 2,
    text: 'Took the long way home this weekend. Sometimes the best part of the day is the detour. 🌿',
    photos: [config.secondPhoto || 'assets/outdoors.jpg'], alt: ['A view from a weekend outdoors'],
    comments: [{ name: 'Maya Chen', text: 'This is such a peaceful view.' }],
  };
  const marketPost = {
    id: 'vellore-sandhai', ...config.people.find(p => p.handle === '@meenaravi'), time: '30 minutes ago', likes: 38, shares: 2,
    text: 'இன்றைய சந்தையில் என்ன வாங்கினீங்க? Brought home brinjal and a bunch of curry leaves from the weekly sandhai. What’s cooking in your village today?',
    photos: ['assets/sandhai.webp'], alt: ['Vegetables in woven baskets at a Tamil village market'],
    comments: [{name:'Kavin Selvam',text:'எங்க வீட்டில் கத்தரிக்காய் குழம்பு! Brinjal kuzhambu at our place.'}]
  };
  const sportsPost = {
    id: 'village-ground', ...config.people.find(p => p.handle === '@kavinselvam'), time: '1 hour ago', likes: 19, shares: 1,
    text: 'மாலை விளையாட்டு! We’re getting a friendly volleyball game together after work. Who’s bringing the ball?',
    photos: [], comments: []
  };
  const seededPosts = [marketPost, sportsPost, firstPost, nextPost];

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
  function posts() {
    const memberPosts=[...publicPosts.values(), ...state.localPosts.filter(post=>!publicPosts.has(post.id))];
    memberPosts.sort((a,b)=>b.created-a.created);
    return [...memberPosts, ...seededPosts].map(post => {
      const change = state.changes[post.id] || {};
      return {
        ...post, ...change,
        likes: post.likes + Number(Boolean(change.liked)),
        comments: [...post.comments, ...(change.addedComments || [])],
        time: post.created ? age(post.created) : post.time,
      };
    }).filter(post => !post.hidden);
  }
  function notifyPosts() {
    renderPosts();
    document.dispatchEvent(new CustomEvent('square:posts'));
  }
  async function loadSharedLink() {
    if (!location.hash.startsWith('#post-')) return;
    const id=location.hash.slice(6);
    if (!posts().some(post=>post.id===id)) {
      try {
        const post=await (await publicFeed).find(id);
        if (!post) { toast('This post is unavailable.'); return; }
        publicPosts.set(id,post);
        notifyPosts();
      } catch { toast('This post could not load. Please refresh to try again.'); }
    }
    followLink();
  }
  async function loadPublicFeed() {
    try {
      for(const post of await (await publicFeed).latest()) publicPosts.set(post.id,post);
      notifyPosts();
    } catch { toast('Community posts could not load. Refresh to try again.'); }
    await loadSharedLink();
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
  function postMarkup(post) {
    const author = post.handle ? post : config.people.find(person => person.name === post.name) || me;
    const photoList = post.photos || [];
    const pictures = photoList.map((src, i) =>
      `<button class="post-photo" type="button" data-act="photo" data-index="${i}" aria-label="View photo ${i + 1}"><img src="${h(src)}" alt="${h(post.alt?.[i] || 'Photo shared by ' + post.name)}"></button>`).join('');
    const panel = openComments.has(post.id);
    const commentList = post.comments.map(c => `<li><strong>${h(c.name)}</strong><span>${h(c.text)}</span></li>`).join('');
    return `<article class="post-card" id="post-${h(post.id)}" data-post="${h(post.id)}">
      <div class="post-head"><a class="post-profile-link" href="${h(profileLink(author))}" aria-label="View ${h(post.name)}’s profile">
        ${avatar(post)}<span class="post-author"><strong>${h(post.name)}</strong><span class="post-meta">${h(post.time)} <span aria-hidden="true">·</span> ${icon('globe', 13)}<span class="sr-only" hidden>Public post</span></span></span>
      </a>
      <div class="post-menu-wrap"><button class="post-more icon-button" type="button" data-act="menu" aria-label="Post options" aria-expanded="false">${icon('more')}</button>
      <div class="post-menu" hidden><button type="button" data-act="save">${icon('bookmark',16)} ${post.saved ? 'Unsave post' : 'Save post'}</button><button type="button" data-act="share">${icon('link',16)} Copy post link</button><button type="button" data-act="hide">${icon('hide',16)} Hide post</button></div></div></div>
      ${post.text ? `<p class="post-text">${h(post.text).replace(/\n/g, '<br>')}</p>` : ''}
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
    const list = posts().filter(p =>
      (!filter.saved || p.saved) && (!filter.author || filter.author === p.name) &&
      (!query || (p.name + ' ' + p.text).toLowerCase().includes(query)));
    if (filter.sort === 'popular' || filter.sort === 'top') list.sort((a, b) => b.likes - a.likes);
    if (typeof filter.predicate === 'function') {
      node.innerHTML = list.filter(filter.predicate).map(postMarkup).join('');
    } else {
      node.innerHTML = list.map(postMarkup).join('');
    }
    if (!node.children.length) {
      const empty = filter.saved ? 'Your saved posts will appear here.' : query ? 'No posts match your search.' : 'No posts to show yet.';
      node.innerHTML = `<div class="feed-empty post-card"><p>${h(empty)}</p></div>`;
    }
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
  async function imageData(file) {
    if (!file?.type.startsWith('image/')) throw new Error('Choose an image file.');
    const address = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = address;
      await img.decode();
      const factor = Math.min(1, 1100 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * factor));
      canvas.height = Math.max(1, Math.round(img.height * factor));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', .76);
    } finally {
      URL.revokeObjectURL(address);
    }
  }
  function compose(mode = 'text', initialText = '') {
    if (!window.velloreAccount.prompt('Sign in or create an account to post in the village feed.')) return;
    const isStory = mode === 'story';
    const extra = mode === 'feeling' ? '<label class="form-field">Feeling<select name="detail"><option value="">Choose a feeling</option><option>Happy</option><option>Inspired</option><option>Grateful</option><option>Excited</option></select></label>' :
      mode === 'checkin' ? '<label class="form-field">Location<input name="detail" placeholder="Where are you?" maxlength="100"></label>' :
      mode === 'tag' ? '<label class="form-field">With<input name="detail" placeholder="Friend’s name" maxlength="80"></label>' : '';
    showDialog(isStory ? 'Create a story' : 'Create a post', `<form class="compose-form dialog-body">
      <div class="compose-person">${avatar(me)}<div><strong>${h(me.name)}</strong><span>${isStory ? 'Your story · 24 hours' : 'Your feed'}</span></div></div>
      <textarea name="message" aria-label="${isStory ? 'Story text' : 'Post text'}" placeholder="${isStory ? 'Share a moment…' : 'What’s on your mind?'}" maxlength="${isStory ? 300 : 4000}" rows="4">${h(initialText)}</textarea>
      ${extra}<div class="upload-preview" hidden></div>
      <div class="dialog-actions"><label class="photo-label" tabindex="0" role="button">${icon('image',19)} Add photo<input name="photo" type="file" accept="image/*" hidden></label>
      <button class="primary-button" type="submit" disabled>${isStory ? 'Share story' : 'Post'}</button></div></form>`, isStory ? 'compose-story' : 'compose');
    const form = document.querySelector('#dialog-content .compose-form');
    if (!form) return;
    const edit = form.elements.message;
    const upload = form.elements.photo;
    const preview = form.querySelector('.upload-preview');
    const submit = form.querySelector('[type=submit]');
    const version = dialogVersion;
    let photo = '';
    let loading = false;
    let loadId = 0;
    const update = () => { submit.disabled = loading || !(edit.value.trim() || photo || form.elements.detail?.value.trim()); };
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
        const data = await imageData(upload.files[0]);
        if (version !== dialogVersion || current !== loadId) return;
        photo = data;
        preview.innerHTML = `<img src="${photo}" alt="Selected photo"><button class="icon-button" type="button" aria-label="Remove selected photo">${icon('x',16)}</button>`;
        preview.hidden = false;
      } catch {
        toast('This image could not be opened. Try a JPG, PNG, or WebP photo.');
      } finally {
        if (current === loadId) { loading = false; update(); }
      }
    });
    preview.addEventListener('click', ev => {
      if (!ev.target.closest('button')) return;
      loadId++;
      photo = ''; upload.value = ''; loading = false;
      preview.hidden = true; preview.replaceChildren(); update();
    });
    const id = crypto.randomUUID?.() || Math.random().toString(36).slice(2);
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      if (loading) return;
      const detail = form.elements.detail?.value.trim();
      let text = edit.value.trim();
      if (detail) {
        const descriptor = mode === 'feeling' ? 'Feeling ' + detail.toLowerCase() : mode === 'tag' ? 'With ' + detail : 'At ' + detail;
        text = text ? text + '\n' + descriptor : descriptor;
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
        notifyPosts();
      }
      closeDialog();
      toast(isStory ? 'Your story is live.' : 'Your post is live.');
    });
    update();
    edit.focus();
    if (mode === 'photo') upload.click();
  }
  const defaultStories = [
    { id: 'maya', ...maya, time: '25 min ago', image: photos[0] },
    { id: 'noah', ...second, time: '1 hour ago', image: config.secondPhoto || 'assets/outdoors.jpg' },
  ];
  function stories() {
    const own = state.stories.filter(s => Date.now() - s.created < 86400000);
    return [...own, ...(config.stories || defaultStories)].map((story, i) => {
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
  async function copyPost(p) {
    const url = new URL(window.location.href);
    url.hash = 'post-' + p.id;
    if (!window.velloreAccount.prompt('Sign in, create an account, or copy the link as a guest.',url.href)) return;
    if(p.uid===me.uid && !publicPosts.has(p.id)) {
      showDialog('Share this post publicly?', '<div class="dialog-body"><p>This older post is saved on this device. Publish it so anyone with the link can read it.</p><button class="primary-button" id="publish-share">Publish and share</button></div>', 'share');
      document.getElementById('publish-share').onclick=async event=>{
        const button=event.currentTarget;button.disabled=true;
        try{publicPosts.set(p.id,await (await publicFeed).publish(p));closeDialog();await copyPost(p)}
        catch{button.disabled=false;toast('The post could not be shared. Please try again.')}
      };
      return;
    }
    try {
      await navigator.clipboard.writeText(url.href);
      toast('Post link copied.');
    } catch {
      showDialog('Share post', `<div class="dialog-body"><label class="form-field">Post link<input class="share-link" readonly value="${h(url.href)}"></label></div>`, 'share');
      const field = document.querySelector('#dialog-content .share-link');
      field?.focus(); field?.select();
    }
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
        if (openComments.has(p.id)) openComments.delete(p.id);
        else openComments.add(p.id);
        renderPosts();
        const nextCard = document.getElementById('post-' + p.id);
        (nextCard?.querySelector('.comment-form input') || nextCard?.querySelector('.post-action[data-act="comment"]'))?.focus();
        break;
      }
      case 'like':
        if (changePost(p.id, { liked: !p.liked })) document.getElementById('post-' + p.id)?.querySelector('[data-act="like"]')?.focus({ preventScroll: true });
        break;
      case 'save':
        if (changePost(p.id, { saved: !p.saved })) toast(p.saved ? 'Post removed from saved.' : 'Post saved.');
        break;
      case 'share': copyPost(p); break;
      case 'hide': if (changePost(p.id, { hidden: true })) toast('Post hidden from your feed.'); break;
      case 'photo': showPhoto(p, Number(button.dataset.index)); break;
    }
  });
  document.addEventListener('submit', ev => {
    if (!ev.target.matches('.comment-form')) return;
    ev.preventDefault();
    const id = ev.target.closest('[data-post]').dataset.post;
    const text = ev.target.querySelector('input').value.trim();
    if (!text) return;
    const addedComments = [...(state.changes[id]?.addedComments || []), { name: me.name, uid: me.uid, text }];
    if (changePost(id, { addedComments })) document.getElementById('post-' + id)?.querySelector('.comment-form input')?.focus();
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
  window.Square = { compose, story, createStory: () => compose('story'), stories, renderPosts, posts, closeDialog, toast, loadPublicFeed };
  function init() {
    renderPosts();
    if (location.hash.startsWith('#post-')) requestAnimationFrame(followLink);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('hashchange', loadSharedLink);
})();
