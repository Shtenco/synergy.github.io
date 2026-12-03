/* Legacy-портал в новом дизайне: общий слой + две бегущие строки со всеми
   сервисами и страницами. Подключается одной строкой в <head> legacy-страницы. */
(function () {
  'use strict';
  // Архивная копия — это исходник, а не публичная страница. Открываем всегда
  // обслуженную локализованную копию: она и в новом дизайне, и переведена
  // на все 9 языков (каталоги locales/*/pages/legacy/ есть для всех 50 страниц).
  var rawPath = String(location.pathname).replace(/\\/g, '/synergy.github.io/synergychain/');
  if (/\/legacy-dark\//.test(rawPath) && rawPath.indexOf('/synergy.github.io/synergychain/themes/') === -1) {
    var rest = rawPath.split('/synergy.github.io/synergychain/legacy-dark/')[1] || 'index.html';
    var target;
    if (location.protocol === 'file:') {
      var folders = rest.split('/synergy.github.io/synergychain/').length - 1;
      target = new URL('../'.repeat(folders + 1) + 'themes/legacy-dark/' + rest, location.href).href;
    } else {
      target = rawPath.replace('/synergy.github.io/synergychain/legacy-dark/', '/synergy.github.io/synergychain/themes/legacy-dark/') + location.search + location.hash;
    }
    try { location.replace(target); } catch (e) {}
    return;
  }

  var isLegacy = document.documentElement.dataset.portalSurface === 'legacy'
    || location.pathname.indexOf('/synergy.github.io/synergychain/themes/legacy-dark/') !== -1
    || location.pathname.indexOf('/synergy.github.io/synergychain/legacy-dark/') !== -1
    || location.pathname.indexOf('/synergy.github.io/synergychain/sinergy_portal.html') !== -1;
  if (!isLegacy || document.body?.classList.contains('legacy-modern')) return;
  var script = document.currentScript;
  var baseUrl = script && script.src ? new URL(script.src) : new URL('assets/legacy-redesign.js', location.href);
  var cssUrl = new URL('legacy-redesign.css?v=20261123-ribbons', baseUrl);
  var themeCssUrl = new URL('portal-theme-system.css', baseUrl);
  var premiumCssUrl = new URL('portal-premium.css', baseUrl);
  var switchJsUrl = new URL('portal-theme-switch.js', baseUrl);
  var unifiedStartJsUrl = new URL('legacy-unified-start.js', baseUrl);

  // Архивная копия не содержит инъекций темы — создаём их здесь, чтобы
  // legacy-страницы использовали те же --sc-* токены и редакции, что и портал.
  var root = document.documentElement;
  root.dataset.portalSurface = isLegacy ? 'legacy' : 'modern';
  try {
    var saved = localStorage.getItem('synergy.portal.theme');
    root.dataset.portalTheme = (saved === 'light' || saved === 'dark') ? saved : 'light';
  } catch (e) {
    root.dataset.portalTheme = 'light';
  }
  root.style.colorScheme = root.dataset.portalTheme;

  function legacyPrefix() {
    return location.pathname.indexOf('/synergy.github.io/synergychain/themes/legacy-dark/') !== -1
      ? '/synergy.github.io/synergychain/themes/legacy-dark/' : '/synergy.github.io/synergychain/legacy-dark/';
  }
  function siteBase() {
    return location.pathname.indexOf('/synergy.github.io/synergychain/') === 0 ? '/synergy.github.io/synergychain/' : '';
  }
  function href(path) { return siteBase() + legacyPrefix() + path.replace(/^\/+/, ''); }

  var SERVICES = [
    'AI CFO', 'SMM', 'SALES', 'ADVERT', 'MIDAS', 'METAPAY', 'METABROKER', 'AGI OLGA',
    'DEEPCOMPRESS', 'POSTQUANTUM', 'PQ MESSENGER', 'SHIELD', 'TURBO MESH', 'AUTOPILOT',
    'SUPERAPP', 'SYNA / ЦФА', 'DAO', 'SMART CONTRACTS', 'SHTENCO OS', 'BLOCKCHAIN BUDGET',
    'SOTA DAO', 'AI CODE', 'BIO NEUROCOMPUTE', 'ELECTRO', 'LENR', 'GRAPHENE CHIPS',
  ];

  var PAGES = [
    ['Главная legacy', 'index.html'], ['Cabinet', 'cabinet.html'],
    ['Founders dream', 'founders-dream/'], ['Home', 'home/'], ['Roadmap', 'roadmap/'],
    ['Compliance', 'compliance/'], ['MVP', 'mvp/'], ['MVP Prime', 'mvp-prime/'], ['MVP Suite', 'mvp-suite/'],
    ['Economy', 'economy/'], ['Investors', 'investors/'], ['Budget', 'budget/'],
    ['Metapay', 'metapay/'], ['Metabroker', 'metabroker/'], ['Ownership', 'ownership/'],
    ['DAO economy', 'dao-economy/'], ['DAO investment', 'dao-investment-economy/'],
    ['Collective investments', 'collective-ai-dao-investment/'], ['SOTA DAO', 'sota-dao/'],
    ['AI blockchain', 'ai-blockchain/'], ['AI agro', 'ai-agro/'], ['AI recycling', 'ai-recycling/'],
    ['AI science', 'ai-science/'], ['AI LENR metallurgy', 'ai-lenr-metallurgy/'],
    ['DeepCompress', 'deepcompress/'], ['PostQuantum', 'postquantum/'], ['PQ Messenger', 'pqmessenger/'],
    ['Chips', 'chips/'], ['HyperVRAM', 'hypervram/'], ['BioNeuroCompute', 'bioneuro-compute/'],
    ['Electro', 'electro/'], ['Turbomesh', 'turbomesh/'], ['RAG', 'rag/'],
    ['Autopilot', 'autopilot/'], ['Sales', 'sales/'], ['SMM', 'smm/'], ['Advert', 'advert/'],
    ['Affiliate', 'affiliate/'], ['AI Code', 'ai-code/'], ['Sinergy API', 'sinergy-api/'],
    ['Sinergy App', 'sinergy-app/'], ['Sinergy Chat', 'sinergy-chat/'], ['ShtencoOS', 'shtencoos/'],
    ['DAO', 'dao/'], ['Smart contracts', 'smart-contracts/'], ['MetaShield', 'metashield/'],
    ['Meta API', 'meta-api/'], ['Navmax dashboard', 'navmax-dashboard/'], ['Degov', 'degov/'],
    ['Desoci', 'desoci/'], ['API', 'api/'],
  ];

  function ensureCss() {
    [themeCssUrl, premiumCssUrl, cssUrl].forEach(function (url) {
      var exists = [].slice.call(document.querySelectorAll('link[rel="stylesheet"]'))
        .some(function (l) { return l.href === url.href; });
      if (!exists) {
        var link = document.createElement('link');
        link.rel = 'stylesheet'; link.href = url.href;
        document.head.appendChild(link);
      }
    });
    var hasSwitch = [].slice.call(document.querySelectorAll('script[src]'))
      .some(function (s) { return s.src === switchJsUrl.href; });
    if (!hasSwitch) {
      var sw = document.createElement('script');
      sw.src = switchJsUrl.href; sw.async = true;
      document.head.appendChild(sw);
    }
    var hasUnified = [].slice.call(document.querySelectorAll('script[src]'))
      .some(function (s) { return s.src === unifiedStartJsUrl.href; });
    if (!hasUnified) {
      var us = document.createElement('script');
      us.src = unifiedStartJsUrl.href; us.async = true;
      document.head.appendChild(us);
    }
  }
  function ribbon(items, alt) {
    var track = document.createElement('div');
    track.className = 'lg-ribbon-track';
    var seq = items.concat(items);
    seq.forEach(function (item) {
      var a = document.createElement('a');
      var label = typeof item === 'string' ? item : item[0];
      var path = typeof item === 'string' ? 'index.html' : item[1];
      a.textContent = label;
      a.href = href(path);
      track.appendChild(a);
    });
    var row = document.createElement('div');
    row.className = 'lg-ribbon' + (alt ? ' alt' : '');
    row.appendChild(track);
    return row;
  }
  function mount() {
    ensureCss();
    document.documentElement.classList.add('legacy-modern');
    document.body.classList.add('legacy-modern');
    if (document.getElementById('legacy-ribbons')) return;
    var wrap = document.createElement('div');
    wrap.id = 'legacy-ribbons';
    wrap.appendChild(ribbon(SERVICES, false));
    wrap.appendChild(ribbon(PAGES, true));
    document.body.insertBefore(wrap, document.body.firstChild);

    // Карта сайта подключается там же, где и на современных страницах.
    var sitemap = new URL('portal-sitemap.js', baseUrl);
    var has = [].slice.call(document.querySelectorAll('script[src]'))
      .some(function (s) { return s.src === sitemap.href; });
    if (!has) {
      var s = document.createElement('script');
      s.src = sitemap.href; s.async = true;
      document.head.appendChild(s);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
