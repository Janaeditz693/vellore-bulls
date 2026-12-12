import { app } from './firebase.js';
import { getAuth } from './vendor/firebase-auth-13.4.0.js';
import { getFirestore, collection, query, orderBy, limit, where, doc, getDoc, getDocs, setDoc, deleteDoc, serverTimestamp } from './vendor/firebase-firestore-lite-13.4.0.js';

const db = getFirestore(app);
const posts = collection(db, 'feedPosts');
const postLikes = collection(db, 'postLikes');
const postComments = collection(db, 'postComments');
const notifications = collection(db, 'notifications');
const logo = 'assets/bulls-logo-48.png';

function readPost(snapshot) {
  const { uid, name, handle, avatar, text, photo, publishedAt } = snapshot.data();
  return { id:snapshot.id, uid, name, handle, avatar, text, created:publishedAt.toMillis(),
    photos:photo ? [photo] : [], likes:0, shares:0, comments:[] };
}
export async function latest() {
  const page = await getDocs(query(posts, orderBy('publishedAt','desc'), limit(40)));
  return page.docs.map(readPost);
}
export async function find(id) {
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(id)) return null;
  const snapshot = await getDoc(doc(posts, id));
  return snapshot.exists() ? readPost(snapshot) : null;
}
export async function publish(post) {
  const ref = doc(posts,post.id);
  // A retry after a lost response can safely reuse the same post ID.
  const existing = await getDoc(ref);
  if (existing.exists()) {
    if (existing.data().uid !== post.uid) throw new Error('Please reopen the composer and try again.');
    return readPost(existing);
  }
  let photo = '';
  if (post.photos[0]) {
    const user = getAuth(app).currentUser;
    if (!user || user.uid !== post.uid) throw new Error('Sign in again to upload your photo.');
    const source = post.photos[0];
    if (!source.startsWith('data:image/jpeg;base64,')) throw new Error('Choose the photo again.');
    const image = await (await fetch(source)).blob();
    const upload = await fetch('/api/post-images/'+encodeURIComponent(post.id), {
      method:'POST',
      headers:{Authorization:'Bearer '+await user.getIdToken(), 'Content-Type':'image/jpeg'},
      body:image
    });
    const result = await upload.json();
    if (!upload.ok || !result.photo) throw new Error(result.message || 'Your photo could not be uploaded.');
    photo = result.photo;
  }
  await setDoc(ref, {uid:post.uid, name:post.name.slice(0,160), handle:post.handle.slice(0,170),
    avatar:/^https:\/\/lh\d+\.googleusercontent\.com\//.test(post.avatar)?post.avatar:logo,
    text:post.text, photo, publishedAt:serverTimestamp()});
  return { ...post, photos:photo?[photo]:[] };
}
export async function remove(id) {
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(id)) return;
  const user = getAuth(app).currentUser;
  if (!user) throw new Error('Sign in again to delete your post.');
  await deleteDoc(doc(posts, id));
}
export async function fetchInteractions(postIds) {
  const likesByPost = new Map();
  const commentsByPost = new Map();
  const valid = postIds.filter(id => /^[a-zA-Z0-9-]{8,64}$/.test(id));
  for (let i = 0; i < valid.length; i += 10) {
    const chunk = valid.slice(i, i + 10);
    try {
      const [likeSnap, commentSnap] = await Promise.all([
        getDocs(query(postLikes, where('postId', 'in', chunk))),
        getDocs(query(postComments, where('postId', 'in', chunk)))
      ]);
      for (const d of likeSnap.docs) {
        const { postId, uid } = d.data();
        if (!likesByPost.has(postId)) likesByPost.set(postId, new Set());
        likesByPost.get(postId).add(uid);
      }
      for (const d of commentSnap.docs) {
        const { postId, uid, name, text, createdAt } = d.data();
        if (!commentsByPost.has(postId)) commentsByPost.set(postId, []);
        commentsByPost.get(postId).push({ id: d.id, uid, name, text, created: createdAt?.toMillis?.() || 0 });
      }
    } catch {}
  }
  for (const list of commentsByPost.values()) list.sort((a, b) => a.created - b.created);
  return { likesByPost, commentsByPost };
}
export async function toggleLike(postId, liked) {
  const user = getAuth(app).currentUser;
  if (!user || !/^[a-zA-Z0-9-]{8,64}$/.test(postId)) return;
  const ref = doc(postLikes, `${postId}_${user.uid}`);
  if (liked) await setDoc(ref, { postId, uid: user.uid, createdAt: serverTimestamp() });
  else await deleteDoc(ref);
}
export async function addComment(postId, commentId, name, text) {
  const user = getAuth(app).currentUser;
  if (!user || !/^[a-zA-Z0-9-]{8,64}$/.test(postId) || !/^[a-zA-Z0-9-]{8,64}$/.test(commentId)) return;
  await setDoc(doc(postComments, commentId), {
    postId, uid: user.uid, name: String(name || 'Village member').slice(0, 160),
    text: String(text || '').slice(0, 1000), createdAt: serverTimestamp()
  });
}
export async function notify({ id, recipientUid, actorName, actorAvatar, type, targetId = '', preview = '' }) {
  const user = getAuth(app).currentUser;
  if (!user || !recipientUid || recipientUid === user.uid) return;
  const cleanId = String(id || (crypto.randomUUID?.() || Math.random().toString(36).slice(2))).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
  if (cleanId.length < 8) return;
  await setDoc(doc(notifications, cleanId), {
    recipientUid: String(recipientUid),
    actorUid: user.uid,
    actorName: String(actorName || 'Village member').slice(0, 160),
    actorAvatar: /^https:\/\/lh\d+\.googleusercontent\.com\//.test(actorAvatar) ? actorAvatar : logo,
    type,
    targetId: String(targetId || '').slice(0, 160),
    preview: String(preview || '').replace(/\s+/g, ' ').trim().slice(0, 240),
    createdAt: serverTimestamp()
  });
}
export async function fetchNotifications(uid) {
  if (!uid) return [];
  try {
    const snap = await getDocs(query(notifications, where('recipientUid', '==', uid), limit(40)));
    return snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        created: data.createdAt?.toMillis?.() || 0
      };
    }).sort((a, b) => b.created - a.created);
  } catch {
    return [];
  }
}
export async function clearNotifications(ids) {
  const user = getAuth(app).currentUser;
  if (!user || !ids?.length) return;
  await Promise.allSettled(ids.map(id => deleteDoc(doc(notifications, id))));
}
