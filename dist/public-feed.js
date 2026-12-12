import { app } from './firebase.js';
import { getAuth } from './vendor/firebase-auth-13.4.0.js';
import { getFirestore, collection, query, orderBy, limit, doc, getDoc, getDocs, setDoc, deleteDoc, serverTimestamp } from './vendor/firebase-firestore-lite-13.4.0.js';

const posts = collection(getFirestore(app), 'feedPosts');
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
