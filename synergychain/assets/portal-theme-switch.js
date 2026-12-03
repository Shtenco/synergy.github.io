(() => {
  'use strict';

  const marker = 'synergy-portal-theme-switcher';
  if (document.getElementById(marker)) return;

  const script = document.currentScript;
  const scriptUrl = script?.src
    ? new URL(script.src)
    : new URL('assets/portal-theme-switch.js', window.location.href);
  const themeStyle = new URL('portal-theme-system.css', scriptUrl);
  const switchStyle = new URL('portal-theme-switch.css', scriptUrl);
  const premiumStyle = new URL('portal-premium.css', scriptUrl);
  const sitemapStyle = new URL('portal-sitemap.css', scriptUrl);
  const legacyStyle = new URL('legacy-redesign.css?v=20261123-ribbons', scriptUrl);
  const root = document.documentElement;
  const isLegacyRoute = root.dataset.portalSurface === 'legacy'
    || window.location.pathname.includes('/synergy.github.io/synergychain/themes/legacy-dark/');
  root.dataset.portalSurface = isLegacyRoute ? 'legacy' : 'modern';
  const validTheme = (value) => value === 'light' || value === 'dark';

  let savedTheme = null;
  try {
    savedTheme = window.localStorage.getItem('synergy.portal.theme');
  } catch (_) {
    // Private browsing policies can disable localStorage; the page still works.
  }

  const initialTheme = validTheme(savedTheme) ? savedTheme : 'light';

  const sheetHrefs = [themeStyle.href, switchStyle.href, premiumStyle.href, sitemapStyle.href];
  if (isLegacyRoute) sheetHrefs.push(legacyStyle.href);
  for (const href of sheetHrefs) {
    const exists = [...document.querySelectorAll('link[rel="stylesheet"]')]
      .some((link) => link.href === href);
    if (!exists) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.append(link);
    }
  }

  const controls = document.createElement('div');
  controls.id = marker;
  controls.setAttribute('aria-label', 'Оформление страницы');
  controls.dataset.i18nAriaLabel = 'theme.group';
  controls.setAttribute('role', 'group');

  const label = document.createElement('span');
  label.className = 'synergy-theme-label';
  label.textContent = 'ТЕМА';
  label.dataset.i18n = 'theme.label';
  controls.append(label);

  const buttons = new Map();
  const choices = [
    { name: 'Светлая', key: 'light', symbol: '☼' },
    { name: 'Тёмная', key: 'dark', symbol: '◐' },
  ];

  function applyTheme(theme, persist = false) {
    if (!validTheme(theme)) return;
    root.dataset.portalTheme = theme;
    root.style.colorScheme = theme;
    window.dispatchEvent(new CustomEvent('synergy:themechange', { detail: { theme } }));
    for (const [key, button] of buttons) {
      const active = key === theme;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('is-active', active);
    }
    syncEmbeddedTheme(theme);
    if (persist) {
      try {
        window.localStorage.setItem('synergy.portal.theme', theme);
      } catch (_) {
        // Theme remains active for this page even when persistence is blocked.
      }
    }
  }

  function syncEmbeddedTheme(theme) {
    for (const frame of document.querySelectorAll('iframe')) {
      const source = frame.getAttribute('src');
      if (!source) continue;
      try {
        const url = new URL(source, window.location.href);
        if (url.hostname !== 'dexscreener.com' || !url.searchParams.has('theme')) continue;
        if (url.searchParams.get('theme') !== theme) {
          url.searchParams.set('theme', theme);
          frame.setAttribute('src', url.href);
        }
      } catch (_) {
        // Ignore malformed or non-URL frame sources.
      }
    }
  }

  for (const choice of choices) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'synergy-theme-choice';
    button.dataset.theme = choice.key;
    button.setAttribute('aria-label', `${choice.name} тема`);
    button.dataset.i18nAriaLabel = `theme.${choice.key}`;
    button.innerHTML = `<span class="synergy-theme-symbol" aria-hidden="true">${choice.symbol}</span><span data-i18n="theme.${choice.key}">${choice.name}</span>`;
    button.addEventListener('click', () => applyTheme(choice.key, true));
    buttons.set(choice.key, button);
    controls.append(button);
  }

  applyTheme(initialTheme);
  // Общая точка монтирования (совпадает с portal-language.js): кто бы ни
  // загрузился первым, оба контроллера окажутся рядом перед CTA/меню.
  function mountControl(type, control, host) {
    const theme = document.getElementById('synergy-portal-theme-switcher');
    const language = document.getElementById('synergy-portal-language-switcher');
    const anchor = [...host.children].find((child) =>
      child.matches?.('.menu-toggle, .btn, .cta, .portal-back'));
    if (type === 'language' && theme) return host.insertBefore(control, theme.nextSibling);
    if (type === 'theme' && language) return host.insertBefore(control, language);
    if (anchor) return host.insertBefore(control, anchor);
    return host.append(control);
  }
  window.__synergyMountControl = mountControl;

  const header = document.querySelector('header');
  const primaryNav = header?.querySelector('nav:not(#synergy-portal-theme-switcher)');
  const headerHost = primaryNav?.parentElement || header;
  if (headerHost) {
    controls.dataset.placement = 'header';
    if (window.getComputedStyle(headerHost).display.includes('flex')) {
      headerHost.classList.add('synergy-theme-switch-host');
    }
    // Держим кластер управления рядом с навигацией, а не за гамбургером.
    mountControl('theme', controls, headerHost);
  } else {
    controls.dataset.placement = 'fallback';
    document.body.insertBefore(controls, document.body.firstChild);
  }

  window.addEventListener('storage', (event) => {
    if (event.key === 'synergy.portal.theme' && validTheme(event.newValue)) {
      applyTheme(event.newValue);
    }
  });

  const languageScriptUrl = new URL('portal-language.js', scriptUrl);
  const languageScriptExists = [...document.querySelectorAll('script[src]')]
    .some((item) => item.src === languageScriptUrl.href);
  if (!languageScriptExists) {
    const languageScript = document.createElement('script');
    languageScript.src = languageScriptUrl.href;
    languageScript.async = true;
    document.head.append(languageScript);
  }

  // Единая карта сайта снизу каждой страницы.
  const sitemapScriptUrl = new URL('portal-sitemap.js', scriptUrl);
  const sitemapScriptExists = [...document.querySelectorAll('script[src]')]
    .some((item) => item.src === sitemapScriptUrl.href);
  if (!sitemapScriptExists) {
    const sitemapScript = document.createElement('script');
    sitemapScript.src = sitemapScriptUrl.href;
    sitemapScript.async = true;
    document.head.append(sitemapScript);
  }

  // Legacy-поверхность: общий новый дизайн + две бегущие строки.
  if (isLegacyRoute) {
    const legacyScriptUrl = new URL('legacy-redesign.js', scriptUrl);
    const legacyScriptExists = [...document.querySelectorAll('script[src]')]
      .some((item) => item.src === legacyScriptUrl.href);
    if (!legacyScriptExists) {
      const legacyScript = document.createElement('script');
      legacyScript.src = legacyScriptUrl.href;
      legacyScript.async = true;
      document.head.append(legacyScript);
    }
  }
})();
