(() => {
  'use strict';

  const root = document.documentElement;
  const preferenceKey = 'synergy.portal.theme';
  const actions = document.querySelector('.topbar-actions');
  if (!actions) return;

  let preference = 'light';
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === 'dark' || saved === 'light') preference = saved;
  } catch (_) {
    // The theme remains usable when browser storage is unavailable.
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-btn portal-theme-toggle';
  button.setAttribute('aria-label', 'Переключить тему');
  button.setAttribute('title', 'Переключить тему');
  const search = actions.querySelector('#quickSearch');
  if (search) actions.insertBefore(button, search);
  else actions.append(button);

  function apply(next, persist) {
    preference = next === 'dark' ? 'dark' : 'light';
    root.dataset.portalTheme = preference;
    button.textContent = preference === 'dark' ? '☼' : '◐';
    button.setAttribute('aria-pressed', String(preference === 'dark'));
    button.setAttribute('aria-label', preference === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    button.setAttribute('title', preference === 'dark' ? 'Светлая тема' : 'Тёмная тема');
    if (persist) {
      try { localStorage.setItem(preferenceKey, preference); } catch (_) { /* no-op */ }
    }
  }

  apply(preference, false);
  button.addEventListener('click', () => apply(preference === 'dark' ? 'light' : 'dark', true));
})();
