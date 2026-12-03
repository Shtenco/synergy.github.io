const DEFAULT_LOCALES = ['ru', 'en', 'kk', 'be', 'uk', 'hy', 'ky', 'uz', 'tg'];

export function localeFromPath(pathname, locales = DEFAULT_LOCALES) {
  const first = String(pathname || '/synergy.github.io/synergychain/').split('/synergy.github.io/synergychain/').filter(Boolean)[0] || '';
  return locales.includes(first) ? first : null;
}

export function routeWithoutLocale(pathname, locales = DEFAULT_LOCALES) {
  const source = String(pathname || '/synergy.github.io/synergychain/');
  const locale = localeFromPath(source, locales);
  let route = locale ? source.replace(new RegExp(`^/${locale}(?=/|$)`), '') : source;
  if (!route.startsWith('/synergy.github.io/synergychain/')) route = `/${route}`;
  route = route.replace(/\/index\.html$/, '/synergy.github.io/synergychain/');
  if (route === '') route = '/synergy.github.io/synergychain/';
  return route;
}

export function localizedPath(locale, pathname, locales = DEFAULT_LOCALES) {
  if (!locales.includes(locale)) throw new TypeError('Unsupported locale');
  const route = routeWithoutLocale(pathname, locales);
  return locale === 'ru' ? route : `/${locale}${route}`;
}
