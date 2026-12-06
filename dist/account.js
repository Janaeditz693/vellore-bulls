import { app } from './firebase.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword } from './vendor/firebase-auth-13.4.0.js';

const auth = getAuth(app);
auth.useDeviceLanguage();
const google = new GoogleAuthProvider();
google.setCustomParameters({prompt:'select_account'});
const dialog = document.getElementById('account-entry');
const form = document.getElementById('email-form');
const status = document.getElementById('account-status');
const entry = document.getElementById('google-continue');
const submit = document.getElementById('email-submit');
const mode = document.getElementById('account-mode');
const share = document.getElementById('guest-share');
const field = document.getElementById('guest-link');
let register = false;
let shareUrl = '';
let currentSession;
let busy = false;

function setMode(signup) {
  register = signup;
  submit.textContent = signup ? 'Create account' : 'Sign in';
  document.getElementById('welcome-title').textContent = submit.textContent;
  form.elements.password.autocomplete = signup ? 'new-password' : 'current-password';
  form.elements.password.minLength = signup ? 6 : 1;
  mode.textContent = signup ? 'Already registered? Sign in' : 'New here? Create an account';
  status.textContent = '';
}
function promptAccount(reason='Sign in or create an account to join the conversation.', url='') {
  if (auth.currentUser) return true;
  document.getElementById('account-reason').textContent = reason;
  shareUrl = url;
  share.hidden = !url;
  field.hidden = true;
  setMode(false);
  if (!dialog.open) dialog.showModal();
  return false;
}
document.getElementById('account-close').onclick = () => dialog.close();
dialog.addEventListener('close', () => { form.reset(); field.value = ''; shareUrl = ''; });
mode.onclick = () => setMode(!register);
share.onclick = async () => {
  try {
    await navigator.clipboard.writeText(shareUrl);
    dialog.close();
    window.Square.toast('Post link copied.');
  } catch {
    field.value = shareUrl;
    field.hidden = false;
    field.focus();
    field.select();
    status.textContent = 'Copy this post link to share it.';
  }
};
async function authenticate(operation) {
  if (busy) return;
  busy = entry.disabled = submit.disabled = mode.disabled = true;
  status.textContent = 'Signing you in…';
  try { await operation(); }
  catch (error) {
    const errors = {
      'auth/invalid-credential':'Check your email and password, then try again.',
      'auth/email-already-in-use':'This email is already registered. Sign in to continue.',
      'auth/weak-password':'Choose a stronger password with at least six characters.',
      'auth/popup-closed-by-user':'Sign-in was cancelled. You can try again.',
      'auth/popup-blocked':'Allow pop-ups for this site and try again.',
      'auth/network-request-failed':'Check your connection and try again.',
      'auth/too-many-requests':'Please wait a moment before trying again.'
    };
    status.textContent = errors[error.code] || 'Sign-in could not finish. Please try again.';
  } finally { busy = entry.disabled = submit.disabled = mode.disabled = false; }
}
entry.onclick = () => authenticate(() => signInWithPopup(auth, google));
form.onsubmit = event => {
  event.preventDefault();
  const operation = register ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  authenticate(() => operation(auth, form.elements.email.value.trim(), form.elements.password.value));
};
function loadScript(src) {
  return new Promise((resolve,reject) => {
    const script=document.createElement('script');
    script.src=src; script.onload=resolve; script.onerror=reject; document.head.append(script);
  });
}
onAuthStateChanged(auth, async user => {
  const uid = user?.uid || null;
  if (currentSession !== undefined) {
    if (uid !== currentSession) location.reload();
    return;
  }
  currentSession = uid;
  entry.disabled = false;
  const name = user?.displayName?.trim() || (user ? 'Village member' : 'Guest');
  window.velloreAccount = {
    uid, name, handle: user ? '@'+(name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'')||'member') : '',
    avatar: user?.photoURL?.startsWith('https://') ? user.photoURL : 'assets/bulls-logo-48.png',
    prompt: promptAccount, signOut: () => signOut(auth)
  };
  try {
    for(const src of ['shell.js','profile.js','app.js']) await loadScript(src);
    initializeVillage();
    window.Square.loadPublicFeed();
  } catch {
    document.getElementById('view-heading').textContent='The feed could not load. Refresh to try again.';
  }
});
