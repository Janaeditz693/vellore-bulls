import { app } from './firebase.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail } from './vendor/firebase-auth-13.4.0.js';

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
const forgot = document.getElementById('forgot-password');
const nameField = document.getElementById('signup-name-field');
const togglePassword = document.getElementById('password-toggle');
const share = document.getElementById('guest-share');
const field = document.getElementById('guest-link');
let register = false;
let shareUrl = '';
let currentSession;
let busy = false;
let completingAuth = false;

const authErrors = {
  'auth/invalid-credential':'Check your email and password, then try again.',
  'auth/user-not-found':'No account found for this email. Try creating an account.',
  'auth/wrong-password':'Incorrect password. Please try again.',
  'auth/invalid-email':'Enter a valid email address.',
  'auth/missing-password':'Enter your password to continue.',
  'auth/email-already-in-use':'This email is already registered. Sign in to continue.',
  'auth/weak-password':'Choose a stronger password with at least six characters.',
  'auth/user-disabled':'This account has been disabled.',
  'auth/operation-not-allowed':'This sign-in method is not enabled in Firebase.',
  'auth/unauthorized-domain':'Google sign-in is not enabled for this domain yet. Add this domain in Firebase Auth settings, or sign in with email and password.',
  'auth/popup-closed-by-user':'Sign-in was cancelled. You can try again.',
  'auth/cancelled-popup-request':'Sign-in was cancelled. You can try again.',
  'auth/popup-blocked':'Allow pop-ups for this site and try again.',
  'auth/account-exists-with-different-credential':'An account already exists with this email using a different sign-in method.',
  'auth/network-request-failed':'Check your connection and try again.',
  'auth/too-many-requests':'Please wait a moment before trying again.'
};

function setBusy(state) {
  busy = state;
  entry.disabled = state;
  submit.disabled = state;
  mode.disabled = state;
  forgot.disabled = state;
}

function setPasswordVisible(visible) {
  const input = form.elements.password;
  input.type = visible ? 'text' : 'password';
  togglePassword.textContent = visible ? 'Hide' : 'Show';
  togglePassword.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
  togglePassword.setAttribute('aria-pressed', String(visible));
}

function setMode(signup) {
  register = signup;
  submit.textContent = signup ? 'Create account' : 'Sign in';
  document.getElementById('welcome-title').textContent = submit.textContent;
  nameField.hidden = !signup;
  form.elements.displayName.required = signup;
  form.elements.password.autocomplete = signup ? 'new-password' : 'current-password';
  form.elements.password.minLength = signup ? 6 : 1;
  form.elements.password.placeholder = signup ? 'At least 6 characters' : '';
  mode.textContent = signup ? 'Already registered? Sign in' : 'New here? Create an account';
  forgot.hidden = signup;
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
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
});
dialog.addEventListener('close', () => { form.reset(); setPasswordVisible(false); field.value = ''; shareUrl = ''; status.textContent = ''; });
mode.onclick = () => setMode(!register);
togglePassword.onclick = () => setPasswordVisible(form.elements.password.type === 'password');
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
async function authenticate(operation, message = 'Signing you in…') {
  if (busy) return;
  setBusy(true);
  status.textContent = message;
  try { await operation(); }
  catch (error) {
    status.textContent = authErrors[error.code] || 'Sign-in could not finish. Please try again.';
  } finally { setBusy(false); }
}
entry.onclick = () => authenticate(() => signInWithPopup(auth, google), 'Continue in the Google window…');
forgot.onclick = async () => {
  const email = form.elements.email.value.trim();
  if (!email) {
    status.textContent = 'Enter your email address above to receive a reset link.';
    form.elements.email.focus();
    return;
  }
  await authenticate(async () => {
    await sendPasswordResetEmail(auth, email);
    status.textContent = 'Password reset link sent to ' + email + '.';
  }, 'Sending reset email…');
};
form.onsubmit = event => {
  event.preventDefault();
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  if (!register) {
    authenticate(() => signInWithEmailAndPassword(auth, email, password), 'Signing you in…');
    return;
  }
  const displayName = form.elements.displayName.value.trim();
  authenticate(async () => {
    completingAuth = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName) await updateProfile(cred.user, { displayName });
    } finally {
      completingAuth = false;
      if (auth.currentUser && auth.currentUser.uid !== currentSession) location.reload();
    }
  }, 'Creating your account…');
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
    if (!completingAuth && uid !== currentSession) location.reload();
    return;
  }
  currentSession = uid;
  entry.disabled = false;
  const name = user?.displayName?.trim() || (user ? 'Village member' : 'Guest');
  let savedDetails = {};
  if (uid) {
    try { savedDetails = JSON.parse(localStorage.getItem('vellore-ui-' + uid + ':profile-details') || '{}') || {}; } catch {}
  }
  const defaultHandle = user ? '@'+(name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'')||'member') : '';
  const defaultAvatar = user?.photoURL?.startsWith('https://') ? user.photoURL : 'assets/bulls-logo-48.png';
  window.velloreAccount = {
    uid,
    name,
    handle: savedDetails.handle || defaultHandle,
    avatar: savedDetails.avatar || defaultAvatar,
    defaultAvatar,
    prompt: promptAccount,
    signOut: () => signOut(auth),
    updateName: async nextName => {
      if (auth.currentUser && nextName) await updateProfile(auth.currentUser, { displayName: nextName });
    }
  };
  try {
    for(const src of ['shell.js','profile.js','app.js']) await loadScript(src);
    initializeVillage();
    window.Square.loadPublicFeed();
  } catch {
    document.getElementById('view-heading').textContent='The feed could not load. Refresh to try again.';
  }
});
