import { app } from './firebase.js';

const entry = document.getElementById('google-continue');
const status = document.getElementById('account-status');
let activeUid;

function showRetry(message) {
  entry.disabled = true;
  status.textContent = message + ' ';
  const retry = document.createElement('button');
  retry.id = 'account-retry';
  retry.textContent = 'Try again';
  retry.onclick = () => location.reload();
  status.append(retry);
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

async function start() {
  const { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } =
    await import('./vendor/firebase-auth-13.4.0.js');
  const auth = getAuth(app);
  auth.useDeviceLanguage();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  entry.addEventListener('click', async () => {
    entry.disabled = true;
    status.textContent = 'Continue in the Google window…';
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      const messages = {
        'auth/popup-closed-by-user': 'Sign-in was cancelled. You can try again.',
        'auth/popup-blocked': 'Allow pop-ups for this site, then try again.',
        'auth/network-request-failed': 'Check your internet connection and try again.',
        'auth/unauthorized-domain': 'This site address has not been enabled for Google sign-in.'
      };
      status.textContent = messages[error.code] || 'Google sign-in could not finish. Please try again.';
      entry.disabled = false;
      entry.focus();
    }
  });

  onAuthStateChanged(auth, async user => {
    if (activeUid && activeUid !== user?.uid) {
      document.querySelector('dialog[open]')?.close();
      document.body.classList.add('awaiting-account');
      location.reload();
      return;
    }
    if (!user) {
      document.title = 'Sign in · Vellore Bulls';
      entry.disabled = false;
      status.textContent = '';
      return;
    }
    if (activeUid) return;
    activeUid = user.uid;
    status.textContent = 'Opening your village feed…';
    const name = user.displayName?.trim() || 'Village member';
    window.velloreAccount = {
      uid: user.uid, name,
      handle: '@' + (name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '') || 'member'),
      avatar: user.photoURL?.startsWith('https://') ? user.photoURL : 'assets/bulls-logo-48.png',
      signOut: () => signOut(auth)
    };
    try {
      for (const script of ['shell.js', 'profile.js', 'app.js']) await loadScript(script);
      initializeVillage();
      document.body.classList.remove('awaiting-account');
    } catch {
      showRetry('Your feed could not load.');
    }
  }, () => showRetry('Your session could not be checked.'));
}

start().catch(() => showRetry('Google sign-in could not load.'));
