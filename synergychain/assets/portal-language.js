(() => {
  'use strict';

  const controlId = 'synergy-portal-language-switcher';
  const languageScriptUrl = document.currentScript?.src || `${location.origin}/assets/portal-language.js`;
  if (document.getElementById(controlId)) return;

  const localesUrl = new URL('../locales/manifest.json', languageScriptUrl);
  const styleUrl = new URL('portal-language.css', languageScriptUrl);
  const preferenceKey = 'synergy.portal.language';
  const fallbackLocales = [
    { id: 'ru', nativeName: 'Русский' },
    { id: 'en', nativeName: 'English' },
    { id: 'kk', nativeName: 'Қазақша' },
    { id: 'be', nativeName: 'Беларуская' },
    { id: 'uk', nativeName: 'Українська' },
    { id: 'hy', nativeName: 'Հայերեն' },
    { id: 'ky', nativeName: 'Кыргызча' },
    { id: 'uz', nativeName: 'Oʻzbekcha' },
    { id: 'tg', nativeName: 'Тоҷикӣ' },
  ];

  let supportedLocales = fallbackLocales;
  let activeLocale = 'ru';
  let select;
  let commonMessages = {};
  let routeMessages = {};
  let runtimeMessages = {};
  let manifestPromise;
  let localeReady = Promise.resolve();
  let loadSequence = 0;
  const bundleCache = new Map();

  const localeIds = () => new Set(supportedLocales.map((locale) => locale.id));

  function readPreference() {
    try {
      const stored = window.localStorage.getItem(preferenceKey);
      return localeIds().has(stored) ? stored : 'ru';
    } catch (_) {
      return 'ru';
    }
  }

  function setLocale(locale, persist = true) {
    if (!localeIds().has(locale)) return false;
    activeLocale = locale;
    document.documentElement.lang = locale;
    if (select) select.value = locale;
    if (persist) {
      try {
        window.localStorage.setItem(preferenceKey, locale);
      } catch (_) {
        // Keep the selected language for this page even when storage is blocked.
      }
    }
    localeReady = loadLocale(locale).then(() => {
      if (activeLocale === locale) {
        window.dispatchEvent(new CustomEvent('synergy:localechange', { detail: { locale } }));
      }
    });
    return true;
  }

  function getManifest() {
    if (!manifestPromise) {
      manifestPromise = fetch(localesUrl.href, { credentials: 'same-origin' })
        .then((response) => response.ok ? response.json() : null)
        .catch(() => null);
    }
    return manifestPromise;
  }

  const localizedPublicRoutes = new Set([
    'index.html', 'solutions/index.html', 'solutions/smm/index.html', 'solutions/avito/index.html',
    'solutions/cfo/index.html', 'solutions/cashback/index.html', 'solutions/investor-folio/index.html',
    'solutions/meta-api/index.html', 'solutions/riskguard/index.html', 'solutions/workspace/index.html',
    'solutions/autopilot/index.html', 'portal/index.html', 'pricing/index.html', 'ecosystem/architecture.html',
  ]);

  function routePath() {
    const declared = document.documentElement.getAttribute('data-locale-route');
    if (declared) return declared;
    let path = decodeURIComponent(window.location.pathname);
    const first = path.split('/synergy.github.io/synergychain/').filter(Boolean)[0] || '';
    if (localeIds().has(first)) path = path.replace(new RegExp(`^/${first}(?=/|$)`), '') || '/synergy.github.io/synergychain/';
    path = path.replace(/^\/+/, '');
    if (!path || path.endsWith('/synergy.github.io/synergychain/')) path += 'index.html';
    return path;
  }

  async function selectLocale(locale) {
    const currentRoute = routePath();
    if (localizedPublicRoutes.has(currentRoute)) {
      try {
        const routes = await import(new URL('portal-locale-routes.mjs', languageScriptUrl).href);
        const target = routes.localizedPath(locale, window.location.pathname, [...localeIds()]);
        if (target !== window.location.pathname) {
          try { window.localStorage.setItem(preferenceKey, locale); } catch (_) {}
          window.location.assign(target + window.location.search + window.location.hash);
          return;
        }
      } catch (_) {
        // Preserve the in-place language switch if the route helper is unavailable.
      }
    }
    setLocale(locale);
  }

  function getJson(url) {
    if (!bundleCache.has(url)) {
      bundleCache.set(url, fetch(url, { credentials: 'same-origin' })
        .then((response) => response.ok ? response.json() : {})
        .catch(() => ({})));
    }
    return bundleCache.get(url);
  }

  async function loadLocale(locale) {
    const sequence = ++loadSequence;
    const manifest = await getManifest();
    if (!manifest) {
      commonMessages = {};
      routeMessages = {};
      translateDocument();
      return;
    }
    updateLocaleOptions(manifest);
    const localeRoot = new URL(`../locales/${locale}/`, document.currentScript?.src || localesUrl.href);
    const commonUrl = new URL('common.json', localeRoot).href;
    const route = manifest.routes?.find((entry) => entry.path === routePath());
    const routeUrl = route ? new URL(route.catalog, localeRoot).href : null;
    const [common, routeBundle] = await Promise.all([
      getJson(commonUrl),
      routeUrl ? getJson(routeUrl) : Promise.resolve({}),
    ]);
    if (sequence !== loadSequence) return;
    commonMessages = common && typeof common === 'object' ? common : {};
    routeMessages = routeBundle && typeof routeBundle === 'object' ? routeBundle : {};
    document.documentElement.lang = locale;
    translateDocument();
  }

  function messageValue(key, params = {}) {
    let value = runtimeMessages[key] ?? routeMessages[key] ?? commonMessages[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const count = Number(params.count);
      const category = Number.isFinite(count) && typeof Intl.PluralRules === 'function'
        ? new Intl.PluralRules(activeLocale).select(count)
        : 'other';
      value = value[category] ?? value.other ?? value.one ?? '';
    }
    if (typeof value !== 'string') return null;
    return value.replace(/\{([A-Za-z0-9_.-]+)\}/g, (placeholder, name) => {
      if (!Object.prototype.hasOwnProperty.call(params, name)) return placeholder;
      const parameter = params[name];
      if (name === 'count' && typeof parameter === 'number' && typeof Intl.NumberFormat === 'function') {
        return new Intl.NumberFormat(activeLocale).format(parameter);
      }
      return String(parameter);
    });
  }

  function t(key, params = {}) {
    return messageValue(key, params) ?? String(key);
  }

  function translateElement(element) {
    if (!(element instanceof Element)) return;
    if (element.hasAttribute('data-i18n')) {
      const key = element.getAttribute('data-i18n');
      if (element.children.length === 0) {
        if (!element.hasAttribute('data-i18n-source-text')) {
          element.setAttribute('data-i18n-source-text', element.textContent || '');
        }
        const source = element.getAttribute('data-i18n-source-text') || '';
        const translated = t(key);
        const value = translated === key ? source : translated;
        if (element.textContent !== value) element.textContent = value;
      }
    }
    for (const [attribute, marker] of [
      ['aria-label', 'data-i18n-aria-label'],
      ['placeholder', 'data-i18n-placeholder'],
      ['title', 'data-i18n-title'],
      ['alt', 'data-i18n-alt'],
      ['content', 'data-i18n-content'],
      ['value', 'data-i18n-value'],
    ]) {
      if (!element.hasAttribute(marker)) continue;
      const key = element.getAttribute(marker);
      const sourceMarker = `data-i18n-source-${attribute}`;
      if (!element.hasAttribute(sourceMarker)) {
        element.setAttribute(sourceMarker, element.getAttribute(attribute) || '');
      }
      const source = element.getAttribute(sourceMarker) || '';
      const translated = t(key);
      element.setAttribute(attribute, translated === key ? source : translated);
    }
  }

  function translateDocument(root = document) {
    const navigationKeys = new Map([
      ['Для кого', 'navigation.audiences'],
      ['Как работает', 'navigation.method'],
      ['Решения', 'navigation.solutions'],
      ['Тарифы', 'navigation.pricing'],
      ['Калькулятор', 'navigation.calculator'],
      ['Продукты', 'navigation.products'],
      ['Что уже доступно', 'navigation.available'],
    ]);
    (root === document ? document : root).querySelectorAll?.('header nav a[href]').forEach((link) => {
      if (link.children.length || link.hasAttribute('data-i18n')) return;
      const sourceText = (link.textContent || '').trim();
      const key = navigationKeys.get(sourceText);
      if (key) link.dataset.i18n = key;
    });
    if (root instanceof Element) translateElement(root);
    if (typeof root.querySelectorAll !== 'function') return;
    root.querySelectorAll('[data-i18n], [data-i18n-aria-label], [data-i18n-placeholder], [data-i18n-title], [data-i18n-alt], [data-i18n-content], [data-i18n-value]')
      .forEach(translateElement);
  }

  function registerMessages(messages) {
    if (!messages || typeof messages !== 'object' || Array.isArray(messages)) return false;
    runtimeMessages = { ...runtimeMessages, ...messages };
    translateDocument();
    return true;
  }

  // Общая точка монтирования для темы и языка: порядок загрузки скриптов не
  // должен разносить переключатели по разным концам шапки.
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
  if (!window.__synergyMountControl) window.__synergyMountControl = mountControl;

  function mountSelector() {
    if (!document.body || document.getElementById(controlId)) return;

    const cssExists = [...document.querySelectorAll('link[rel="stylesheet"]')]
      .some((link) => link.href === styleUrl.href);
    if (!cssExists) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = styleUrl.href;
      document.head.append(link);
    }

    const controls = document.createElement('div');
    controls.id = controlId;
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Язык сайта');
    controls.dataset.i18nAriaLabel = 'language.aria';

    const label = document.createElement('label');
    label.className = 'synergy-language-label';
    label.htmlFor = 'synergy-portal-language-select';
    label.textContent = 'Язык';
    label.dataset.i18n = 'language.label';

    select = document.createElement('select');
    select.id = 'synergy-portal-language-select';
    select.setAttribute('aria-label', 'Выберите язык сайта');
    select.dataset.i18nAriaLabel = 'language.select';
    for (const locale of supportedLocales) {
      const option = document.createElement('option');
      option.value = locale.id;
      option.textContent = locale.nativeName;
      select.append(option);
    }
    select.addEventListener('change', () => selectLocale(select.value));
    controls.append(label, select);

    const header = document.querySelector('header');
    const themeControl = document.getElementById('synergy-portal-theme-switcher');
    const headerHost = themeControl?.parentElement
      || header?.querySelector('nav')?.parentElement
      || header;
    if (headerHost) {
      controls.dataset.placement = 'header';
      if (window.getComputedStyle(headerHost).display.includes('flex')) {
        headerHost.classList.add('synergy-language-switch-host');
      }
      // Языковой селектор становится продолжением переключателя темы.
      (window.__synergyMountControl || mountControl)('language', controls, headerHost);
    } else {
      controls.dataset.placement = 'fallback';
      document.body.insertBefore(controls, document.body.firstChild);
    }
    select.value = activeLocale;
    document.documentElement.lang = activeLocale;
  }

  function updateLocaleOptions(manifest) {
    if (!Array.isArray(manifest?.locales)) return;
    const filtered = manifest.locales.filter((locale) =>
      typeof locale.id === 'string' && typeof locale.nativeName === 'string'
    );
    if (filtered.length !== 9 || !filtered.some((locale) => locale.id === 'ru')) return;
    supportedLocales = filtered;
    if (!select) return;
    const selected = activeLocale;
    select.replaceChildren(...supportedLocales.map((locale) => {
      const option = document.createElement('option');
      option.value = locale.id;
      option.textContent = locale.nativeName;
      return option;
    }));
    if (!localeIds().has(selected)) activeLocale = 'ru';
    select.value = activeLocale;
    document.documentElement.lang = activeLocale;
  }

  const firstPathPart = decodeURIComponent(window.location.pathname).split('/synergy.github.io/synergychain/').filter(Boolean)[0] || '';
  const current = localeIds().has(firstPathPart) ? firstPathPart : readPreference();
  activeLocale = current;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountSelector, { once: true });
  } else {
    mountSelector();
  }

  window.SynergyPortalLanguage = Object.freeze({
    locale: () => activeLocale,
    ready: () => localeReady,
    setLocale,
    t,
    registerMessages,
    translate: translateDocument,
  });

  const translateMutations = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) translateDocument(node);
      }
    }
  });
  translateMutations.observe(document.documentElement, { childList: true, subtree: true });

  window.addEventListener('storage', (event) => {
    if (event.key === preferenceKey) {
      setLocale(localeIds().has(event.newValue) ? event.newValue : 'ru', false);
    }
  });

  localeReady = loadLocale(activeLocale);
})();
