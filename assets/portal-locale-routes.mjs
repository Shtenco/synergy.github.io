const DEFAULT_LOCALES = ['ru', 'en', 'kk', 'be', 'uk', 'hy', 'ky', 'uz', 'tg'];

export function localeFromPath(pathname, locales = DEFAULT_LOCALES) {
  const first = String(pathname || '/synergy.github.io/').split('/synergy.github.io/').filter(Boolean)[0] || '';
  return locales.includes(first) ? first : null;
}

export function routeWithoutLocale(pathname, locales = DEFAULT_LOCALES) {
  const source = String(pathname || '/synergy.github.io/');
  const locale = localeFromPath(source, locales);
  let route = locale ? source.replace(new RegExp(`^/${locale}(?=/|$)`), '') : source;
  if (!route.startsWith('/synergy.github.io/')) route = `/${route}`;
  route = route.replace(/\/index\.html$/, '/synergy.github.io/');
  if (route === '') route = '/synergy.github.io/';
  return route;
}

export function localizedPath(locale, pathname, locales = DEFAULT_LOCALES) {
  if (!locales.includes(locale)) throw new TypeError('Unsupported locale');
  const route = routeWithoutLocale(pathname, locales);
  return locale === 'ru' ? route : `/${locale}${route}`;
}
