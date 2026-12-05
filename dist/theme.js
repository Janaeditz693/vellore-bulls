const themeStorageKey = 'square-ui-theme';
const deviceTheme = window.matchMedia('(prefers-color-scheme: dark)');
let themePreference;

function readThemePreference() {
  try {
    return JSON.parse(localStorage.getItem(themeStorageKey));
  } catch {
    return 'light';
  }
}

function applyTheme(preference) {
  themePreference = ['light', 'dark', 'system'].includes(preference) ? preference : 'light';
  const dark = themePreference === 'dark' || (themePreference === 'system' && deviceTheme.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#202328' : '#ffffff';
  const selector = document.getElementById('theme-setting');
  if (selector) selector.value = themePreference;
}

applyTheme(readThemePreference());
deviceTheme.addEventListener('change', () => applyTheme(themePreference));
window.addEventListener('storage', event => {
  if (event.key === themeStorageKey || event.key === null) applyTheme(readThemePreference());
});
